/**
 * Advanced flight: lift, drag, thrust and weight instead of "the jet goes where its nose points". The stick asks for g,
 * as in a real fly-by-wire jet, so hands off holds the path. Too slow and the wing runs out of lift, whatever the stick
 * says; flaps let it fly slower. Figures are close to a light delta-wing fighter such as the Tejas.
 */

import { Quaternion, Vector3 } from "three";
import { LIMITS, WHEEL_HEIGHT, clamp, ease, judge, seat, slopeAt, type FlightState, type World } from "./flight.ts";
import type { FlightInput } from "./input.ts";

const G = 9.81;
const MASS = 9500;
const WEIGHT = MASS * G;
const WING = 38.4;
/** Lift gained per radian of wing angle, and by flaps fully down. */
const LIFT = 2.9;
const FLAP_LIFT = 0.38;
/** The flight computer won't let the wing meet the air more steeply than this: beyond it the wing stalls. */
const MOST = 0.38;
const DRY = 62_000;
const WET = 125_000;
const SOUND = 340;
const GEAR_LIMIT = 150;
const FLAP_LIMIT = 170;
/** Rolling and braking grip of each kind of ground. */
const ROLL = { paved: 0.02, sand: 0.06, rough: 0.09, water: 0.9 };
const GRAB = { paved: 0.5, sand: 0.38, rough: 0.34, water: 0 };

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const forward = new Vector3();
const right = new Vector3();
const up = new Vector3();
const path = new Vector3();
const lift = new Vector3();
const push = new Vector3();
const body = new Vector3();
const normal = new Vector3();
const probe = new Vector3();
const turn = new Quaternion();

const rotate = (s: FlightState, axis: Vector3, angle: number) => s.attitude.multiply(turn.setFromAxisAngle(axis, angle)).normalize();
const axes = (s: FlightState) => {
  forward.set(0, 0, -1).applyQuaternion(s.attitude);
  right.set(1, 0, 0).applyQuaternion(s.attitude);
  up.set(0, 1, 0).applyQuaternion(s.attitude);
};
const crash = (s: FlightState, why = "") => {
  s.phase = "crashed";
  s.why = why;
};

/** Newtons of lift per unit of lift coefficient, at this speed and height. */
const pressure = (speed: number, height: number) => 0.5 * 1.225 * Math.exp(-height / 9000) * speed * speed * WING;

/** The slowest the wing can hold the jet up in level flight, in metres per second. */
export const slowest = (flaps: number, height = 0) => Math.sqrt(WEIGHT / pressure(1, height) / (LIFT * MOST + FLAP_LIFT * flaps));

/** Moves the jet on by dt seconds, dt being 0.02 at most. */
export function stepAdvanced(s: FlightState, input: FlightInput, dt: number, world: World): void {
  if (s.phase === "crashed") return;
  s.pitch = ease(s.pitch, clamp(input.pitch, -1, 1), 7, dt);
  s.roll = ease(s.roll, clamp(input.roll, -1, 1), 8, dt);
  // Engines take a moment to wind up. Past 100% the burner lights.
  s.throttle = ease(s.throttle, clamp(input.lever, 0, 1), 1.6, dt);
  s.afterburner = ease(s.afterburner, clamp((input.lever - 1) / 0.2, 0, 1), 4, dt);
  s.brake = ease(s.brake, input.brake ? 1 : 0, 6, dt);
  s.flaps = ease(s.flaps, s.speed < FLAP_LIMIT ? input.flaps : 0, 1.1, dt);
  const lowered = s.phase === "ground" || (input.gearDown && s.speed < (s.gear > 0.5 ? GEAR_LIMIT + 20 : GEAR_LIMIT));
  s.gear = ease(s.gear, lowered ? 1 : 0, 1.4, dt);
  const before = s.speed;
  const thrust = 1500 + s.throttle * (DRY - 1500) + s.afterburner * (WET - DRY);

  if (s.phase === "ground") rollOn(s, input, dt, world, thrust);
  else fly(s, input, dt, world, thrust);

  const x = s.position.x;
  const z = s.position.z;
  if ((s.phase as FlightState["phase"]) !== "crashed" && s.position.y < world.roof(x, z) + 0.8) crash(s, "You hit a building.");
  if ((s.phase as FlightState["phase"]) === "crashed") {
    s.speed = s.throttle = s.afterburner = s.brake = s.push = 0;
    s.velocity.set(0, 0, 0);
  } else if (dt > 0) s.push = ease(s.push, (s.speed - before) / dt, 9, dt);
  s.climb = s.velocity.y;
  s.slow = s.speed < slowest(s.flaps, s.position.y) * 1.08;

  s.pullUp = false;
  if (s.phase === "air" && s.gear < 0.5) {
    for (const ahead of [1, 2, 3.2]) {
      probe.copy(s.position).addScaledVector(s.velocity, ahead);
      if (probe.y < Math.max(world.ground(probe.x, probe.z) + 14, world.roof(probe.x, probe.z) + 5)) s.pullUp = true;
    }
  }
}

function fly(s: FlightState, input: FlightInput, dt: number, world: World, thrust: number): void {
  axes(s);
  const speed = Math.max(1, s.velocity.length());
  path.copy(s.velocity).divideScalar(speed);
  body.copy(path).applyQuaternion(turn.copy(s.attitude).conjugate());
  const angle = Math.atan2(-body.y, -body.z); // how steeply the wing meets the air
  const slip = Math.asin(clamp(body.x, -1, 1)); // air from the right is positive
  const q = pressure(speed, s.position.y);
  const high = s.position.y - WHEEL_HEIGHT - world.ground(s.position.x, s.position.z);
  const cushion = clamp(1 - high / 9, 0, 1); // close to the ground the wing works a little better

  // The stick asks for g. Hands off asks for just enough to keep the path straight, also in a turn of up to 60 degrees.
  const level = Math.sqrt(Math.max(0, 1 - path.y * path.y));
  const hold = up.y > 0.05 ? level / Math.max(0.5, up.y / Math.max(0.2, Math.hypot(up.y, right.y))) : up.y;
  // With the wheels down the stick turns gentler, for small corrections close to the ground.
  const wanted = hold + (s.pitch > 0 ? s.pitch * 6.5 : s.pitch * 2.6) * (1 - 0.72 * s.gear);
  const goal = clamp(((wanted * WEIGHT) / q - FLAP_LIFT * s.flaps) / LIFT, -0.2, MOST);
  const grip = clamp(speed / 70, 0.1, 1);
  rotate(s, X, clamp((goal - angle) * 5, -1.1, 1.3) * grip * dt);
  rotate(s, Z, -s.roll * clamp(speed / 45, 0.3, 3.6) * (1 - 0.35 * s.gear) * dt);
  rotate(s, Y, -(slip + input.yaw * 0.12) * 2.6 * grip * dt);

  const stalled = clamp((Math.abs(angle) - MOST - 0.06) / 0.3, 0, 1);
  const smooth = clamp(angle, -MOST - 0.06, MOST + 0.06) * LIFT + FLAP_LIFT * s.flaps;
  const strength = (smooth * (1 - stalled) + 0.9 * Math.sin(2 * angle) * stalled) * (1 + 0.08 * cushion);
  const mach = speed / SOUND;
  const barrier = 0.016 * clamp((mach - 0.9) / 0.12, 0, 1);
  const drag = 0.021 + 0.2 * strength * strength * (1 - 0.4 * cushion) + 0.028 * s.gear + 0.05 * s.flaps + 0.075 * s.brake + barrier + 1.2 * stalled * Math.sin(angle) ** 2;
  lift.crossVectors(right, path).normalize();
  push.copy(forward).multiplyScalar(thrust * Math.exp(-s.position.y / 14_000));
  push.addScaledVector(lift, q * strength).addScaledVector(path, -q * drag).addScaledVector(right, -q * slip);
  s.velocity.addScaledVector(push, dt / MASS);
  s.velocity.y -= G * dt;
  s.speed = s.velocity.length();
  s.angle = angle;
  s.g = ease(s.g, (q * strength) / WEIGHT, 8, dt);

  s.position.addScaledVector(s.velocity, dt);
  if (s.position.y > 12_000) {
    s.position.y = 12_000;
    s.velocity.y = Math.min(0, s.velocity.y);
  }
  const { x, z } = s.position;
  const floor = world.ground(x, z) + WHEEL_HEIGHT;
  if (s.position.y >= floor) return;
  slopeAt(world, x, z, normal);
  const sink = -s.velocity.dot(normal);
  s.position.y = floor;
  if (sink <= 0) return; // the ground is falling away faster than the jet
  const surface = world.surface(x, z);
  const why = judge(s, surface, normal, true);
  if (why !== null) {
    s.position.y = floor - 1.3;
    return crash(s, why);
  }
  s.touch = Math.max(s.touch, sink);
  if (sink > 2.4) {
    // A firm arrival bounces the jet back up on its legs.
    s.velocity.addScaledVector(normal, sink * 1.3);
    return;
  }
  s.velocity.addScaledVector(normal, sink);
  s.phase = "ground";
}

function rollOn(s: FlightState, input: FlightInput, dt: number, world: World, thrust: number): void {
  // Over an edge there is nothing left to roll on: the ground ahead drops faster than the jet would fall.
  if (s.speed > 15) {
    const ahead = Math.max(0.2, 14 / s.speed);
    probe.copy(s.position).addScaledVector(s.velocity, ahead);
    if (probe.y - WHEEL_HEIGHT - world.ground(probe.x, probe.z) > 1.2 + (G / 2) * ahead * ahead) {
      s.phase = "air";
      return;
    }
  }
  slopeAt(world, s.position.x, s.position.z, normal);
  axes(s);
  const surface = world.surface(s.position.x, s.position.z);
  const nose = Math.asin(clamp(forward.dot(normal), -1, 1));
  rotate(s, Y, -(s.roll + input.yaw) * 0.45 * clamp(s.speed / 15, 0, 1) * (1 - clamp(s.speed / 120, 0, 0.85)) * dt);
  rotate(s, X, ease(0, Math.max(0, s.pitch) * 0.26 * clamp((s.speed - 38) / 22, 0, 1) - nose, 2.6, dt));
  seat(s, normal);
  axes(s);

  const q = pressure(s.speed, s.position.y);
  const strength = 0.05 + LIFT * nose + FLAP_LIFT * s.flaps;
  const held = Math.max(0, WEIGHT - q * strength); // what still rests on the wheels
  const drag = q * (0.021 + 0.12 * strength * strength + 0.028 + 0.05 * s.flaps + 0.075 * s.brake);
  path.copy(forward).addScaledVector(normal, -forward.dot(normal)).normalize();
  const force = thrust - drag - held * (ROLL[surface] + GRAB[surface] * s.brake) - WEIGHT * path.y;
  s.speed = Math.max(0, s.speed + (force / MASS) * dt);
  s.velocity.copy(path).multiplyScalar(s.speed);
  s.g = 1;
  s.angle = nose;
  s.position.addScaledVector(s.velocity, dt);

  if (surface === "water" && s.speed > 15) return crash(s, "You rolled into the water.");
  if (surface !== "water" && s.speed > LIMITS[surface].speed + 5) return crash(s, "Too fast for ground this rough. The wheels gave way.");
  if (Math.max(path.y, Math.abs(right.y)) > 0.3 && s.speed > 12) return crash(s, "The ground was too steep to roll on.");

  // Once the wing carries more than the jet weighs, pulling back lifts it off.
  if (q * strength > WEIGHT * 1.02 && s.pitch > 0.15 && input.lever > 0.3) {
    s.phase = "air";
    s.velocity.y += 0.6;
    s.position.y += 0.1;
    return;
  }
  const { x, z } = s.position;
  const [dx, dz] = [path.x * 12, path.z * 12];
  const bed = (world.ground(x, z) + world.ground(x + dx, z + dz) + world.ground(x - dx, z - dz)) / 3 + WHEEL_HEIGHT;
  s.position.y = bed;
}
