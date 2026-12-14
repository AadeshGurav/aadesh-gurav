/**
 * Keyboard, implicit 3-axis camera drag, and mobile virtual thumbstick controller
 * for the Konkan Coastal Flight playground.
 */

import type { AxisMode } from "./camera-rig.ts";
import type { FlightInput } from "./types.ts";
import type { DriveWorld } from "./world.ts";

export interface ControlsOptions {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  world: DriveWorld;
  isActive: () => boolean;
  onResetFlight: () => void;
  onUserGesture?: () => void;
}

export interface DriveControls {
  syncActive(active: boolean): void;
  setAxisMode(mode: AxisMode): void;
  dispose(): void;
}

const ZERO_INPUT: FlightInput = {
  pitchUp: false, pitchDown: false, turnLeft: false, turnRight: false,
  boost: false, brake: false, rollLeft: false, rollRight: false,
  stickX: 0, stickY: 0,
};

const FLIGHT_KEY_CODES = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space", "ShiftLeft", "ShiftRight",
]);

function clampAxis(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function attachDriveControls(options: ControlsOptions): DriveControls {
  const { root, canvas, world, isActive, onResetFlight, onUserGesture } = options;

  const stick = root.querySelector<HTMLElement>("[data-drive-stick]");
  const knob = root.querySelector<HTMLElement>("[data-drive-knob]");
  const boostBtn = root.querySelector<HTMLButtonElement>("[data-drive-boost]");
  const brakeBtn = root.querySelector<HTMLButtonElement>("[data-drive-brake]");

  const ac = new AbortController();
  const { signal } = ac;
  const keys = new Set<string>();
  let stickX = 0;
  let stickY = 0;
  let touchBoost = false;
  let touchBrake = false;
  let axisMode: AxisMode = "free";

  function emitInput(): void {
    if (!isActive()) {
      world.setInput(ZERO_INPUT);
      return;
    }

    world.setInput({
      pitchUp: keys.has("KeyW") || keys.has("ArrowUp"),
      pitchDown: keys.has("KeyS") || keys.has("ArrowDown"),
      turnLeft: keys.has("KeyA") || keys.has("ArrowLeft"),
      turnRight: keys.has("KeyD") || keys.has("ArrowRight"),
      boost: keys.has("ShiftLeft") || keys.has("ShiftRight") || touchBoost,
      brake: keys.has("Space") || touchBrake,
      rollLeft: keys.has("KeyQ"),
      rollRight: keys.has("KeyE"),
      stickX,
      stickY,
    });
  }

  const onBlur = () => {
    keys.clear();
    stickX = 0;
    stickY = 0;
    touchBoost = false;
    touchBrake = false;
    if (knob) knob.style.transform = "translate3d(0, 0, 0)";
    emitInput();
  };

  window.addEventListener("keydown", (e: KeyboardEvent) => {
    if (!isActive() || isEditableTarget(e.target)) return;
    if (e.code === "KeyR") {
      onUserGesture?.();
      onResetFlight();
      return;
    }
    if (!FLIGHT_KEY_CODES.has(e.code)) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    onUserGesture?.();
    if (keys.has(e.code)) return;
    keys.add(e.code);
    emitInput();
  }, { signal });

  window.addEventListener("keyup", (e: KeyboardEvent) => {
    if (keys.delete(e.code)) emitInput();
  }, { signal });

  window.addEventListener("blur", onBlur, { signal });
  root.addEventListener("pointerdown", () => {
    if (isActive()) onUserGesture?.();
  }, { signal });

  // Hidden implicit 3-axis camera drag (supports Shift+drag Z-roll & two-finger touch twist).
  const pointers = new Map<number, { x: number; y: number }>();
  let lastTwistAngle: number | null = null;

  function pairAngle(): number | null {
    if (pointers.size < 2) return null;
    const [a, b] = Array.from(pointers.values());
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  canvas.addEventListener("pointerdown", (e: PointerEvent) => {
    if (!isActive() && e.pointerType === "touch") return;
    if (e.button > 1) return;
    if (isActive()) onUserGesture?.();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastTwistAngle = pairAngle();
    canvas.setPointerCapture?.(e.pointerId);
    canvas.dataset.dragging = "true";
  }, { signal });

  canvas.addEventListener("pointermove", (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    let twistDelta = 0;
    const nextAngle = pairAngle();
    if (nextAngle !== null && lastTwistAngle !== null) {
      twistDelta = nextAngle - lastTwistAngle;
      if (twistDelta > Math.PI) twistDelta -= Math.PI * 2;
      if (twistDelta < -Math.PI) twistDelta += Math.PI * 2;
    }
    lastTwistAngle = nextAngle;

    if (e.shiftKey && axisMode === "free") {
      world.setAxisMode("z");
      world.applyAxisDrag(dx, dy, twistDelta);
      world.setAxisMode("free");
    } else {
      world.applyAxisDrag(dx, dy, twistDelta);
    }
  }, { signal });

  const onCanvasPointerEnd = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    lastTwistAngle = pairAngle();
    if (pointers.size === 0) delete canvas.dataset.dragging;
  };
  canvas.addEventListener("pointerup", onCanvasPointerEnd, { signal });
  canvas.addEventListener("pointercancel", onCanvasPointerEnd, { signal });

  // Virtual thumbstick: stickX (+right/-left), stickY (+climb/-dive).
  let stickPointerId: number | null = null;
  const maxStickRadius = 42;
  const stickDeadzone = 6;

  function updateStick(clientX: number, clientY: number): void {
    if (!stick) return;
    const rect = stick.getBoundingClientRect();
    let dx = clientX - (rect.left + rect.width * 0.5);
    let dy = clientY - (rect.top + rect.height * 0.5);
    const dist = Math.hypot(dx, dy);
    if (dist > maxStickRadius) {
      dx = (dx / dist) * maxStickRadius;
      dy = (dy / dist) * maxStickRadius;
    }
    if (knob) {
      knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }
    stickX = Math.abs(dx) < stickDeadzone ? 0 : clampAxis(dx / maxStickRadius);
    stickY = Math.abs(dy) < stickDeadzone ? 0 : clampAxis(-dy / maxStickRadius);
    emitInput();
  }

  stick?.addEventListener("pointerdown", (e: PointerEvent) => {
    if (!isActive()) return;
    e.preventDefault();
    onUserGesture?.();
    stickPointerId = e.pointerId;
    stick.setPointerCapture?.(e.pointerId);
    updateStick(e.clientX, e.clientY);
  }, { signal });

  stick?.addEventListener("pointermove", (e: PointerEvent) => {
    if (e.pointerId === stickPointerId) updateStick(e.clientX, e.clientY);
  }, { signal });

  const onStickEnd = (e: PointerEvent) => {
    if (e.pointerId !== stickPointerId) return;
    stickPointerId = null;
    stickX = 0;
    stickY = 0;
    if (knob) knob.style.transform = "translate3d(0, 0, 0)";
    emitInput();
  };
  stick?.addEventListener("pointerup", onStickEnd, { signal });
  stick?.addEventListener("pointercancel", onStickEnd, { signal });

  const bindHoldButton = (btn: HTMLButtonElement | null, setter: (on: boolean) => void) => {
    if (!btn) return;
    btn.addEventListener("pointerdown", (e: PointerEvent) => {
      if (!isActive()) return;
      e.preventDefault();
      onUserGesture?.();
      btn.setPointerCapture?.(e.pointerId);
      btn.dataset.pressed = "true";
      setter(true);
      emitInput();
    }, { signal });
    const up = () => {
      delete btn.dataset.pressed;
      setter(false);
      emitInput();
    };
    btn.addEventListener("pointerup", up, { signal });
    btn.addEventListener("pointercancel", up, { signal });
    btn.addEventListener("pointerleave", up, { signal });
  };

  bindHoldButton(boostBtn, (on) => (touchBoost = on));
  bindHoldButton(brakeBtn, (on) => (touchBrake = on));

  return {
    syncActive(active) {
      if (!active) onBlur();
    },
    setAxisMode(mode) {
      axisMode = mode;
      world.setAxisMode(mode);
    },
    dispose() {
      ac.abort();
    },
  };
}
