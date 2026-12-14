/**
 * Konkan coastal terrain fallback sampling, soft 1300x1300 world boundary constraints,
 * and deterministic sky-ring, buoyant target, and coastal patrol step helpers.
 */

import {
  LANDMARKS,
  MAX_ALTITUDE,
  MIN_ALTITUDE,
  WORLD_HALF,
} from "./track.ts";
import type {
  AircraftState,
  PatrolBoatState,
  TerrainSampler,
  WorldState,
} from "./types.ts";

const SOFT_BOUND_MARGIN = 60;
const BUOY_GRAVITY = 14.0;
export const RING_COOLDOWN = 10.0;
export const BUOY_RESPAWN_TIME = 12.0;
export const COMBO_WINDOW = 8.0;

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
 * Deterministic fallback Konkan coastal heightfield sampler used when no external
 * procedural TerrainMaker heightfield sampler is attached (e.g. unit tests).
 */
export function sampleFallbackTerrainHeight(x: number, z: number): number {
  let maxHeight = 0;
  for (const landform of LANDMARKS) {
    const dx = x - landform.x;
    const dz = z - landform.z;
    const distSq = dx * dx + dz * dz;
    if (distSq >= landform.radius * landform.radius) continue;

    const t = 1 - Math.sqrt(distSq) / landform.radius;
    const slope = t <= 0.4 ? t / 0.4 : 1;
    maxHeight = Math.max(maxHeight, landform.height * slope);
  }
  return maxHeight;
}

/**
 * Applies smooth soft-turnback near horizontal world edges and terrain/ceiling
 * altitude cushions, returning the terrain elevation sampled beneath the aircraft.
 */
export function applyWorldBounds(
  a: AircraftState,
  dt: number,
  sampleTerrainHeight: TerrainSampler = sampleFallbackTerrainHeight,
): number {
  const softLimit = WORLD_HALF - SOFT_BOUND_MARGIN;
  let pushX = 0;
  let pushZ = 0;
  if (a.x > softLimit) pushX = -(a.x - softLimit) / SOFT_BOUND_MARGIN;
  else if (a.x < -softLimit) pushX = (-softLimit - a.x) / SOFT_BOUND_MARGIN;

  if (a.z > softLimit) pushZ = -(a.z - softLimit) / SOFT_BOUND_MARGIN;
  else if (a.z < -softLimit) pushZ = (-softLimit - a.z) / SOFT_BOUND_MARGIN;

  const pushMag = Math.hypot(pushX, pushZ);
  if (pushMag > 0.001) {
    const edgeFactor = clamp(pushMag, 0, 1);
    const targetYaw = Math.atan2(-pushX, -pushZ);
    const deltaYaw = wrapAngle(targetYaw - a.yaw);
    a.yaw = wrapAngle(a.yaw + deltaYaw * Math.min(1, dt * 2.8 * edgeFactor));
    a.roll = clamp(a.roll + clamp(deltaYaw, -1, 1) * edgeFactor * dt * 1.6, -1.18, 1.18);
  }

  a.x = clamp(a.x, -WORLD_HALF, WORLD_HALF);
  a.z = clamp(a.z, -WORLD_HALF, WORLD_HALF);

  const terrainFloor = sampleTerrainHeight(a.x, a.z);
  const minAllowedY = Math.max(MIN_ALTITUDE, terrainFloor > 0 ? terrainFloor + MIN_ALTITUDE : MIN_ALTITUDE);

  if (a.y < minAllowedY + 2.5 && a.pitch < 0) a.pitch *= Math.exp(-8 * dt);
  if (a.y <= minAllowedY) {
    a.y = minAllowedY;
    if (a.pitch < 0) a.pitch = 0;
    if (a.vy < 0) a.vy = 0;
  }

  if (a.y > MAX_ALTITUDE - 6 && a.pitch > 0) a.pitch *= Math.exp(-8 * dt);
  if (a.y >= MAX_ALTITUDE) {
    a.y = MAX_ALTITUDE;
    if (a.pitch > 0) a.pitch = 0;
    if (a.vy > 0) a.vy = 0;
  }

  return terrainFloor;
}

export function stepSkyRings(state: WorldState, dt: number): string | null {
  const a = state.aircraft;
  let clearedId: string | null = null;

  for (const ring of state.rings) {
    if (ring.cooldown > 0) {
      ring.cooldown = Math.max(0, ring.cooldown - dt);
      if (ring.cooldown === 0) ring.cleared = false;
      continue;
    }

    const dx = a.x - ring.x;
    const dy = a.y - ring.y;
    const dz = a.z - ring.z;
    if (dx * dx + dy * dy + dz * dz <= ring.radius * ring.radius) {
      ring.cleared = true;
      ring.cooldown = RING_COOLDOWN;
      a.boostEnergy = Math.min(1, a.boostEnergy + 0.35);
      a.combo += 1;
      a.comboTimer = COMBO_WINDOW;
      state.ringsCleared += 1;
      clearedId = ring.id;
    }
  }

  return clearedId;
}

export function stepBuoys(
  state: WorldState,
  dt: number,
  sampleTerrainHeight: TerrainSampler = sampleFallbackTerrainHeight,
): string | null {
  const a = state.aircraft;
  let clippedId: string | null = null;

  for (const buoy of state.buoys) {
    if (buoy.popped) {
      buoy.respawnTimer = Math.max(0, buoy.respawnTimer - dt);
      buoy.vy -= BUOY_GRAVITY * dt;
      buoy.x += buoy.vx * dt;
      buoy.y += buoy.vy * dt;
      buoy.z += buoy.vz * dt;
      buoy.vx *= Math.exp(-0.9 * dt);
      buoy.vz *= Math.exp(-0.9 * dt);

      const floorY = sampleTerrainHeight(buoy.x, buoy.z) + buoy.radius * 0.5;
      if (buoy.y < floorY) {
        buoy.y = floorY;
        buoy.vy = Math.abs(buoy.vy) * 0.55;
      }

      if (buoy.respawnTimer === 0) {
        buoy.popped = false;
        buoy.x = buoy.homeX;
        buoy.y = buoy.homeY;
        buoy.z = buoy.homeZ;
        buoy.vx = 0;
        buoy.vy = 0;
        buoy.vz = 0;
      }
      continue;
    }

    const dx = buoy.x - a.x;
    const dy = buoy.y - a.y;
    const dz = buoy.z - a.z;
    const hitRadius = buoy.radius + 2.6;
    if (dx * dx + dy * dy + dz * dz <= hitRadius * hitRadius) {
      const dist = Math.max(0.25, Math.hypot(dx, dy, dz));
      const impulse = Math.max(18, a.speed * 0.72);
      buoy.vx = (dx / dist) * impulse + a.vx * 0.45;
      buoy.vy = Math.max(8, (dy / dist) * impulse + 10);
      buoy.vz = (dz / dist) * impulse + a.vz * 0.45;
      buoy.popped = true;
      buoy.respawnTimer = BUOY_RESPAWN_TIME;
      state.buoysClipped += 1;
      a.combo += 1;
      a.comboTimer = COMBO_WINDOW;
      a.boostEnergy = Math.min(1, a.boostEnergy + 0.18);
      clippedId = buoy.id;
    }
  }

  return clippedId;
}

export function stepPatrolBoatsFallback(boats: PatrolBoatState[], dt: number): void {
  for (const boat of boats) {
    if (boat.path.length === 0) continue;
    const target = boat.path[boat.waypointIndex % boat.path.length];
    const dx = target.x - boat.x;
    const dz = target.z - boat.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 10) {
      boat.waypointIndex = (boat.waypointIndex + 1) % boat.path.length;
      continue;
    }

    const targetYaw = Math.atan2(-dx, -dz);
    const delta = wrapAngle(targetYaw - boat.yaw);
    boat.yaw = wrapAngle(boat.yaw + delta * Math.min(1, dt * 2.4));

    const stepDist = Math.min(dist, boat.speed * dt);
    boat.x += -Math.sin(boat.yaw) * stepDist;
    boat.z += -Math.cos(boat.yaw) * stepDist;
  }
}
