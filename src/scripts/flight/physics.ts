/**
 * The physics of what the jet does to the world: the air it throws about, trees that bend in it like springs, and
 * solid pieces that tumble and come to rest. No drawing here, so it can be tested on its own.
 */

import { Quaternion, Vector3 } from "three";
import type { FlightState } from "./flight.ts";

const MASS = 9000; // kg, a light fighter with fuel
const WING_CIRCLE = 52.8; // m², the disc of air an 8.2 m wing works on
const AIR = 1.2; // kg/m³
const G = 9.81;
export const SOUND = 340;

export interface Wash {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  /** Metres of air stirred ahead of and behind the jet, and to the sides. */
  lead: number;
  trail: number;
  wide: number;
  /** Speed of the air pushed down by the wing, which spreads out sideways when it meets the ground, in m/s. */
  push: number;
  speed: number;
}

export const stillAir = (): Wash => ({ x: 0, y: 0, z: 0, nx: 0, nz: -1, lead: 0, trail: 0, wide: 1, push: 0, speed: 0 });

/** To stay up, a wing throws air down: the slower the jet and the harder it turns, the faster that air. */
export function washFrom(s: Pick<FlightState, "phase" | "position" | "speed" | "g" | "afterburner" | "throttle">, nx: number, nz: number, out: Wash): Wash {
  const flying = s.phase === "air" && s.speed > 40;
  const boom = flying && s.speed > SOUND;
  out.x = s.position.x;
  out.y = s.position.y;
  out.z = s.position.z;
  out.nx = nx;
  out.nz = nz;
  out.speed = s.phase === "crashed" ? 0 : s.speed;
  // ponytail: starts a fifth of a second early, or a tree would only move once it is behind the camera.
  out.lead = s.speed * 0.2;
  out.trail = 14 + s.speed * 0.12;
  out.wide = boom ? 75 : 17 + 9 * s.afterburner;
  out.push = flying ? (MASS * G * Math.max(0.4, s.g)) / (AIR * WING_CIRCLE * s.speed) + 16 * s.afterburner + 4 * s.throttle + (boom ? 26 : 0) : 0;
  return out;
}

/** Wind made by the jet at a point, in m/s: written to `out` as x and z. Returns its strength. */
export function gustAt(w: Wash, x: number, y: number, z: number, out: { x: number; z: number }): number {
  out.x = out.z = 0;
  if (w.push <= 0) return 0;
  const dx = x - w.x;
  const dz = z - w.z;
  const along = Math.min(w.lead, Math.max(-w.trail, dx * w.nx + dz * w.nz));
  const ox = dx - w.nx * along;
  const oz = dz - w.nz * along;
  const flat = Math.hypot(ox, oz);
  const far = Math.hypot(flat, y - w.y);
  if (far > w.wide * 2.6) return 0;
  // Downwash fades over its width; air shoved aside by the body itself only matters very close.
  const blow = w.push * Math.exp(-((far / w.wide) ** 2)) + w.speed * Math.min(1, 2.1 / Math.max(far, 1)) ** 2;
  // Outwards, and dragged along with the jet.
  const side = flat > 0.1 ? 0.8 / flat : 0;
  const gx = ox * side + w.nx * 0.6;
  const gz = oz * side + w.nz * 0.6;
  const level = Math.hypot(gx, gz) || 1;
  out.x = (gx / level) * blow;
  out.z = (gz / level) * blow;
  return blow;
}

/** One swinging thing: lean x, lean z, and how fast each changes, starting at `at` in `state`. */
export function swing(state: Float32Array, at: number, windX: number, windZ: number, hertz: number, give: number, damping: number, most: number, dt: number): void {
  const w = Math.PI * 2 * hertz;
  const wind = Math.hypot(windX, windZ);
  // Wind pushes with the square of its speed. `give` is how far a 30 m/s gale would hold it over, in radians.
  const hold = (give * wind) / 900;
  const steps = Math.max(1, Math.ceil(dt * 90));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < 2; k++) {
      const target = Math.max(-most, Math.min(most, (k ? windZ : windX) * hold));
      state[at + 2 + k] += (w * w * (target - state[at + k]) - 2 * damping * w * state[at + 2 + k]) * h;
      state[at + k] = Math.max(-most, Math.min(most, state[at + k] + state[at + 2 + k] * h));
    }
  }
}

/** A solid block: `half` is half its size each way. */
export interface Body {
  half: Vector3;
  mass: number;
  position: Vector3;
  velocity: Vector3;
  turn: Quaternion;
  spin: Vector3;
}

const corner = new Vector3();
const arm = new Vector3();
const point = new Vector3();
const impulse = new Vector3();
const twist = new Vector3();
const slide = new Vector3();
const UP = new Vector3(0, 1, 0);
const back = new Quaternion();
const step = new Quaternion();

/** The change of spin that a push at `arm` gives, from how the block's weight is spread. Left in `twist`. */
function twistFrom(b: Body, push: Vector3): Vector3 {
  const { x, y, z } = b.half;
  back.copy(b.turn).invert();
  twist.crossVectors(arm, push).applyQuaternion(back);
  twist.set(twist.x / (y * y + z * z), twist.y / (x * x + z * z), twist.z / (x * x + y * y)).multiplyScalar(3 / b.mass);
  return twist.applyQuaternion(b.turn);
}

/** How much a corner's speed along `way` changes per unit of push there: 1 over the weight it seems to have. */
const ease = (b: Body, way: Vector3) => 1 / b.mass + twistFrom(b, way).cross(arm).dot(way);

/** Moves a block on: gravity, drag, and its corners striking the ground, or the sea if `wet`. */
export function tumble(b: Body, dt: number, floor: (x: number, z: number, y: number) => number, wet: (x: number, z: number) => boolean): void {
  const steps = Math.max(1, Math.ceil(dt * 120));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    b.velocity.y -= G * h;
    b.velocity.multiplyScalar(Math.exp(-0.06 * h));
    b.spin.multiplyScalar(Math.exp(-0.25 * h));
    if (wet(b.position.x, b.position.z)) {
      if (b.position.y < 0.3) {
        b.velocity.multiplyScalar(Math.exp(-3.5 * h));
        b.spin.multiplyScalar(Math.exp(-3 * h));
      }
    } else {
      let deepest = 0;
      for (let c = 0; c < 8; c++) {
        corner.set(c & 1 ? b.half.x : -b.half.x, c & 2 ? b.half.y : -b.half.y, c & 4 ? b.half.z : -b.half.z);
        arm.copy(corner).applyQuaternion(b.turn);
        point.copy(b.position).add(arm);
        const depth = floor(point.x, point.z, point.y) - point.y;
        if (depth <= 0) continue;
        deepest = Math.max(deepest, depth);
        // How fast this corner is moving.
        impulse.crossVectors(b.spin, arm).add(b.velocity);
        if (impulse.y >= 0) continue;
        const bounce = impulse.y < -2.5 ? 0.25 : 0;
        const up = (-(1 + bounce) * impulse.y) / ease(b, UP);
        slide.set(impulse.x, 0, impulse.z);
        const slip = slide.length();
        impulse.set(0, up, 0);
        if (slip > 1e-4) impulse.addScaledVector(slide.divideScalar(slip), -Math.min(0.55 * up, slip / ease(b, slide)));
        b.velocity.addScaledVector(impulse, 1 / b.mass);
        b.spin.add(twistFrom(b, impulse));
      }
      if (deepest > 0) {
        b.position.y += deepest * 0.5;
        b.spin.multiplyScalar(Math.exp(-3 * h));
      }
    }
    b.position.addScaledVector(b.velocity, h);
    const rate = b.spin.length();
    if (rate > 40) b.spin.multiplyScalar(40 / rate);
    if (rate > 1e-4) b.turn.premultiply(step.setFromAxisAngle(twist.copy(b.spin).normalize(), Math.min(rate, 40) * h)).normalize();
  }
}
