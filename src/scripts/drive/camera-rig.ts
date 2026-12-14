/**
 * Position-locked 3D flight chase camera with implicit X/Y/Z axis-drag inspection.
 * Smoothly trails the aircraft's heading and flight path while allowing 360-degree
 * orbit/tilt/twist inspection locked around the aircraft focal center.
 */

import { Group, PerspectiveCamera } from "three";
import type { AircraftState } from "./types.ts";

export type AxisMode = "free" | "x" | "y" | "z";

export interface AxisAngles {
  x: number;
  y: number;
  z: number;
}

const DEFAULT_DRAG: AxisAngles = { x: 0, y: 0, z: 0 };
const BASE_CHASE_PITCH = -0.16;
const MIN_DRAG_PITCH = -1.05;
const MAX_DRAG_PITCH = 0.65;
const MAX_ROLL = 0.85;
const BASE_DISTANCE = 13.5;
const BASE_FOV = 48;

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
  step(aircraft: AircraftState, aspect: number, dt: number, reducedMotion: boolean): void;
  getAnglesDeg(): { x: number; y: number; z: number };
}

export function createCameraRig(): CameraRig {
  const pivot = new Group();
  pivot.rotation.order = "YXZ";
  const camera = new PerspectiveCamera(BASE_FOV, 1, 0.25, 680);
  camera.position.set(0, 0, BASE_DISTANCE);
  pivot.add(camera);

  const dragTarget: AxisAngles = { ...DEFAULT_DRAG };
  const dragCurrent: AxisAngles = { ...DEFAULT_DRAG };
  let mode: AxisMode = "free";
  let focusX = 0;
  let focusY = 16;
  let focusZ = 142;
  let chaseYaw = 0;
  let chasePitch = BASE_CHASE_PITCH;
  let chaseRoll = 0;
  let initialized = false;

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
        dragTarget.x = clamp(dragTarget.x - dy * sens, MIN_DRAG_PITCH, MAX_DRAG_PITCH);
      } else if (mode === "y") {
        dragTarget.y -= dx * sens;
      } else if (mode === "z") {
        dragTarget.z = clamp(dragTarget.z + (dx * sens + zTwistDelta), -MAX_ROLL, MAX_ROLL);
      } else {
        dragTarget.y -= dx * sens;
        dragTarget.x = clamp(dragTarget.x - dy * sens, MIN_DRAG_PITCH, MAX_DRAG_PITCH);
        if (Math.abs(zTwistDelta) > 0) {
          dragTarget.z = clamp(dragTarget.z + zTwistDelta, -MAX_ROLL, MAX_ROLL);
        }
      }
    },
    resetAngles() {
      dragTarget.x = DEFAULT_DRAG.x;
      dragTarget.y = DEFAULT_DRAG.y;
      dragTarget.z = DEFAULT_DRAG.z;
    },
    step(aircraft: AircraftState, aspect: number, dt: number, reducedMotion: boolean) {
      const targetFocusY = aircraft.y + 0.65;
      const targetChasePitch = clamp(aircraft.pitch * 0.48 + BASE_CHASE_PITCH, -0.58, 0.34);
      const targetChaseRoll = aircraft.roll * 0.22;

      if (!initialized || reducedMotion) {
        initialized = true;
        focusX = aircraft.x;
        focusY = targetFocusY;
        focusZ = aircraft.z;
        chaseYaw = aircraft.yaw;
        chasePitch = targetChasePitch;
        chaseRoll = targetChaseRoll;
        dragCurrent.x = dragTarget.x;
        dragCurrent.y = dragTarget.y;
        dragCurrent.z = dragTarget.z;
      } else {
        const posEase = 1 - Math.exp(-dt * 14);
        const yawEase = 1 - Math.exp(-dt * 6.5);
        const rotEase = 1 - Math.exp(-dt * 12);

        focusX += (aircraft.x - focusX) * posEase;
        focusY += (targetFocusY - focusY) * posEase;
        focusZ += (aircraft.z - focusZ) * posEase;

        chaseYaw = wrapRadians(chaseYaw + wrapRadians(aircraft.yaw - chaseYaw) * yawEase);
        chasePitch += (targetChasePitch - chasePitch) * yawEase;
        chaseRoll += (targetChaseRoll - chaseRoll) * yawEase;

        dragCurrent.x += (dragTarget.x - dragCurrent.x) * rotEase;
        dragCurrent.y += (dragTarget.y - dragCurrent.y) * rotEase;
        dragCurrent.z += (dragTarget.z - dragCurrent.z) * rotEase;
      }

      pivot.position.set(focusX, focusY, focusZ);
      pivot.rotation.set(
        clamp(chasePitch + dragCurrent.x, -1.32, 0.85),
        chaseYaw + dragCurrent.y,
        clamp(chaseRoll + dragCurrent.z, -1.0, 1.0),
        "YXZ",
      );

      const speedBoost = reducedMotion ? 0 : clamp((aircraft.speed - 24) / 34, 0, 1);
      const targetFov = BASE_FOV + speedBoost * 12;
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov += (targetFov - camera.fov) * (reducedMotion ? 1 : Math.min(1, dt * 8));
        camera.updateProjectionMatrix();
      }

      const distance = BASE_DISTANCE * Math.max(1, 1.02 / Math.max(0.45, aspect)) + speedBoost * 1.4;
      camera.position.set(0, 0, distance);
    },
    getAnglesDeg() {
      return {
        x: Math.round((pivot.rotation.x * 180) / Math.PI),
        y: Math.round((wrapRadians(pivot.rotation.y) * 180) / Math.PI),
        z: Math.round((pivot.rotation.z * 180) / Math.PI),
      };
    },
  };
}
