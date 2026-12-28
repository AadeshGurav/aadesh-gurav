/**
 * How the jet flies. All turning is done with quaternions, so loops and rolls never lock up.
 * This is easy steering, the default: the stick picks a bank and a climb angle and the jet holds them, levelling when let
 * go, and the wheels and flaps look after themselves. Advanced flight is in advanced.ts. Both share the rules for what
 * can be landed on.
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
  /** Where the jet is really going, in metres per second. In easy steering that is always where the nose points. */
  velocity: Vector3;
  /** 0 up to 1 fully down. */
  flaps: number;
  /** How steeply the wing meets the air, in radians. */
  angle: number;
  /** Metres per second, up. */
  climb: number;
  /** Close to too slow to fly. */
  slow: boolean;
  /** How hard the wheels have just hit, in metres per second. The game clears it once it has shown and sounded it. */
  touch: number;
}

export type Surface = "paved" | "sand" | "rough" | "water";

/** The parts of the world a jet can touch. */
export interface World {
  /** Height of the land or sea. */
  ground(x: number, z: number): number;
  surface(x: number, z: number): Surface;
  /** The top of a building there, or -Infinity. */
  roof(x: number, z: number): number;
}

/** The hardest and fastest touchdown each kind of ground allows, in metres per second. */
export const LIMITS = { paved: { sink: 7, speed: 125 }, sand: { sink: 6, speed: 115 }, rough: { sink: 4.5, speed: 95 }, water: { sink: 0, speed: 0 } };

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
const normal = new Vector3();
const basis = new Matrix4();

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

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
    velocity: new Vector3(Math.sin(heading) * speed, 0, -Math.cos(heading) * speed),
    flaps: onGround ? 0.5 : 0,
    angle: 0,
    climb: 0,
    slow: false,
    touch: 0,
  };
}

/** Which way the ground faces under the jet, averaged over its own size. */
export function slopeAt(world: World, x: number, z: number, out: Vector3): Vector3 {
  return out.set(world.ground(x - 12, z) - world.ground(x + 12, z), 24, world.ground(x, z - 12) - world.ground(x, z + 12)).normalize();
}

/** Sets the jet on its wheels on ground facing `normal`, keeping its heading and how far its nose is up. */
export function seat(s: FlightState, normal: Vector3): void {
  const nose = new Vector3(0, 0, -1).applyQuaternion(s.attitude);
  const rise = clamp(nose.dot(normal), -0.5, 0.5);
  const flat = nose.addScaledVector(normal, -nose.dot(normal)).normalize();
  const ahead = flat.clone().multiplyScalar(Math.sqrt(1 - rise * rise)).addScaledVector(normal, rise);
  basis.lookAt(new Vector3(), ahead, normal);
  s.attitude.setFromRotationMatrix(basis);
}

/**
 * Decides if touching down like this is a landing: null if it is, otherwise what went wrong ("" when nobody was trying).
 * `skilled` also checks what easy steering looks after by itself.
 */
export function judge(s: FlightState, surface: Surface, normal: Vector3, skilled: boolean): string | null {
  // Easy steering forgives rising ground; a skilled pilot has to match the slope.
  const sink = skilled ? -s.velocity.dot(normal) : -s.velocity.y;
  const nose = new Vector3(0, 0, -1).applyQuaternion(s.attitude).dot(normal);
  const wing = new Vector3(1, 0, 0).applyQuaternion(s.attitude);
  const why = (() => {
    if (surface === "water") return "That was water. Come down on firm ground.";
    if (s.gear < 0.85) return skilled ? "The wheels were up. Lower the gear before you land." : "Too fast to land. Slow down until the wheels come out.";
    if (normal.y < 0.985) return "The ground was too steep there. Look for somewhere flat.";
    if (sink >= LIMITS[surface].sink) return `You came down too hard, at ${Math.round(sink * 197)} ft a minute. Ease the nose up just before you touch.`;
    if (Math.abs(wing.dot(normal)) > 0.24) return "Keep the wings level when you touch down.";
    if (s.speed >= LIMITS[surface].speed) return surface === "paved" ? "Too fast to land. Slow down first." : "Too fast for soft ground. Slow down first.";
    if (!skilled) return null;
    if (nose < (sink > 2.5 ? -0.05 : -0.12)) return "The nose wheel hit first. Keep the nose up as you touch.";
    if (nose > 0.33) return "The tail hit the ground. Come in a little faster, with the nose lower.";
    if (Math.abs(wing.dot(s.velocity)) > 10) return "You were sliding sideways. Straighten up with the rudder.";
    return null;
  })();
  return why && (sink > 18 || s.speed > 170) ? "" : why;
}

function rotate(state: FlightState, axis: Vector3, angle: number): void {
  state.attitude.multiply(turn.setFromAxisAngle(axis, angle)).normalize();
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** Moves the jet on by dt seconds with easy steering. */
export function stepFlight(s: FlightState, input: FlightInput, dt: number, world: World): void {
  if (s.phase === "crashed") return;
  const { ground, roof } = world;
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
  // Boost shoves; brakes bite. The jet never slows down far enough to fall out of the sky.
  const least = airborne ? STALL_SPEED + 8 : 0;
  const pull = clamp((Math.max(wanted, least) - s.speed) * (0.22 + (airborne ? 0.4 : 0) * s.afterburner + 0.4 * s.brake), -16 - 44 * s.brake, 14 + (airborne ? 48 : 16) * s.afterburner);
  const bleed = airborne ? Math.max(0, s.g - 1.5) * 1.1 : 0;
  const before = s.speed;
  s.speed = Math.max(0, s.speed + (pull - (airborne ? G * forward.y * 0.8 : 0) - bleed) * dt);
  if (dt > 0) s.push = ease(s.push, (s.speed - before) / dt, 9, dt);

  if (!airborne) {
    // Rolling on the wheels: steer with the stick, lift the nose once fast enough.
    slopeAt(world, s.position.x, s.position.z, normal);
    rotate(s, Y, -(s.roll + input.yaw) * 0.45 * clamp(s.speed / 15, 0, 1) * (1 - clamp(s.speed / 120, 0, 0.85)) * dt);
    const climb = Math.asin(clamp(forward.dot(normal), -1, 1));
    const lift = clamp((s.speed - STALL_SPEED) / 15, 0, 1);
    const nose = Math.max(0, s.pitch) * 0.22 * lift;
    rotate(s, X, ease(0, nose - climb, 3, dt));
    seat(s, normal);
    if (!input.throttleUp && !input.boost && s.throttle < 0.05) s.speed = Math.max(0, s.speed - 7 * dt);
    if (climb > 0.07 && s.speed > STALL_SPEED + 6) s.phase = "air";
  } else {
    const grip = clamp((s.speed - 30) / 110, 0.12, 1) * (1 - 0.35 * clamp((s.speed - 260) / 180, 0, 1));
    const climb = Math.asin(clamp(forward.y, -1, 1));
    const bank = Math.atan2(-right.y, up.y); // positive when the right wing is low
    let wantBank = s.roll * 1.25;
    let wantClimb = s.pitch * 0.75;
    // Coming in to land, the jet rounds out by itself: the lower it is, the gentler it sinks and the flatter it stays.
    const { x, y, z } = s.position;
    const high = y - WHEEL_HEIGHT - ground(x, z);
    if (s.gear > 0.5 && high < 200 && [0, 1.5, 3].some((ahead) => world.surface(x + forward.x * s.speed * ahead, z + forward.z * s.speed * ahead) !== "water")) {
      wantClimb = Math.max(wantClimb, -(1.5 + Math.max(0, high) * 0.22) / s.speed);
      wantBank *= clamp(high / 30, 0.12, 1);
    }
    let gap = wantBank - bank;
    if (gap > Math.PI) gap -= Math.PI * 2;
    if (gap < -Math.PI) gap += Math.PI * 2;
    rotate(s, Z, -clamp(gap * 3.2, -3, 3) * grip * dt);
    const rise = clamp((wantClimb - climb) * 2.4, -0.7, 0.95) * grip;
    rotate(s, X, rise * Math.cos(bank) * dt);
    rotate(s, Y, -input.yaw * 0.25 * grip * dt);

    // A banked wing pulls the nose round. The turn is a little faster than real life, so the coast feels close.
    forward.set(0, 0, -1).applyQuaternion(s.attitude);
    const level = Math.hypot(forward.x, forward.z);
    const rate = ((G * Math.tan(clamp(bank, -1.35, 1.35))) / Math.max(90, s.speed)) * 1.7 * clamp(level * 1.5, 0, 1);
    const turning = Math.abs(bank) < 1.75 ? clamp(rate, -0.62, 0.62) : 0;
    s.attitude.premultiply(turn.setFromAxisAngle(UP, -turning * dt)).normalize();
    const load = 1 / Math.max(0.35, Math.cos(clamp(bank, -1.2, 1.2))) + Math.max(0, s.pitch) * grip * s.speed * 0.012;
    s.g = ease(s.g, load, 4, dt);
  }

  forward.set(0, 0, -1).applyQuaternion(s.attitude);
  s.velocity.copy(forward).multiplyScalar(s.speed);
  s.position.addScaledVector(s.velocity, dt);
  if (s.position.y > CEILING) s.position.y = CEILING;
  const { x, z } = s.position;
  const floor = ground(x, z);
  s.gear = ease(s.gear, s.phase === "ground" || (s.speed < 120 && s.position.y - floor < 260) ? 1 : 0, 1.8, dt);
  s.flaps = ease(s.flaps, s.gear > 0.5 ? 0.6 : 0, 1.2, dt);

  const surface = world.surface(x, z);
  if (s.phase === "ground") {
    // The wheels ride on the average of the ground under the jet, so small steps in the map don't shake it.
    const [dx, dz] = [forward.x * 12, forward.z * 12];
    s.position.y = (floor + ground(x + dx, z + dz) + ground(x - dx, z - dz)) / 3 + WHEEL_HEIGHT;
    s.g = 1;
    if (surface === "water" && s.speed > 15) {
      s.phase = "crashed";
      s.why = "You rolled into the water.";
    } else if (surface === "rough" || surface === "water") {
      s.speed = Math.max(0, s.speed - (surface === "water" ? 20 : 5) * dt);
      if (s.speed > LIMITS.rough.speed + 5) {
        s.phase = "crashed";
        s.why = "You ran off the side too fast. Line up along the runway or beach, then slow down.";
      } else if (normal.y < 0.955 && s.speed > 12) {
        s.phase = "crashed";
        s.why = "The ground was too steep to roll on.";
      }
    }
  } else if (s.position.y < floor + WHEEL_HEIGHT) {
    slopeAt(world, x, z, normal);
    const why = judge(s, surface, normal, false);
    if (why === null) {
      s.phase = "ground";
      s.touch = Math.max(0.1, -s.velocity.dot(normal));
      s.position.y = floor + WHEEL_HEIGHT;
      s.attitude.copy(facing(Math.atan2(forward.x, -forward.z)));
      seat(s, normal);
      s.throttle = 0;
    } else {
      s.position.y = floor + 0.6;
      s.phase = "crashed";
      s.why = why;
    }
  }
  if (s.phase !== "crashed" && s.position.y < roof(x, z) + 0.8) {
    s.phase = "crashed";
    s.why = "You hit a building.";
  }
  if ((s.phase as FlightPhase) === "crashed") {
    s.speed = s.throttle = s.afterburner = s.brake = s.push = 0;
    s.velocity.set(0, 0, 0);
  }
  s.climb = s.velocity.y;
  s.angle = 0;
  s.slow = s.speed < STALL_SPEED + 6;

  s.pullUp = false;
  if (s.phase === "air" && s.gear < 0.5) {
    for (const ahead of [1, 2, 3.2]) {
      probe.copy(s.position).addScaledVector(s.velocity, ahead);
      if (probe.y < Math.max(ground(probe.x, probe.z) + 14, roof(probe.x, probe.z) + 5)) s.pullUp = true;
    }
  }
}
