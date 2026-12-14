/**
 * Position-locked X/Y/Z axis-drag camera inspection rig.
 * Dragging rotates pitch (X), yaw (Y), and roll (Z) around the vehicle focal origin
 * without ever panning or translating the world focal center.
 */

import { Group, PerspectiveCamera } from "three";

export type AxisMode = "free" | "x" | "y" | "z";

export interface AxisAngles {
  x: number;
  y: number;
  z: number;
}

const DEFAULT_ANGLES: AxisAngles = {
  x: -0.56,
  y: 0.56,
  z: 0,
};

const MIN_PITCH = -1.28;
const MAX_PITCH = -0.18;
const MAX_ROLL = 0.85;
const BASE_DISTANCE = 20.5;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function wrapRadians(angle: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (wrapped <= -Math.PI) wrapped += twoPi;
  return wrapped;
}

export interface CameraRig {
  pivot: Group;
  camera: PerspectiveCamera;
  mode: AxisMode;
  setMode(mode: AxisMode): void;
  applyDragDelta(dx: number, dy: number, zTwistDelta?: number): void;
  resetAngles(): void;
  step(targetX: number, targetY: number, targetZ: number, aspect: number, dt: number, reducedMotion: boolean): void;
  getAnglesDeg(): { x: number; y: number; z: number };
}

export function createCameraRig(): CameraRig {
  const pivot = new Group();
  const camera = new PerspectiveCamera(42, 1, 0.2, 220);
  camera.position.set(0, 0, BASE_DISTANCE);
  pivot.add(camera);

  const target: AxisAngles = { ...DEFAULT_ANGLES };
  const current: AxisAngles = { ...DEFAULT_ANGLES };
  let mode: AxisMode = "free";
  let focusX = 0;
  let focusY = 0.75;
  let focusZ = 0;

  return {
    pivot,
    camera,
    get mode() {
      return mode;
    },
    setMode(next: AxisMode) {
      mode = next;
    },
    applyDragDelta(dx: number, dy: number, zTwistDelta = 0) {
      const sens = 0.0065;
      if (mode === "x") {
        target.x = clamp(target.x - dy * sens, MIN_PITCH, MAX_PITCH);
      } else if (mode === "y") {
        target.y -= dx * sens;
      } else if (mode === "z") {
        target.z = clamp(target.z + (dx * sens + zTwistDelta), -MAX_ROLL, MAX_ROLL);
      } else {
        target.y -= dx * sens;
        target.x = clamp(target.x - dy * sens, MIN_PITCH, MAX_PITCH);
        if (Math.abs(zTwistDelta) > 0) {
          target.z = clamp(target.z + zTwistDelta, -MAX_ROLL, MAX_ROLL);
        }
      }
    },
    resetAngles() {
      target.x = DEFAULT_ANGLES.x;
      target.y = DEFAULT_ANGLES.y;
      target.z = DEFAULT_ANGLES.z;
    },
    step(targetX: number, targetY: number, targetZ: number, aspect: number, dt: number, reducedMotion: boolean) {
      const followEase = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
      const rotEase = reducedMotion ? 1 : 1 - Math.exp(-dt * 14);

      focusX += (targetX - focusX) * followEase;
      focusY += (0.75 + targetY * 0.45 - focusY) * followEase;
      focusZ += (targetZ - focusZ) * followEase;
      pivot.position.set(focusX, focusY, focusZ);

      current.x += (target.x - current.x) * rotEase;
      current.y += (target.y - current.y) * rotEase;
      current.z += (target.z - current.z) * rotEase;
      pivot.rotation.set(current.x, current.y, current.z, "YXZ");

      // Pull camera back gently on narrow portrait viewports so the track stays legible.
      const distance = BASE_DISTANCE * Math.max(1, 1.05 / Math.max(0.45, aspect));
      camera.position.set(0, 0, distance);
    },
    getAnglesDeg() {
      return {
        x: Math.round((current.x * 180) / Math.PI),
        y: Math.round((wrapRadians(current.y) * 180) / Math.PI),
        z: Math.round((current.z * 180) / Math.PI),
      };
    },
  };
}
