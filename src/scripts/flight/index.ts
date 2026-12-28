/** Page side of the flight: the start screen, the read-outs, the settings and the sound. Nothing heavy loads before Play. */

import { createFlightAudio } from "../drive/audio.ts";
import { createRoar } from "./roar.ts";
import type { createChart } from "./chart.ts";
import { attachControls, type FlightControls } from "./controls.ts";
import type { Game, StartFrom } from "./game.ts";
import { createFinder, type Place } from "./places.ts";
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
const savedLevel = (key: string, fallback: number): number => {
  try {
    const level = Number.parseInt(localStorage.getItem(`flight:${key}`) ?? "", 10);
    return level >= 0 && level <= 100 ? level : fallback;
  } catch {
    return fallback;
  }
};
const save = (key: string, value: boolean | number | string) => {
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
  const today_ = find("today");
  const liveBox = find<HTMLInputElement>("live");
  const advancedBox = find<HTMLInputElement>("advanced-box");
  const sunsetBox = find<HTMLInputElement>("sunset");
  const effects = find<HTMLInputElement>("effects");
  const music = find<HTMLInputElement>("music");
  const full = find<HTMLButtonElement>("full");
  const settings = find<HTMLDetailsElement>("settings");
  const audio = createFlightAudio(true);
  const roar = createRoar();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;

  let game: Game | null = null;
  let controls: FlightControls | null = null;
  let chart: ReturnType<typeof createChart> | null = null;
  let reading = false; // the big map is open
  let quiet = false;
  let hush = 1; // the engine drops back while a place is being named
  let hideWeather: ReturnType<typeof setTimeout> | 0 = 0;
  let from: StartFrom = "runway";
  let shown = "";
  let ticks = 0;
  let nose = false;
  let lit = false;
  let landed = ""; // how the last touchdown went, shown while the jet rolls out
  let ended: ReturnType<typeof setTimeout> | 0 = 0;
  let today: Promise<Weather> | null = null;

  liveBox.checked = saved("live", true);
  advancedBox.checked = saved("advanced", false);
  root.toggleAttribute("data-advanced", advancedBox.checked);
  effects.value = String(savedLevel("effects", 100));
  music.value = String(savedLevel("music", 60));

  /** Loudness is felt, not measured: half way on the slider should sound about half as loud. */
  const applySound = () => {
    const level = (slider: HTMLInputElement) => (quiet ? 0 : (Number(slider.value) / 100) ** 1.6);
    roar.setVolume(level(effects) * hush);
    audio.setVolume(level(music));
  };
  applySound();

  // Phones and desktops go full screen on Play. iPhones only allow it for a page opened from the home screen.
  const alone = matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;
  const canFill = document.fullscreenEnabled && !alone;
  full.hidden = !canFill;
  root.querySelectorAll<HTMLElement>("[data-install]").forEach((el) => (el.hidden = canFill || alone || !small));
  const fill = async (on: boolean) => {
    if (!canFill || on === Boolean(document.fullscreenElement)) return;
    try {
      await (on ? root.requestFullscreen({ navigationUI: "hide" }) : document.exitFullscreen());
    } catch (error) {
      console.warn("The browser refused full screen.", error);
    }
  };
  const toggleFull = () => void fill(!document.fullscreenElement);
  document.addEventListener("fullscreenchange", () => (full.textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"));

  const finder = createFinder();
  const found = new Set<string>();
  try {
    for (const name of JSON.parse(localStorage.getItem("flight:found") ?? "[]")) found.add(String(name));
  } catch {
    // Nothing saved yet, or storage is off.
  }
  const foundEl = find("found");
  let hideFound: ReturnType<typeof setTimeout> | 0 = 0;
  /** The moment someone recognises a real place: its name over the view and a chord in the music. */
  const reveal = (place: Place) => {
    found.add(place.name);
    save("found", JSON.stringify([...found]));
    clearTimeout(hideFound);
    const name = document.createElement("strong");
    const note = document.createElement("span");
    name.textContent = place.name;
    note.textContent = place.note;
    foundEl.replaceChildren(name, note);
    weatherEl.setAttribute("data-gone", "");
    audio.playStationChord();
    hush = 0.3;
    applySound();
    setTimeout(() => {
      hush = 1;
      applySound();
    }, 3200);
    if (small && !calm) navigator.vibrate?.(30);
    hideFound = setTimeout(() => foundEl.replaceChildren(), 6500);
  };

  const setState = (state: "ready" | "loading" | "flying" | "crashed" | "failed") => (root.dataset.state = state);
  const flying = () => root.dataset.state === "flying" || root.dataset.state === "crashed";
  const sync = () => {
    const on = flying() && !reading && document.visibilityState === "visible";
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

  /** Shows the weather for a while, then clears the view. It stays in Settings. */
  const showWeather = (text: string) => {
    clearTimeout(hideWeather);
    weatherEl.textContent = today_.textContent = text;
    weatherEl.removeAttribute("data-gone");
    hideWeather = setTimeout(() => weatherEl.setAttribute("data-gone", ""), 9000);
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
    showWeather(liveBox.checked && !weather.live ? `Live weather is unavailable, so it's a clear ${sunsetBox.checked ? "evening" : "morning"}` : describe(weather, sunsetBox.checked));
  }

  const restart = () => {
    clearTimeout(ended);
    ended = 0;
    game?.restart(from);
    if (game) controls?.cockpit.match(game.state());
    landed = "";
    say("");
    setState("flying");
    sync();
  };

  async function play(choice: StartFrom): Promise<void> {
    from = choice;
    void fill(true);
    audio.unlockAndStart();
    roar.start();
    setState("loading");
    status.textContent = "Loading Ratnagiri…";
    try {
      const [{ createGame }, { createChart }] = await Promise.all([import("./game.ts"), import("./chart.ts")]);
      game = await createGame({
        canvas,
        glass: find<HTMLCanvasElement>("glass"),
        small,
        calm,
        readInput: () => controls!.read(),
        onProgress: (done) => (status.textContent = `Loading Ratnagiri… ${Math.round(done * 100)}%`),
        onGlass: roar.glass,
        onCrash: roar.crash,
        onKnock: roar.knock,
        onTouch(sink) {
          roar.tyres(Math.min(1, 0.25 + sink / 6));
          if (small && !calm) navigator.vibrate?.(Math.round(20 + sink * 12));
          if (sink > 0.4 || !landed) landed = `${sink < 1.3 ? "Smooth landing" : sink < 2.6 ? "Good landing" : "Hard landing"}, ${Math.round((sink * 196.85) / 10) * 10} ft a minute`;
        },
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
              root.querySelector("[data-why]")!.textContent = state.why;
              setState("crashed");
              root.querySelector<HTMLButtonElement>(".flight-gate [data-again]")!.focus();
            }, 2600);
          }
          roar.update({ speed: state.speed, throttle: state.throttle, afterburner: state.afterburner, brake: state.brake, running: state.phase !== "crashed" });
          // A short buzz when the burner lights, on phones that can.
          if (small && !calm && state.afterburner > 0.2 && !lit) navigator.vibrate?.(45);
          lit = state.afterburner > 0.2;
          if (ticks++ % 2 === 0) chart?.update(state.position.x, state.position.z, heading);
          if (ticks % 6) return;
          const place = state.phase === "air" ? finder.look(state.position.x, state.position.z, heading, height) : null;
          if (place) reveal(place);
          speedEl.textContent = String(Math.round(state.speed * KNOTS));
          heightEl.textContent = String(Math.max(0, Math.round(height * FEET)));
          const degrees = Math.round((heading + 360) % 360);
          headingEl.textContent = `${String(degrees).padStart(3, "0")}° ${compass(degrees)}`;
          const advanced = advancedBox.checked;
          if (advanced) controls?.cockpit.show(state);
          if (state.phase === "air" && height > 30) landed = "";
          if (state.phase === "ground") {
            const full = advanced ? controls!.cockpit.lever > 0.5 : state.throttle > 0.2;
            if (full) landed = "";
            if (landed && state.speed > 2) say(landed);
            else if (full && !state.slow) say(small ? "Pull the stick down to lift off" : advanced ? "Hold S to lift off" : "Hold W to lift off");
            else if (state.speed < 2 && !full) say(advanced ? (small ? "Push the throttle up" : "Hold Shift to open the throttle") : small ? "Hold Boost to speed up" : "Hold Shift to speed up");
            else say("");
          } else if (state.phase === "air" && advanced && !controls!.cockpit.gearDown && height < 90 && state.climb < -1 && state.speed < 105) say("Wheels are up", true);
          else if (advanced && controls!.cockpit.gearDown && state.gear < 0.5 && state.speed > 150) say("Too fast for the wheels");
          else if (advanced && controls!.cockpit.flaps && state.speed > 170) say("Too fast for the flaps");
          else if (state.pullUp) say("Pull up", true);
          else if (state.phase === "air" && state.slow) say("Too slow", true);
          else say("");
          if (warning.hasAttribute("data-danger") && !warning.hidden) roar.alarm();
          audio.updateTelemetry({ speedRatio: state.speed / 300, boosting: state.afterburner > 0.5, seaSkimming: height < 40 && state.phase === "air", active: state.phase !== "crashed" });
        },
      });
      chart = createChart(root, game.map, game.pictures, found, {
        onOpen(open) {
          reading = open;
          sync();
        },
        onFlyTo(place) {
          from = place;
          restart();
        },
      });
    } catch (error) {
      console.warn("Flight could not start.", error);
      setState("failed");
      status.textContent = "This browser couldn't start the 3D flight. Try another browser or device.";
      return;
    }
    controls = attachControls(root, canvas, {
      onMove: roar.motor,
      onLook: (dx, dy, held) => game?.look(dx, dy, held),
      onKey(code) {
        if (code === "KeyR") restart();
        else if (code === "KeyC") toggleView();
        else if (code === "Escape") settings.open = false;
        else if (code === "KeyM") chart?.open();
        else if (code === "KeyF") toggleFull();
        else {
          quiet = !quiet;
          applySound();
        }
      },
    });
    game.setAdvanced(advancedBox.checked);
    game.restart(from);
    controls.cockpit.match(game.state());
    setState("flying");
    canvas.focus({ preventScroll: true });
    sync();
    await applyWeather();
    // Opened from the story page, the tap that started the game was on another page, and browsers keep sound off
    // until this one is touched.
    for (const type of ["pointerdown", "keydown"])
      addEventListener(type, () => { audio.unlockAndStart(); roar.start(); }, { once: true });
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
  // Otherwise the next press of Space would open the settings again instead of braking.
  settings.addEventListener("toggle", () => {
    if (!settings.open && root.dataset.state === "flying") canvas.focus({ preventScroll: true });
  });
  liveBox.addEventListener("change", () => {
    save("live", liveBox.checked);
    void applyWeather();
  });
  advancedBox.addEventListener("change", () => {
    save("advanced", advancedBox.checked);
    root.toggleAttribute("data-advanced", advancedBox.checked);
    if (!game) return;
    controls?.cockpit.match(game.state());
    game.setAdvanced(advancedBox.checked);
  });
  sunsetBox.addEventListener("change", () => {
    game?.setTime(sunsetBox.checked ? "sunset" : "morning");
    void applyWeather();
  });
  for (const [name, slider] of [["effects", effects], ["music", music]] as const) {
    slider.addEventListener("input", () => {
      quiet = false;
      save(name, Number(slider.value));
      applySound();
      audio.unlockAndStart();
      roar.start();
    });
  }
  full.addEventListener("click", toggleFull);
  find("maps").addEventListener("click", () => {
    if (!game) return;
    const { lat, lon } = game.latLon();
    window.open(`https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(5)}%2C${lon.toFixed(5)}&zoom=16&basemap=satellite`, "_blank", "noopener");
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    controls?.dispose();
    chart?.dispose();
    game?.dispose();
    audio.dispose();
    roar.dispose();
  });
}

const root = document.querySelector<HTMLElement>("[data-flight]");
if (root) startFlightPage(root);
