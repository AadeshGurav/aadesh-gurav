/**
 * Knockable prop initialization, elastic vehicle-prop impulse, and friction decay.
 */

import { ARENA_HALF_X, ARENA_HALF_Z, INITIAL_PROPS } from "./track.ts";
import type { PropState, WorldState } from "./types.ts";

export const VEHICLE_RADIUS = 1.15;
export const GRAVITY = 24.0;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialProps(): PropState[] {
  return INITIAL_PROPS.map((seed) => ({
    id: seed.id,
    kind: seed.kind,
    x: seed.x,
    y: 0,
    z: seed.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    tiltX: 0,
    tiltZ: 0,
    spin: 0,
    radius: seed.radius,
    mass: seed.mass,
  }));
}

export function stepProps(state: WorldState, dt: number): number {
  const v = state.vehicle;
  let maxImpact = 0;

  for (const prop of state.props) {
    const dx = prop.x - v.x;
    const dz = prop.z - v.z;
    const minDist = VEHICLE_RADIUS + prop.radius;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && v.y < 1.35) {
      const dist = Math.max(0.001, Math.sqrt(distSq));
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      prop.x += nx * overlap;
      prop.z += nz * overlap;

      const relVx = v.vx - prop.vx;
      const relVz = v.vz - prop.vz;
      const impact = Math.max(2.2, relVx * nx + relVz * nz);

      prop.vx += nx * (impact * (1.25 / prop.mass));
      prop.vz += nz * (impact * (1.25 / prop.mass));
      prop.vy = Math.max(prop.vy, clamp(impact * 0.36, 1.4, 5.2));
      prop.spin += (nx * v.vz - nz * v.vx) * 0.65;
      v.vx *= 0.96;
      v.vz *= 0.96;

      if (impact > 3.0) state.knockCount += 1;
      maxImpact = Math.max(maxImpact, clamp(impact / 14, 0, 1));
    }

    prop.x += prop.vx * dt;
    prop.z += prop.vz * dt;
    prop.vy -= GRAVITY * 0.85 * dt;
    prop.y += prop.vy * dt;
    if (prop.y <= 0) {
      prop.y = 0;
      prop.vy = prop.vy < -2.2 ? -prop.vy * 0.28 : 0;
    }

    const damping = prop.y > 0.01 ? 0.985 : Math.exp(-4.6 * dt);
    prop.vx *= damping;
    prop.vz *= damping;
    prop.spin *= Math.exp(-3.5 * dt);
    prop.yaw += prop.spin * dt;

    const speed = Math.hypot(prop.vx, prop.vz);
    const targetTilt = clamp(speed * 0.09, 0, prop.kind === "cone" ? 1.35 : 0.45);
    prop.tiltX += (targetTilt * Math.sign(prop.vz || 1) - prop.tiltX) * Math.min(1, dt * 8);
    prop.tiltZ += (-targetTilt * Math.sign(prop.vx || 1) - prop.tiltZ) * Math.min(1, dt * 8);

    const boundX = ARENA_HALF_X - prop.radius;
    const boundZ = ARENA_HALF_Z - prop.radius;
    if (prop.x < -boundX || prop.x > boundX) {
      prop.x = clamp(prop.x, -boundX, boundX);
      prop.vx *= -0.5;
    }
    if (prop.z < -boundZ || prop.z > boundZ) {
      prop.z = clamp(prop.z, -boundZ, boundZ);
      prop.vz *= -0.5;
    }
  }

  return maxImpact;
}
