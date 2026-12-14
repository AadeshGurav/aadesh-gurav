/**
 * Track surface queries, station proximity checks, and arena/monument bounds.
 */

import { ARENA_HALF_X, ARENA_HALF_Z, TRACK_RAMPS, TRACK_STATIONS, type TrackRamp } from "./track.ts";
import { VEHICLE_RADIUS } from "./props.ts";
import type { VehicleState } from "./types.ts";

const BOUND_RESTITUTION = 0.35;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function sampleRampSurface(
  x: number,
  z: number,
): { height: number; slopeX: number; slopeZ: number; ramp: TrackRamp | null } {
  for (const ramp of TRACK_RAMPS) {
    const alongX = ramp.direction === "+x" || ramp.direction === "-x";
    const halfX = (alongX ? ramp.length : ramp.width) * 0.5;
    const halfZ = (alongX ? ramp.width : ramp.length) * 0.5;
    const dx = x - ramp.x;
    const dz = z - ramp.z;
    if (Math.abs(dx) > halfX || Math.abs(dz) > halfZ) continue;

    let t = 0;
    let slopeX = 0;
    let slopeZ = 0;
    if (ramp.direction === "+x") {
      t = (dx + halfX) / ramp.length;
      slopeX = ramp.height / ramp.length;
    } else if (ramp.direction === "-x") {
      t = (halfX - dx) / ramp.length;
      slopeX = -ramp.height / ramp.length;
    } else if (ramp.direction === "+z") {
      t = (dz + halfZ) / ramp.length;
      slopeZ = ramp.height / ramp.length;
    } else {
      t = (halfZ - dz) / ramp.length;
      slopeZ = -ramp.height / ramp.length;
    }

    return { height: clamp(t, 0, 1) * ramp.height, slopeX, slopeZ, ramp };
  }
  return { height: 0, slopeX: 0, slopeZ: 0, ramp: null };
}

export function findStationAt(x: number, z: number): string | null {
  let closestId: string | null = null;
  let closestDistSq = Infinity;
  for (const station of TRACK_STATIONS) {
    const dx = x - station.x;
    const dz = z - station.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= station.padRadius * station.padRadius && distSq < closestDistSq) {
      closestDistSq = distSq;
      closestId = station.id;
    }
  }
  return closestId;
}

export function clampArenaAndBumpers(v: VehicleState): void {
  const limitX = ARENA_HALF_X - VEHICLE_RADIUS;
  const limitZ = ARENA_HALF_Z - VEHICLE_RADIUS;
  if (v.x < -limitX) {
    v.x = -limitX;
    v.vx = Math.abs(v.vx) * BOUND_RESTITUTION;
  } else if (v.x > limitX) {
    v.x = limitX;
    v.vx = -Math.abs(v.vx) * BOUND_RESTITUTION;
  }
  if (v.z < -limitZ) {
    v.z = -limitZ;
    v.vz = Math.abs(v.vz) * BOUND_RESTITUTION;
  } else if (v.z > limitZ) {
    v.z = limitZ;
    v.vz = -Math.abs(v.vz) * BOUND_RESTITUTION;
  }

  for (const station of TRACK_STATIONS) {
    const dx = v.x - station.x;
    const dz = v.z - station.z;
    const minDist = station.monumentRadius + VEHICLE_RADIUS;
    const distSq = dx * dx + dz * dz;
    if (distSq > 1e-6 && distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      v.x = station.x + nx * minDist;
      v.z = station.z + nz * minDist;
      const vn = v.vx * nx + v.vz * nz;
      if (vn < 0) {
        v.vx -= 1.45 * vn * nx;
        v.vz -= 1.45 * vn * nz;
      }
    }
  }
}
