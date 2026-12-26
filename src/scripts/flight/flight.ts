/**
 * How the jet flies. All turning is done with quaternions, so loops and rolls never lock up.
 * Easy steering (default): the stick picks a bank and a climb angle and the jet holds them, levelling when let go.
 * Expert steering: the stick turns the jet directly.
 */

import { Matrix4, Quaternion, Vector3 } from "three";
import { STALL_SPEED, type FlightInput } from "./input.ts";

export type FlightPhase = "ground" | "air" | "crashed";

export interface FlightState {
  phase: FlightPhase;
  position: Vector3;
  attitude: Quaternion;
  /** Metres per second along the nose. */
  speed: number;
  throttle: number;
  afterburner: number;
  gear: number;
  /** How hard the jet is turning, in g. */
  g: number;
  /** Smoothed stick, for moving the control surfaces and the camera. */
  pitch: number;
  roll: number;
  /** Air brakes, 0 shut to 1 fully out. */
  brake: number;
  /** How hard the jet is speeding up (or, below 0, slowing down), in metres per second squared. */
  push: number;
  /** True when the current path meets the ground within a few seconds. */
  pullUp: boolean;
  /** After a landing that went wrong: what to do differently. */
  why: string;
}

export const WHEEL_HEIGHT = 1.95;
const TOP_SPEED = 250;
const BOOST_SPEED = 420;
const CEILING = 12_000;
const G = 9.81;
const UP = new Vector3(0, 1, 0);

const forward = new Vector3();
const right = new Vector3();
const up = new Vector3();
const turn = new Quaternion();
const probe = new Vector3();
const basis = new Matrix4();

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

export function facing(heading: number, climb = 0): Quaternion {
  const dir = new Vector3(Math.sin(heading) * Math.cos(climb), Math.sin(climb), -Math.cos(heading) * Math.cos(climb));
  basis.lookAt(new Vector3(), dir, UP);
  return new Quaternion().setFromRotationMatrix(basis);
}

export function createFlight(position: Vector3, heading: number, speed: number): FlightState {
  const onGround = speed < 1;
  return {
    phase: onGround ? "ground" : "air",
    position: position.clone(),
    attitude: facing(heading),
    speed,
    throttle: onGround ? 0 : 0.6,
    afterburner: 0,
    gear: onGround ? 1 : 0,
    g: 1,
    pitch: 0,
    roll: 0,
    brake: 0,
    push: 0,
    pullUp: false,
    why: "",
  };
}

function rotate(state: FlightState, axis: Vector3, angle: number): void {
  state.attitude.multiply(turn.setFromAxisAngle(axis, angle)).normalize();
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/**
 * Moves the jet on by dt seconds. `ground` gives the land or sea height; `firm` says if the jet can land there,
 * on the runway or a sandy beach;
 * `roof` gives the top of a building there, or -Infinity. */
export function stepFlight(
  s: FlightState,
  input: FlightInput,
  dt: number,
  assist: boolean,
  ground: (x: number, z: number) => number,
  firm: (x: number, z: number) => boolean,
  roof: (x: number, z: number) => number = () => -Infinity,
): void {
  if (s.phase === "crashed") return;
  s.pitch = ease(s.pitch, clamp(input.pitch, -1, 1), 7, dt);
  s.roll = ease(s.roll, clamp(input.roll, -1, 1), 8, dt);
  if (input.throttleUp || input.boost) s.throttle = Math.min(1, s.throttle + dt * 0.6);
  if (input.throttleDown) s.throttle = Math.max(0, s.throttle - dt * 0.6);
  s.afterburner = ease(s.afterburner, input.boost ? 1 : 0, input.boost ? 7 : 3.5, dt);
  s.brake = ease(s.brake, input.throttleDown && s.phase === "air" ? 1 : 0, 6, dt);

  forward.set(0, 0, -1).applyQuaternion(s.attitude);
  right.set(1, 0, 0).applyQuaternion(s.attitude);
  up.set(0, 1, 0).applyQuaternion(s.attitude);

  // Engine against drag: each throttle setting settles at its own speed. Climbing costs speed, diving gains it.
  const thin = 1 - 0.35 * clamp(s.position.y / CEILING, 0, 1);
  const wanted = (s.throttle * TOP_SPEED + s.afterburner * (BOOST_SPEED - TOP_SPEED)) * (0.75 + 0.25 * thin);
  const airborne = s.phase === "air";
  // Boost shoves; brakes bite. Easy steering never lets the jet slow down far enough to fall out of the sky.
  const least = assist && airborne ? STALL_SPEED + 8 : 0;
  const pull = clamp((Math.max(wanted, least) - s.speed) * (0.22 + (airborne ? 0.4 : 0) * s.afterburner + 0.4 * s.brake), -16 - 44 * s.brake, 14 + (airborne ? 48 : 16) * s.afterburner);
  const bleed = airborne ? Math.max(0, s.g - 1.5) * 1.1 : 0;
  const before = s.speed;
  s.speed = Math.max(0, s.speed + (pull - (airborne ? G * forward.y * 0.8 : 0) - bleed) * dt);
  if (dt > 0) s.push = ease(s.push, (s.speed - before) / dt, 9, dt);

  if (!airborne) {
    // Rolling on the wheels: steer with the stick, lift the nose once fast enough.
    rotate(s, Y, -(s.roll + input.yaw) * 0.45 * clamp(s.speed / 15, 0, 1) * (1 - clamp(s.speed / 120, 0, 0.85)) * dt);
    const climb = Math.asin(clamp(forward.y, -1, 1));
    const lift = clamp((s.speed - STALL_SPEED) / 15, 0, 1);
    const nose = Math.max(0, s.pitch) * 0.22 * lift;
    rotate(s, X, ease(0, nose - climb, 3, dt));
    if (!input.throttleUp && !input.boost && s.throttle < 0.05) s.speed = Math.max(0, s.speed - 7 * dt);
    if (climb > 0.07 && s.speed > STALL_SPEED + 6) s.phase = "air";
  } else {
    const grip = clamp((s.speed - 30) / 110, 0.12, 1) * (1 - 0.35 * clamp((s.speed - 260) / 180, 0, 1));
    const climb = Math.asin(clamp(forward.y, -1, 1));
    const bank = Math.atan2(-right.y, up.y); // positive when the right wing is low
    if (assist) {
      let wantBank = s.roll * 1.25;
      let wantClimb = s.pitch * 0.75;
      // Coming in to land, the jet rounds out by itself: the lower it is, the gentler it sinks and the flatter it stays.
      const { x, y, z } = s.position;
      const high = y - WHEEL_HEIGHT - ground(x, z);
      if (s.gear > 0.5 && high < 200 && [0, 1.5, 3].some((ahead) => firm(x + forward.x * s.speed * ahead, z + forward.z * s.speed * ahead))) {
        wantClimb = Math.max(wantClimb, -(1.5 + Math.max(0, high) * 0.22) / s.speed);
        wantBank *= clamp(high / 30, 0.12, 1);
      }
      let gap = wantBank - bank;
      if (gap > Math.PI) gap -= Math.PI * 2;
      if (gap < -Math.PI) gap += Math.PI * 2;
      rotate(s, Z, -clamp(gap * 3.2, -3, 3) * grip * dt);
      const rise = clamp((wantClimb - climb) * 2.4, -0.7, 0.95) * grip;
      rotate(s, X, rise * Math.cos(bank) * dt);
    } else {
      rotate(s, Z, -s.roll * 3.6 * grip * dt);
      rotate(s, X, (s.pitch > 0 ? 1.05 : 0.6) * s.pitch * grip * dt);
    }
    rotate(s, Y, -input.yaw * 0.25 * grip * dt);

    // A banked wing pulls the nose round. The turn is a little faster than real life, so the coast feels close.
    forward.set(0, 0, -1).applyQuaternion(s.attitude);
    const level = Math.hypot(forward.x, forward.z);
    const rate = ((G * Math.tan(clamp(bank, -1.35, 1.35))) / Math.max(90, s.speed)) * 1.7 * clamp(level * 1.5, 0, 1);
    const turning = Math.abs(bank) < 1.75 ? clamp(rate, -0.62, 0.62) : 0;
    s.attitude.premultiply(turn.setFromAxisAngle(UP, -turning * dt)).normalize();

    // Too slow to fly: the nose drops until speed comes back.
    const stall = clamp((STALL_SPEED - s.speed) / 25, 0, 1);
    if (stall > 0) {
      forward.set(0, 0, -1).applyQuaternion(s.attitude);
      right.crossVectors(forward, UP);
      if (right.lengthSq() > 1e-4) s.attitude.premultiply(turn.setFromAxisAngle(right.normalize(), -stall * 0.7 * dt)).normalize();
    }
    const load = 1 / Math.max(0.35, Math.cos(clamp(bank, -1.2, 1.2))) + Math.max(0, s.pitch) * grip * s.speed * 0.012;
    s.g = ease(s.g, load, 4, dt);
  }

  forward.set(0, 0, -1).applyQuaternion(s.attitude);
  s.position.addScaledVector(forward, s.speed * dt);
  if (s.position.y > CEILING) s.position.y = CEILING;
  s.gear = ease(s.gear, s.phase === "ground" || (s.speed < 120 && s.position.y - ground(s.position.x, s.position.z) < 260) ? 1 : 0, 1.8, dt);

  const floor = ground(s.position.x, s.position.z);
  const onStrip = firm(s.position.x, s.position.z);
  if (s.phase === "ground") {
    // The wheels ride on the average of the ground under the jet, so small steps in the map don't shake it.
    const [dx, dz] = [forward.x * 12, forward.z * 12];
    s.position.y = (floor + ground(s.position.x + dx, s.position.z + dz) + ground(s.position.x - dx, s.position.z - dz)) / 3 + WHEEL_HEIGHT;
    s.g = 1;
    if (!onStrip && s.speed > 40) {
      s.phase = "crashed";
      s.why = "You ran off the side too fast. Line up along the runway or beach, then slow down.";
    } else if (!onStrip) s.speed = Math.max(0, s.speed - 12 * dt);
  } else if (s.position.y < floor + WHEEL_HEIGHT) {
    const sink = -forward.y * s.speed;
    const tilt = Math.abs(Math.atan2(right.set(1, 0, 0).applyQuaternion(s.attitude).y, 1));
    if (onStrip && s.gear > 0.7 && sink < 7 && tilt < 0.25 && s.speed < 125) {
      s.phase = "ground";
      s.position.y = floor + WHEEL_HEIGHT;
      s.attitude.copy(facing(Math.atan2(forward.x, -forward.z)));
      s.throttle = 0;
    } else {
      // Only for a landing that nearly worked; anyone who dived into the ground knows why.
      if (sink < 16 && s.speed < 170) {
        s.why = !onStrip
          ? "Too rough to land there. Use the runway, or fly along a sandy beach."
          : s.gear <= 0.7 || s.speed >= 125
            ? "Too fast to land. Slow down until the wheels come out."
            : sink >= 7
              ? "You came down too hard. Ease the nose up just before you touch."
              : "Keep the wings level when you touch down.";
      }
      s.position.y = floor + 0.6;
      s.phase = "crashed";
    }
  }
  if (s.phase !== "crashed" && s.position.y < roof(s.position.x, s.position.z) + 0.8) s.phase = "crashed";
  if ((s.phase as FlightPhase) === "crashed") s.speed = s.throttle = s.afterburner = s.brake = s.push = 0;

  s.pullUp = false;
  if (s.phase === "air" && s.gear < 0.5) {
    for (const ahead of [1, 2, 3.2]) {
      probe.copy(s.position).addScaledVector(forward, s.speed * ahead);
      if (probe.y < Math.max(ground(probe.x, probe.z) + 14, roof(probe.x, probe.z) + 5)) s.pullUp = true;
    }
  }
}
