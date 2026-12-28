/** The advanced controls: throttle lever, gear, flaps and the extra read-outs. Keys, touch and gamepad all move the same ones. */

import type { FlightState } from "./flight.ts";
import type { FlightInput } from "./input.ts";

export interface Cockpit {
  lever: number;
  gearDown: boolean;
  flaps: number;
  /** Moves the lever while a key is held, 1 up or -1 down. It stops at full power; press again for the burner. */
  nudge(way: number, dt: number): void;
  swapGear(): void;
  nextFlaps(): void;
  /** Sets the levers to what the jet is doing, after a restart or when advanced controls are switched on. */
  match(state: FlightState): void;
  show(state: FlightState): void;
}

const FULL = 1.2;
const FLAP_NAMES = ["Up", "Half", "Full"];

export function createCockpit(root: HTMLElement, signal: AbortSignal, onMove: (part: "gear" | "flaps") => void): Cockpit {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const slot = find("lever");
  const slider = slot.querySelector("input")!;
  const power = find("power");
  const gear = find("gear");
  const flaps = find("flaps");
  const [climb, angle, load] = [find("climb"), find("angle"), find("load")];
  let gate = false; // the key was let go at full power, so the next press lights the burner

  const cockpit: Cockpit = {
    lever: 0,
    gearDown: true,
    flaps: 0,
    nudge(way, dt) {
      if (!way) gate = cockpit.lever >= 1;
      else if (way > 0) set(gate ? FULL : Math.min(1, cockpit.lever + way * 0.55 * dt));
      else {
        gate = false;
        set(cockpit.lever > 1 ? 1 : cockpit.lever + way * 0.55 * dt);
      }
    },
    swapGear() {
      cockpit.gearDown = !cockpit.gearDown;
      onMove("gear");
      label();
    },
    nextFlaps() {
      cockpit.flaps = cockpit.flaps >= 1 ? 0 : cockpit.flaps + 0.5;
      onMove("flaps");
      label();
    },
    match(state) {
      set(state.throttle + state.afterburner * 0.2);
      cockpit.gearDown = state.gear > 0.5;
      cockpit.flaps = Math.round(state.flaps * 2) / 2;
      label();
    },
    show(state) {
      climb.textContent = `${Math.round((state.climb * 196.85) / 50) * 50}`.replace("-", "−");
      angle.textContent = `${Math.round((state.angle * 180) / Math.PI)}°`.replace("-", "−");
      load.textContent = state.g.toFixed(1).replace("-", "−");
      gear.toggleAttribute("data-moving", state.phase === "air" && Math.abs(state.gear - (cockpit.gearDown ? 1 : 0)) > 0.1);
    },
  };

  const label = () => {
    gear.setAttribute("aria-pressed", String(cockpit.gearDown));
    gear.querySelector("strong")!.textContent = cockpit.gearDown ? "Down" : "Up";
    flaps.querySelector("strong")!.textContent = FLAP_NAMES[cockpit.flaps * 2];
  };
  const set = (value: number) => {
    cockpit.lever = Math.max(0, Math.min(FULL, value));
    const percent = Math.round(cockpit.lever * 100);
    slider.value = String(percent);
    slider.setAttribute("aria-valuetext", percent > 100 ? "Afterburner" : `${percent}%`);
    power.textContent = percent > 100 ? "Burner" : `${percent}%`;
    slot.style.setProperty("--power", String(cockpit.lever / FULL));
    slot.toggleAttribute("data-lit", percent > 100);
  };

  // A click must not leave the button focused, or Space would press it again instead of braking.
  root.querySelector(".flight-cockpit")!.addEventListener("mousedown", (e) => e.preventDefault(), { signal });
  // Phones may send no click for a second finger while the first holds the stick, so touches act straight away.
  const press = (button: HTMLElement, act: () => void) => {
    let touched = -Infinity;
    button.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "mouse") return;
        touched = e.timeStamp;
        act();
      },
      { signal },
    );
    button.addEventListener("click", (e) => e.timeStamp - touched > 900 && act(), { signal });
  };
  press(gear, () => cockpit.swapGear());
  press(flaps, () => cockpit.nextFlaps());
  slider.addEventListener("input", () => set(Number(slider.value) / 100), { signal });

  // Fingers drag the slot itself, so the lever moves while another finger holds the stick. The slider inside is for keys and screen readers.
  const slide = (e: PointerEvent) => {
    const box = slot.getBoundingClientRect();
    const value = (1 - (e.clientY - box.top - 14) / (box.height - 28)) * FULL;
    set(value > 0.94 && value < 1.06 ? 1 : value);
  };
  let holding: number | null = null;
  slot.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      holding = e.pointerId;
      slot.setPointerCapture(e.pointerId);
      slide(e);
    },
    { signal },
  );
  slot.addEventListener("pointermove", (e) => e.pointerId === holding && slide(e), { signal });
  for (const type of ["pointerup", "pointercancel"] as const) slot.addEventListener(type, () => (holding = null), { signal });
  label();
  set(0);
  return cockpit;
}

export const levers = ({ lever, gearDown, flaps }: Cockpit): Pick<FlightInput, "lever" | "gearDown" | "flaps"> => ({ lever, gearDown, flaps });
