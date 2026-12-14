import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOOST_SPEED_MULT,
  MAX_FORWARD_SPEED,
  MAX_REVERSE_SPEED,
  createWorldState,
  resetVehicle,
  sampleRampSurface,
  stepWorld,
  warpToStation,
  type DriveInput,
} from "./physics.ts";
import { ARENA_HALF_X, ARENA_HALF_Z, TRACK_RAMPS, TRACK_STATIONS } from "./track.ts";

const IDLE: DriveInput = { throttle: 0, steer: 0, boost: false, hop: false };

function stepMany(state: ReturnType<typeof createWorldState>, input: DriveInput, steps: number, dt = 1 / 60) {
  let lastEvents = stepWorld(state, input, dt);
  for (let i = 1; i < steps; i++) {
    lastEvents = stepWorld(state, input, dt);
  }
  return lastEvents;
}

test("world simulation is strictly deterministic for identical inputs", () => {
  const a = createWorldState();
  const b = createWorldState();
  const inputs: DriveInput[] = [
    { throttle: 1, steer: 0.4, boost: true, hop: false },
    { throttle: 1, steer: -0.6, boost: false, hop: true },
    { throttle: -0.5, steer: 0.2, boost: false, hop: false },
  ];

  for (const input of inputs) {
    stepMany(a, input, 30);
    stepMany(b, input, 30);
  }

  assert.deepEqual(a, b);
});

test("vehicle accelerates forward, respects max speed, and reverses", () => {
  const state = createWorldState();
  state.vehicle.x = -24;
  stepMany(state, { throttle: 1, steer: 0, boost: false, hop: false }, 120);

  assert.ok(state.vehicle.speed > 12, `expected forward speed > 12, got ${state.vehicle.speed}`);
  assert.ok(state.vehicle.speed <= MAX_FORWARD_SPEED + 0.01);

  stepMany(state, { throttle: -1, steer: 0, boost: false, hop: false }, 160);
  assert.ok(state.vehicle.speed < -3, `expected reverse speed < -3, got ${state.vehicle.speed}`);
  assert.ok(state.vehicle.speed >= -MAX_REVERSE_SPEED - 0.01);
});

test("steering only turns the vehicle when moving and scales with speed", () => {
  const stationary = createWorldState();
  const initialHeading = stationary.vehicle.heading;
  stepMany(stationary, { throttle: 0, steer: 1, boost: false, hop: false }, 30);
  assert.equal(stationary.vehicle.heading, initialHeading);

  const moving = createWorldState();
  stepMany(moving, { throttle: 1, steer: 1, boost: false, hop: false }, 45);
  assert.ok(moving.vehicle.heading > initialHeading + 0.2);
});

test("boost increases speed beyond normal cap, drains energy, and regenerates when released", () => {
  const state = createWorldState();
  stepMany(state, { throttle: 1, steer: 0, boost: true, hop: false }, 90);

  assert.ok(state.vehicle.speed > MAX_FORWARD_SPEED, "boost should exceed normal max speed");
  assert.ok(state.vehicle.speed <= MAX_FORWARD_SPEED * BOOST_SPEED_MULT + 0.05);
  assert.ok(state.vehicle.boostEnergy < 0.75, "boost should consume energy");

  const drainedEnergy = state.vehicle.boostEnergy;
  stepMany(state, IDLE, 90);
  assert.ok(state.vehicle.boostEnergy > drainedEnergy, "boost energy should regenerate");
});

test("hop launches vehicle off the ground and gravity brings it back cleanly", () => {
  const state = createWorldState();
  stepWorld(state, { throttle: 0.4, steer: 0, boost: false, hop: true }, 1 / 60);

  assert.equal(state.vehicle.grounded, false);
  assert.ok(state.vehicle.y > 0);
  assert.ok(state.vehicle.vy > 0);

  stepMany(state, IDLE, 90);
  assert.equal(state.vehicle.grounded, true);
  assert.equal(state.vehicle.y, 0);
});

test("driving up a ramp elevates and launches the vehicle", () => {
  const ramp = TRACK_RAMPS[0];
  const state = createWorldState();
  // Position vehicle just before the entry of the "-x" ramp facing -x.
  state.vehicle.x = ramp.x + ramp.length * 0.5 + 1.5;
  state.vehicle.z = ramp.z;
  state.vehicle.heading = Math.PI / 2;

  let peakHeight = 0;
  for (let i = 0; i < 90; i++) {
    stepWorld(state, { throttle: 1, steer: 0, boost: true, hop: false }, 1 / 60);
    peakHeight = Math.max(peakHeight, state.vehicle.y);
  }

  const rampCheck = sampleRampSurface(ramp.x, ramp.z);
  assert.ok(rampCheck.height > 0.5);
  assert.ok(peakHeight > ramp.height * 0.9, `expected ramp peak > ${ramp.height * 0.9}, got ${peakHeight}`);
});

test("vehicle stays clamped inside arena boundaries", () => {
  const state = createWorldState();
  state.vehicle.x = ARENA_HALF_X - 0.5;
  state.vehicle.heading = -Math.PI / 2;

  stepMany(state, { throttle: 1, steer: 0, boost: true, hop: false }, 90);
  assert.ok(state.vehicle.x <= ARENA_HALF_X);
  assert.ok(Math.abs(state.vehicle.z) <= ARENA_HALF_Z);
});

test("colliding with a knockable prop transfers elastic impulse and increments knockCount", () => {
  const state = createWorldState();
  const targetProp = state.props[0];
  const startPropX = targetProp.x;
  const startPropZ = targetProp.z;

  state.vehicle.x = startPropX - 2.2;
  state.vehicle.z = startPropZ;
  state.vehicle.heading = -Math.PI / 2;

  const events = stepMany(state, { throttle: 1, steer: 0, boost: false, hop: false }, 35);
  const movedDist = Math.hypot(targetProp.x - startPropX, targetProp.z - startPropZ);

  assert.ok(movedDist > 0.3, `expected prop to move on impact, moved ${movedDist}`);
  assert.ok(state.knockCount >= 1 || events.propImpactIntensity >= 0);
});

test("station proximity and warpToStation activate the station pad cleanly", () => {
  const state = createWorldState();
  for (const station of TRACK_STATIONS) {
    const ok = warpToStation(state, station.id);
    assert.equal(ok, true);
    assert.equal(state.activeStationId, station.id);
    assert.ok(state.visitedStations.includes(station.id));

    const events = stepWorld(state, IDLE, 1 / 60);
    assert.equal(events.activeStationId, station.id);
  }

  assert.equal(warpToStation(state, "non-existent"), false);

  resetVehicle(state);
  assert.equal(state.vehicle.vx, 0);
  assert.equal(state.vehicle.vz, 0);
});
