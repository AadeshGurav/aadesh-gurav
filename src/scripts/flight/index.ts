/** Page side of the flight: the start screen, the read-outs, the settings and the sound. Nothing heavy loads before Play. */

import { createFlightAudio } from "../drive/audio.ts";
import { createRoar } from "./roar.ts";
import { attachControls, type FlightControls } from "./controls.ts";
import type { Game, StartFrom } from "./game.ts";
import { STALL_SPEED } from "./input.ts";
import { CLEAR_MORNING, aqiBand, fetchWeather, type Weather } from "./weather.ts";

const KNOTS = 1.944;
const FEET = 3.281;
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const compass = (degrees: number) => COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];

const saved = (key: string, fallback: boolean): boolean => {
  try {
    return (localStorage.getItem(`flight:${key}`) ?? String(fallback)) === "true";
  } catch {
    return fallback;
  }
};
const save = (key: string, value: boolean) => {
  try {
    localStorage.setItem(`flight:${key}`, String(value));
  } catch {
    // Private windows can refuse storage; the setting still works until the page closes.
  }
};

function describe(weather: Weather, sunset: boolean): string {
  if (!weather.live) return `Clear ${sunset ? "evening" : "morning"} (not live)`;
  const parts = [weather.temperature === null ? weather.sky : `${weather.sky}, ${Math.round(weather.temperature)}°C`];
  parts.push(`wind ${Math.round(weather.wind * 3.6)} km/h from ${compass(weather.windFrom)}`);
  if (weather.aqi !== null) parts.push(`AQI ${weather.aqi} ${aqiBand(weather.aqi).toLowerCase()}`);
  return parts.join(" · ");
}

export function startFlightPage(root: HTMLElement): void {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = find<HTMLCanvasElement>("canvas");
  const status = find("status");
  const speedEl = find("speed");
  const heightEl = find("height");
  const headingEl = find("heading");
  const warning = find("warning");
  const weatherEl = find("weather");
  const liveBox = find<HTMLInputElement>("live");
  const easyBox = find<HTMLInputElement>("easy");
  const sunsetBox = find<HTMLInputElement>("sunset");
  const soundBox = find<HTMLInputElement>("sound");
  const settings = find<HTMLDetailsElement>("settings");
  const audio = createFlightAudio();
  const roar = createRoar();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;

  let game: Game | null = null;
  let controls: FlightControls | null = null;
  let from: StartFrom = "runway";
  let shown = "";
  let ticks = 0;
  let nose = false;
  let lit = false;
  let ended: ReturnType<typeof setTimeout> | 0 = 0;
  let today: Promise<Weather> | null = null;

  liveBox.checked = saved("live", true);
  easyBox.checked = saved("easy", true);
  soundBox.checked = !audio.isMuted();

  const setState = (state: "ready" | "loading" | "flying" | "crashed" | "failed") => (root.dataset.state = state);
  const flying = () => root.dataset.state === "flying" || root.dataset.state === "crashed";
  const sync = () => {
    const on = flying() && document.visibilityState === "visible";
    game?.run(on);
    if (!on) roar.update({ speed: 0, throttle: 0, afterburner: 0, brake: 0, running: false });
  };

  const say = (text: string, danger = false) => {
    if (text === shown) return;
    shown = text;
    warning.textContent = text;
    warning.hidden = !text;
    warning.toggleAttribute("data-danger", danger);
  };

  async function applyWeather(): Promise<void> {
    if (!game) return;
    let weather = CLEAR_MORNING;
    if (liveBox.checked) {
      const { lat, lon } = game.map.info.center;
      weatherEl.textContent = "Checking today's weather in Ratnagiri…";
      try {
        weather = await (today ??= fetchWeather(lat, lon));
      } catch (error) {
        today = null; // so switching it on again retries
        console.warn("Live weather unavailable, keeping the clear morning.", error);
      }
      if (!liveBox.checked) return;
    }
    game.setWeather(weather);
    weatherEl.textContent = liveBox.checked && !weather.live ? `Live weather is unavailable, so it's a clear ${sunsetBox.checked ? "evening" : "morning"}` : describe(weather, sunsetBox.checked);
  }

  const restart = () => {
    clearTimeout(ended);
    ended = 0;
    game?.restart(from);
    say("");
    setState("flying");
    sync();
  };

  async function play(choice: StartFrom): Promise<void> {
    from = choice;
    audio.unlockAndStart();
    roar.start();
    setState("loading");
    status.textContent = "Loading Ratnagiri…";
    try {
      const { createGame } = await import("./game.ts");
      game = await createGame({
        canvas,
        small,
        calm,
        readInput: () => controls!.read(),
        onProgress: (done) => (status.textContent = `Loading Ratnagiri… ${Math.round(done * 100)}%`),
        onGlass: roar.glass,
        onCrash: roar.crash,
        onKnock: roar.knock,
        onLost: () => {
          setState("failed");
          status.textContent = "The 3D view stopped. Reload the page to fly again.";
        },
        onFrame(state, heading, height) {
          if (state.phase === "crashed" && root.dataset.state === "flying" && !ended) {
            say("");
            // Long enough to see the crash before the message covers it.
            ended = setTimeout(() => {
              ended = 0;
              setState("crashed");
              root.querySelector<HTMLButtonElement>(".flight-gate [data-again]")!.focus();
            }, 2600);
          }
          roar.update({ speed: state.speed, throttle: state.throttle, afterburner: state.afterburner, brake: state.brake, running: state.phase !== "crashed" });
          // A short buzz when the burner lights, on phones that can.
          if (small && !calm && state.afterburner > 0.2 && !lit) navigator.vibrate?.(45);
          lit = state.afterburner > 0.2;
          if (ticks++ % 6) return;
          speedEl.textContent = String(Math.round(state.speed * KNOTS));
          heightEl.textContent = String(Math.max(0, Math.round(height * FEET)));
          const degrees = Math.round((heading + 360) % 360);
          headingEl.textContent = `${String(degrees).padStart(3, "0")}° ${compass(degrees)}`;
          if (state.phase === "ground" && state.speed > STALL_SPEED) say(small ? "Push the stick up to lift off" : "Hold W to lift off");
          else if (state.phase === "ground" && state.speed < 2) say(small ? "Hold Boost to speed up" : "Hold Shift to speed up");
          else if (state.pullUp) say("Pull up", true);
          else if (state.phase === "air" && state.speed < STALL_SPEED + 6) say("Too slow", true);
          else say("");
          audio.updateTelemetry({ speedRatio: state.speed / 300, boosting: state.afterburner > 0.5, seaSkimming: height < 40 && state.phase === "air", active: state.phase !== "crashed" });
        },
      });
    } catch (error) {
      console.warn("Flight could not start.", error);
      setState("failed");
      status.textContent = "This browser couldn't start the 3D flight. Try another browser or device.";
      return;
    }
    controls = attachControls(root, canvas, {
      onLook: (dx, dy, held) => game?.look(dx, dy, held),
      onKey(code) {
        if (code === "KeyR") restart();
        else if (code === "KeyC") toggleView();
        else if (code === "Escape") settings.open = false;
        else soundBox.click();
      },
    });
    game.setAssist(easyBox.checked);
    game.restart(from);
    setState("flying");
    canvas.focus({ preventScroll: true });
    sync();
    await applyWeather();
    if (import.meta.env.DEV) (window as unknown as { flight: Game }).flight = game;
  }

  const toggleView = () => {
    nose = !nose;
    game?.setView(nose ? "nose" : "chase");
  };

  root.querySelectorAll<HTMLButtonElement>("[data-play]").forEach((button) => button.addEventListener("click", () => void play(button.dataset.play as StartFrom)));
  root.querySelectorAll("[data-again]").forEach((button) => button.addEventListener("click", restart));
  find("view").addEventListener("click", toggleView);
  find("swap-start").addEventListener("click", () => {
    from = from === "runway" ? "air" : "runway";
    settings.open = false;
    restart();
  });
  liveBox.addEventListener("change", () => {
    save("live", liveBox.checked);
    void applyWeather();
  });
  easyBox.addEventListener("change", () => {
    save("easy", easyBox.checked);
    game?.setAssist(easyBox.checked);
  });
  sunsetBox.addEventListener("change", () => {
    game?.setTime(sunsetBox.checked ? "sunset" : "morning");
    void applyWeather();
  });
  soundBox.addEventListener("change", () => {
    audio.setMuted(!soundBox.checked);
    roar.setMuted(!soundBox.checked);
    if (soundBox.checked) {
      audio.unlockAndStart();
      roar.start();
    }
  });
  find("maps").addEventListener("click", () => {
    if (!game) return;
    const { lat, lon } = game.latLon();
    window.open(`https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(5)}%2C${lon.toFixed(5)}&zoom=16&basemap=satellite`, "_blank", "noopener");
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    controls?.dispose();
    game?.dispose();
    audio.dispose();
    roar.dispose();
  });
}

const root = document.querySelector<HTMLElement>("[data-flight]");
if (root) startFlightPage(root);
