/** Keyboard, touch stick, gamepad and drag-to-look, all turned into one FlightInput. */

import { createCockpit, levers, type Cockpit } from "./cockpit.ts";
import { NO_INPUT, type FlightInput } from "./input.ts";

export interface FlightControls {
  read(): FlightInput;
  cockpit: Cockpit;
  dispose(): void;
}

export interface ControlHooks {
  onLook(dx: number, dy: number, held: boolean): void;
  onKey(code: "KeyR" | "KeyC" | "KeyM" | "KeyN" | "KeyF" | "Escape"): void;
  /** Gear or flaps have been switched. */
  onMove(part: "gear" | "flaps"): void;
}

const FLY_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space", "ControlLeft", "KeyX"]);
const DEAD_ZONE = 0.12;

const dead = (v: number) => (Math.abs(v) < DEAD_ZONE ? 0 : (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE));

export function attachControls(root: HTMLElement, canvas: HTMLCanvasElement, hooks: ControlHooks): FlightControls {
  const stop = new AbortController();
  const { signal } = stop;
  const keys = new Set<string>();
  const held = { boost: false, slow: false, brake: false };
  const cockpit = createCockpit(root, signal, hooks.onMove);
  const advanced = () => root.hasAttribute("data-advanced");
  const stick = root.querySelector<HTMLElement>("[data-stick]")!;
  const knob = root.querySelector<HTMLElement>("[data-knob]")!;
  let stickId: number | null = null;
  let stickX = 0;
  let stickY = 0;

  const letGo = () => {
    keys.clear();
    held.boost = held.slow = held.brake = false;
    stickId = null;
    stickX = stickY = 0;
    knob.style.translate = "";
    root.querySelectorAll<HTMLElement>("[data-hold]").forEach((el) => delete el.dataset.pressed);
  };

  window.addEventListener(
    "keydown",
    (e) => {
      if (root.dataset.state !== "flying" || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("a, button, summary, input") && (e.code === "Space" || e.code === "Enter")) return;
      if (e.target instanceof HTMLInputElement && e.code.startsWith("Arrow")) return; // a focused slider keeps its own arrow keys
      if (e.code === "KeyR" || e.code === "KeyC" || e.code === "KeyM" || e.code === "KeyN" || e.code === "KeyF" || e.code === "Escape") {
        if (!e.repeat) hooks.onKey(e.code);
      } else if (advanced() && (e.code === "KeyG" || e.code === "KeyV")) {
        if (e.repeat) return;
        if (e.code === "KeyG") cockpit.swapGear();
        else cockpit.nextFlaps();
      } else if (FLY_KEYS.has(e.code)) {
        e.preventDefault();
        keys.add(e.code);
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener("blur", letGo, { signal });

  const moveStick = (e: PointerEvent) => {
    const box = stick.getBoundingClientRect();
    const reach = box.width * 0.36;
    let x = (e.clientX - box.left - box.width / 2) / reach;
    let y = (e.clientY - box.top - box.height / 2) / reach;
    const far = Math.hypot(x, y);
    if (far > 1) {
      x /= far;
      y /= far;
    }
    knob.style.translate = `${x * reach}px ${y * reach}px`;
    stickX = dead(x);
    stickY = dead(y);
  };
  stick.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      stickId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      moveStick(e);
    },
    { signal },
  );
  stick.addEventListener("pointermove", (e) => e.pointerId === stickId && moveStick(e), { signal });
  for (const type of ["pointerup", "pointercancel"] as const) {
    stick.addEventListener(
      type,
      (e) => {
        if (e.pointerId !== stickId) return;
        stickId = null;
        stickX = stickY = 0;
        knob.style.translate = "";
      },
      { signal },
    );
  }

  root.querySelectorAll<HTMLElement>("[data-hold]").forEach((el) => {
    const name = el.dataset.hold as keyof typeof held;
    const set = (on: boolean) => {
      held[name] = on;
      if (on) el.dataset.pressed = "true";
      else delete el.dataset.pressed;
    };
    el.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        set(true);
      },
      { signal },
    );
    el.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) el.addEventListener(type, () => set(false), { signal });
  });

  let dragId: number | null = null;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      dragId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  canvas.addEventListener("pointermove", (e) => e.pointerId === dragId && hooks.onLook(e.movementX, e.movementY, true), { signal });
  for (const type of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(
      type,
      (e) => {
        if (e.pointerId !== dragId) return;
        dragId = null;
        hooks.onLook(0, 0, false);
      },
      { signal },
    );
  }

  let then = 0;
  let pressed: boolean[] = [];

  const key = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0);

  return {
    read() {
      // The touch stick and gamepads work like a real stick: pull back (down) to climb, push to dive. In easy steering W
      // points up; with advanced controls the keys follow the stick too.
      const pull = key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
      const input: FlightInput = {
        ...NO_INPUT,
        roll: key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft") + stickX,
        pitch: (advanced() ? pull : -pull) + stickY,
        yaw: key("KeyE") - key("KeyQ"),
        boost: held.boost || Boolean(key("ShiftLeft", "ShiftRight")),
        throttleDown: held.slow || Boolean(key("Space", "ControlLeft")),
        brake: held.brake || Boolean(key("Space")),
      };
      let way = key("ShiftLeft", "ShiftRight") - key("KeyX");
      const pad = navigator.getGamepads?.().find((p) => p?.connected && p.mapping === "standard");
      if (pad) {
        input.roll += dead(pad.axes[0]);
        input.pitch += dead(pad.axes[1]);
        input.yaw += (pad.buttons[5]?.value ?? 0) - (pad.buttons[4]?.value ?? 0);
        input.boost ||= (pad.buttons[7]?.value ?? 0) > 0.4;
        input.throttleDown ||= (pad.buttons[6]?.value ?? 0) > 0.4;
        way += dead(pad.buttons[7]?.value ?? 0) - dead(pad.buttons[6]?.value ?? 0);
        input.brake ||= Boolean(pad.buttons[0]?.pressed);
        // B gear, X flaps, Y view, Start restarts. Each acts once a press.
        const now = pad.buttons.map((button) => button.pressed);
        const fresh = (i: number) => now[i] && !pressed[i];
        if (advanced() && fresh(1)) cockpit.swapGear();
        if (advanced() && fresh(2)) cockpit.nextFlaps();
        if (fresh(3)) hooks.onKey("KeyC");
        if (fresh(9)) hooks.onKey("KeyR");
        pressed = now;
      }
      const at = performance.now();
      if (advanced()) cockpit.nudge(way, Math.min(0.1, (at - then) / 1000));
      then = at;
      Object.assign(input, levers(cockpit));
      input.roll = Math.max(-1, Math.min(1, input.roll));
      input.pitch = Math.max(-1, Math.min(1, input.pitch));
      return input;
    },
    cockpit,
    dispose: () => stop.abort(),
  };
}
