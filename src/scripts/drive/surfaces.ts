/**
 * Konkan archipelago terrain sampling, station beacon proximity, and soft world bounds.
 */

import {
  ISLANDS,
  MAX_ALTITUDE,
  MIN_ALTITUDE,
  TRACK_STATIONS,
  WORLD_HALF_X,
  WORLD_HALF_Z,
} from "./track.ts";
import type { AircraftState } from "./types.ts";

const SOFT_BOUND_MARGIN = 22;
const STATION_ALTITUDE_WINDOW = 14;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let wrapped = ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (wrapped <= -Math.PI) wrapped += twoPi;
  return wrapped;
}

/**
 * Returns the approximate terrain elevation under (x, z) so low-flying aircraft
 * skim smoothly over Konkan island plateaus and sea stacks.
 */
export function sampleIslandFloor(x: number, z: number): number {
  let maxFloor = 0;
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dz = z - island.z;
    const distSq = dx * dx + dz * dz;
    if (distSq >= island.radius * island.radius) continue;

    const t = 1 - Math.sqrt(distSq) / island.radius;
    const profile = t <= 0.35 ? t / 0.35 : 1;
    maxFloor = Math.max(maxFloor, island.height * profile);
  }
  return maxFloor;
}

/**
 * Finds the closest station beacon whose 3D capture zone contains (x, y, z).
 */
export function findStationAt(x: number, y: number, z: number): string | null {
  let closestId: string | null = null;
  let closestDistSq = Infinity;

  for (const station of TRACK_STATIONS) {
    const dx = x - station.x;
    const dz = z - station.z;
    const horizDistSq = dx * dx + dz * dz;
    if (horizDistSq > station.beaconRadius * station.beaconRadius) continue;
    if (Math.abs(y - station.y) > STATION_ALTITUDE_WINDOW) continue;

    const dy = y - station.y;
    const distSq = horizDistSq + dy * dy;
    if (distSq < closestDistSq) {
      closestDistSq = distSq;
      closestId = station.id;
    }
  }
  return closestId;
}

/**
 * Applies smooth soft-turnback near horizontal world edges and sea/ceiling altitude cushions.
 */
export function applyWorldBounds(a: AircraftState, dt: number): void {
  const softLimitX = WORLD_HALF_X - SOFT_BOUND_MARGIN;
  const softLimitZ = WORLD_HALF_Z - SOFT_BOUND_MARGIN;

  let pushX = 0;
  let pushZ = 0;
  if (a.x > softLimitX) pushX = -(a.x - softLimitX) / SOFT_BOUND_MARGIN;
  else if (a.x < -softLimitX) pushX = (-softLimitX - a.x) / SOFT_BOUND_MARGIN;

  if (a.z > softLimitZ) pushZ = -(a.z - softLimitZ) / SOFT_BOUND_MARGIN;
  else if (a.z < -softLimitZ) pushZ = (-softLimitZ - a.z) / SOFT_BOUND_MARGIN;

  const pushMag = Math.hypot(pushX, pushZ);
  if (pushMag > 0.001) {
    const edgeFactor = clamp(pushMag, 0, 1);
    const targetYaw = Math.atan2(-pushX, -pushZ);
    const deltaYaw = wrapAngle(targetYaw - a.yaw);
    a.yaw = wrapAngle(a.yaw + deltaYaw * Math.min(1, dt * 2.8 * edgeFactor));
    a.roll = clamp(a.roll + clamp(deltaYaw, -1, 1) * edgeFactor * dt * 1.6, -1.15, 1.15);
  }

  a.x = clamp(a.x, -WORLD_HALF_X, WORLD_HALF_X);
  a.z = clamp(a.z, -WORLD_HALF_Z, WORLD_HALF_Z);

  const terrainFloor = sampleIslandFloor(a.x, a.z);
  const minAllowedY = Math.max(MIN_ALTITUDE, terrainFloor > 0 ? terrainFloor + 1.8 : MIN_ALTITUDE);

  if (a.y < minAllowedY + 1.5 && a.pitch < 0) {
    a.pitch *= Math.exp(-8 * dt);
  }
  if (a.y <= minAllowedY) {
    a.y = minAllowedY;
    if (a.pitch < 0) a.pitch = 0;
  }

  if (a.y > MAX_ALTITUDE - 5 && a.pitch > 0) {
    a.pitch *= Math.exp(-8 * dt);
  }
  if (a.y >= MAX_ALTITUDE) {
    a.y = MAX_ALTITUDE;
    if (a.pitch > 0) a.pitch = 0;
  }
}
