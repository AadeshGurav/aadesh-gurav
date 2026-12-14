/**
 * Pure 3-axis rotation math helpers and locked-origin invariants.
 * Framework-free and dependency-free.
 */

export type AxisMode = "free" | "x" | "y" | "z";
export type EulerTriple = [number, number, number];

export interface AxisRotatable {
  rotation: { x: number; y: number; z: number };
  position: { set(x: number, y: number, z: number): unknown };
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface NormalizedPointerCircle {
  nx: number;
  ny: number;
  radius: number;
  angle: number;
}

export interface AxisDragInput {
  mode: AxisMode;
  dx: number;
  dy: number;
  shiftKey?: boolean;
  inPerimeter?: boolean;
  angleDelta?: number;
  sensitivity?: number;
}

export const DEFAULT_SENSITIVITY = 0.0085;
export const DEFAULT_MAX_PITCH = Math.PI * 0.48;
export const PERIMETER_RING_RATIO = 0.72;

const TWO_PI = Math.PI * 2;

export const finiteOrZero = (v: number): number => (Number.isFinite(v) ? v : 0);
export const clampAbs = (v: number, limit: number): number => Math.max(-limit, Math.min(limit, v));

/** Wraps an angle in radians into `(-PI, PI]`. */
export function wrapAngle(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  if (angle > -Math.PI && angle <= Math.PI) return angle === 0 ? 0 : angle;
  let wrapped = (angle + Math.PI) % TWO_PI;
  if (wrapped <= 0) wrapped += TWO_PI;
  const result = wrapped - Math.PI;
  return result === 0 ? 0 : result;
}

/** Computes the shortest signed angular delta from `from` to `to` in `(-PI, PI]`. */
export function shortestAngleDelta(from: number, to: number): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return wrapAngle(to - from);
}

/** Clamps X-axis pitch symmetrically to prevent upside-down gimbal flips. */
export function clampPitch(angle: number, maxPitch = DEFAULT_MAX_PITCH): number {
  if (!Number.isFinite(angle)) return 0;
  if (maxPitch === Infinity) return wrapAngle(angle);
  const limit = Number.isFinite(maxPitch) ? Math.abs(maxPitch) : DEFAULT_MAX_PITCH;
  const clamped = clampAbs(angle, limit);
  return clamped === 0 ? 0 : clamped;
}

/** Returns true when normalized pointer coords lie in the outer Z-roll perimeter ring. */
export function isPerimeterRollZone(nx: number, ny: number, threshold = PERIMETER_RING_RATIO): boolean {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
  const safeThreshold = Number.isFinite(threshold) ? Math.max(0, threshold) : PERIMETER_RING_RATIO;
  return Math.hypot(nx, ny) > safeThreshold;
}

/** Maps viewport coordinates into a half-min-dimension unit circle centered on `rect`. */
export function normalizePointerToCircle(clientX: number, clientY: number, rect: RectLike): NormalizedPointerCircle {
  const halfMin = Math.max(1, Math.min(rect.width, rect.height) * 0.5);
  const nx = (finiteOrZero(clientX) - (rect.left + rect.width * 0.5)) / halfMin;
  const ny = (finiteOrZero(clientY) - (rect.top + rect.height * 0.5)) / halfMin;
  return { nx, ny, radius: Math.hypot(nx, ny), angle: Math.atan2(ny, nx) };
}

/** Computes `[deltaRx, deltaRy, deltaRz]` for one drag step in the active axis mode. */
export function computeAxisDragRotation(input: AxisDragInput): EulerTriple {
  const dx = finiteOrZero(input.dx);
  const dy = finiteOrZero(input.dy);
  const rawSensitivity = finiteOrZero(input.sensitivity ?? DEFAULT_SENSITIVITY);
  const sensitivity = rawSensitivity > 0 ? rawSensitivity : DEFAULT_SENSITIVITY;
  const rollDelta =
    input.angleDelta !== undefined && Number.isFinite(input.angleDelta)
      ? -input.angleDelta
      : -dx * sensitivity;

  if (input.mode === "x") return [dy * sensitivity, 0, 0];
  if (input.mode === "y") return [0, dx * sensitivity, 0];
  if (input.mode === "z") return [0, 0, rollDelta];
  if (input.shiftKey || input.inPerimeter) return [0, 0, rollDelta];
  return [dy * sensitivity, dx * sensitivity, 0];
}

/** Enforces the locked-origin invariant so Three.js objects never pan/translate. */
export function lockOriginPosition(target: AxisRotatable): void {
  target.position.set(0, 0, 0);
}
