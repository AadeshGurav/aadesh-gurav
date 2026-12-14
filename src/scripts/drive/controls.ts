/**
 * Keyboard, pointer X/Y/Z axis-drag, and mobile virtual thumbstick input controller
 * for the Coastal Drive playground.
 */

import type { AxisMode } from "./camera-rig.ts";
import type { DriveInput } from "./types.ts";
import type { DriveWorld } from "./world.ts";

export interface ControlsOptions {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  world: DriveWorld;
  isActive: () => boolean;
  onResetCar: () => void;
}

export interface DriveControls {
  syncActive(active: boolean): void;
  setAxisMode(mode: AxisMode): void;
  dispose(): void;
}

export function attachDriveControls(options: ControlsOptions): DriveControls {
  const { root, canvas, world, isActive, onResetCar } = options;

  const stick = root.querySelector<HTMLElement>("[data-drive-stick]");
  const knob = root.querySelector<HTMLElement>("[data-drive-knob]");
  const boostBtn = root.querySelector<HTMLButtonElement>("[data-drive-boost]");
  const hopBtn = root.querySelector<HTMLButtonElement>("[data-drive-hop]");

  const keys = new Set<string>();
  let stickThrottle = 0;
  let stickSteer = 0;
  let touchBoost = false;
  let touchHop = false;
  let axisMode: AxisMode = "free";

  function emitInput(): void {
    if (!isActive()) {
      world.setInput({ throttle: 0, steer: 0, boost: false, hop: false });
      return;
    }

    const fwd = keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0;
    const rev = keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0;
    const left = keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0;
    const right = keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0;

    const keyThrottle = fwd - rev;
    const keySteer = left - right;

    const input: DriveInput = {
      throttle: Math.abs(keyThrottle) > 0 ? keyThrottle : stickThrottle,
      steer: Math.abs(keySteer) > 0 ? keySteer : stickSteer,
      boost: keys.has("ShiftLeft") || keys.has("ShiftRight") || touchBoost,
      hop: keys.has("Space") || touchHop,
    };
    world.setInput(input);
  }

  function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!isActive() || isEditableTarget(e.target)) return;
    if (e.code === "KeyR") {
      onResetCar();
      return;
    }
    const driveKeys = [
      "KeyW", "KeyA", "KeyS", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
      "Space", "ShiftLeft", "ShiftRight",
    ];
    if (!driveKeys.includes(e.code)) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    keys.add(e.code);
    emitInput();
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (!keys.delete(e.code)) return;
    emitInput();
  };

  const onBlur = () => {
    keys.clear();
    stickThrottle = 0;
    stickSteer = 0;
    touchBoost = false;
    touchHop = false;
    if (knob) knob.style.transform = "translate3d(0, 0, 0)";
    emitInput();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  // Canvas X/Y/Z axis-drag camera inspection (supports Shift+drag Z roll & two-finger touch twist).
  const pointers = new Map<number, { x: number; y: number }>();
  let lastTwistAngle: number | null = null;

  function pairAngle(): number | null {
    if (pointers.size < 2) return null;
    const [a, b] = Array.from(pointers.values());
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  const onCanvasPointerDown = (e: PointerEvent) => {
    if (!isActive() && e.pointerType === "touch") return;
    if (e.button > 1) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastTwistAngle = pairAngle();
    canvas.setPointerCapture?.(e.pointerId);
    canvas.dataset.dragging = "true";
  };

  const onCanvasPointerMove = (e: PointerEvent) => {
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
  };

  const onCanvasPointerEnd = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    lastTwistAngle = pairAngle();
    if (pointers.size === 0) {
      delete canvas.dataset.dragging;
    }
  };

  canvas.addEventListener("pointerdown", onCanvasPointerDown);
  canvas.addEventListener("pointermove", onCanvasPointerMove);
  canvas.addEventListener("pointerup", onCanvasPointerEnd);
  canvas.addEventListener("pointercancel", onCanvasPointerEnd);

  // Virtual thumbstick for mobile & touch driving.
  let stickPointerId: number | null = null;
  const maxStickRadius = 42;

  function updateStick(clientX: number, clientY: number): void {
    if (!stick) return;
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxStickRadius) {
      dx = (dx / dist) * maxStickRadius;
      dy = (dy / dist) * maxStickRadius;
    }
    if (knob) {
      knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }
    const deadzone = 6;
    stickSteer = Math.abs(dx) < deadzone ? 0 : -dx / maxStickRadius;
    stickThrottle = Math.abs(dy) < deadzone ? 0 : -dy / maxStickRadius;
    emitInput();
  }

  const onStickDown = (e: PointerEvent) => {
    if (!isActive()) return;
    e.preventDefault();
    stickPointerId = e.pointerId;
    stick?.setPointerCapture?.(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };
  const onStickMove = (e: PointerEvent) => {
    if (e.pointerId !== stickPointerId) return;
    updateStick(e.clientX, e.clientY);
  };
  const onStickEnd = (e: PointerEvent) => {
    if (e.pointerId !== stickPointerId) return;
    stickPointerId = null;
    stickThrottle = 0;
    stickSteer = 0;
    if (knob) knob.style.transform = "translate3d(0, 0, 0)";
    emitInput();
  };

  stick?.addEventListener("pointerdown", onStickDown);
  stick?.addEventListener("pointermove", onStickMove);
  stick?.addEventListener("pointerup", onStickEnd);
  stick?.addEventListener("pointercancel", onStickEnd);

  const bindHoldButton = (btn: HTMLButtonElement | null, setter: (on: boolean) => void) => {
    if (!btn) return () => {};
    const down = (e: PointerEvent) => {
      if (!isActive()) return;
      e.preventDefault();
      btn.setPointerCapture?.(e.pointerId);
      btn.dataset.pressed = "true";
      setter(true);
      emitInput();
    };
    const up = () => {
      delete btn.dataset.pressed;
      setter(false);
      emitInput();
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("pointerleave", up);
    return () => {
      btn.removeEventListener("pointerdown", down);
      btn.removeEventListener("pointerup", up);
      btn.removeEventListener("pointercancel", up);
      btn.removeEventListener("pointerleave", up);
    };
  };

  const cleanupBoost = bindHoldButton(boostBtn, (on) => (touchBoost = on));
  const cleanupHop = bindHoldButton(hopBtn, (on) => (touchHop = on));

  return {
    syncActive(active) {
      if (!active) onBlur();
    },
    setAxisMode(mode) {
      axisMode = mode;
      world.setAxisMode(mode);
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onCanvasPointerDown);
      canvas.removeEventListener("pointermove", onCanvasPointerMove);
      canvas.removeEventListener("pointerup", onCanvasPointerEnd);
      canvas.removeEventListener("pointercancel", onCanvasPointerEnd);
      stick?.removeEventListener("pointerdown", onStickDown);
      stick?.removeEventListener("pointermove", onStickMove);
      stick?.removeEventListener("pointerup", onStickEnd);
      stick?.removeEventListener("pointercancel", onStickEnd);
      cleanupBoost();
      cleanupHop();
    },
  };
}
