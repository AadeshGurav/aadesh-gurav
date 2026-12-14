import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BARREL_ROLL_DURATION,
  BOOST_MAX_SPEED,
  CRUISE_SPEED,
  MAX_BANK_ANGLE,
  MAX_NORMAL_SPEED,
  MIN_AIRSPEED,
  RING_COOLDOWN,
  createWorldState,
  resetAircraft,
  stepFlight,
  warpToStation,
  type FlightInput,
} from "./physics.ts";
import {
  ISLANDS,
  MAX_ALTITUDE,
  MIN_ALTITUDE,
  SEA_SKIM_HEIGHT,
  SKY_RINGS,
  START_SPAWN,
  TRACK_STATIONS,
  WORLD_HALF_X,
  WORLD_HALF_Z,
} from "./track.ts";

const NEUTRAL: FlightInput = {
  pitchUp: false,
  pitchDown: false,
  turnLeft: false,
  turnRight: false,
  boost: false,
  brake: false,
  rollLeft: false,
  rollRight: false,
  stickX: 0,
  stickY: 0,
};

function makeInput(overrides: Partial<FlightInput> = {}): FlightInput {
  return { ...NEUTRAL, ...overrides };
}

function stepMany(
  state: ReturnType<typeof createWorldState>,
  input: FlightInput,
  steps: number,
  dt = 1 / 60,
) {
  let lastEvents = stepFlight(state, input, dt);
  for (let i = 1; i < steps; i++) {
    lastEvents = stepFlight(state, input, dt);
  }
  return lastEvents;
}

test("flight simulation is strictly deterministic for identical inputs", () => {
  const a = createWorldState();
  const b = createWorldState();
  const inputs: FlightInput[] = [
    makeInput({ pitchUp: true, turnRight: true, boost: true }),
    makeInput({ rollLeft: true, stickX: -0.35, stickY: -0.4 }),
    makeInput({ brake: true, pitchDown: true }),
  ];

  for (const input of inputs) {
    stepMany(a, input, 30);
    stepMany(b, input, 30);
  }

  assert.deepEqual(a, b);
});

test("Konkan open-world layout exports 8 stations, 10 islands, and 20 sky rings", () => {
  assert.equal(TRACK_STATIONS.length, 8);
  assert.equal(ISLANDS.length, 10);
  assert.equal(SKY_RINGS.length, 20);

  for (const ring of SKY_RINGS) {
    assert.ok(ring.y >= 10 && ring.y <= 40, `ring ${ring.id} altitude ${ring.y} out of [10, 40]`);
  }
  const seastacks = ISLANDS.filter((island) => island.stationId === null);
  assert.equal(seastacks.length, 2);
});

test("pitching climbs and dives smoothly, trades speed, and auto-levels when neutral", () => {
  const state = createWorldState();
  const startY = state.aircraft.y;

  stepMany(state, makeInput({ pitchUp: true }), 45);
  assert.ok(state.aircraft.pitch > 0.3);
  assert.ok(state.aircraft.y > startY + 2, `expected climb above ${startY}, got ${state.aircraft.y}`);
  assert.ok(state.aircraft.speed < CRUISE_SPEED, "steep climb should trade airspeed");

  const climbedPitch = state.aircraft.pitch;
  stepMany(state, NEUTRAL, 90);
  assert.ok(Math.abs(state.aircraft.pitch) < climbedPitch * 0.25, "neutral pitch should gently auto-level");

  const diveStartY = state.aircraft.y;
  stepMany(state, makeInput({ pitchDown: true }), 45);
  assert.ok(state.aircraft.pitch < -0.3);
  assert.ok(state.aircraft.y < diveStartY - 2, "diving should lose altitude");
  assert.ok(state.aircraft.speed > CRUISE_SPEED, "diving should gain airspeed");
});

test("banking wings induces coordinated yaw turn and respects max bank angle", () => {
  const leftState = createWorldState();
  const initialYaw = leftState.aircraft.yaw;
  stepMany(leftState, makeInput({ turnLeft: true }), 45);

  assert.ok(leftState.aircraft.roll > 0.5, "turning left should bank left (+roll)");
  assert.ok(leftState.aircraft.roll <= MAX_BANK_ANGLE + 0.001);
  assert.ok(leftState.aircraft.yaw > initialYaw + 0.3, "banking left should turn yaw CCW (+yaw)");

  const rightState = createWorldState();
  stepMany(rightState, makeInput({ stickX: 1 }), 45);
  assert.ok(rightState.aircraft.roll < -0.5, "stickX=+1 should bank right (-roll)");
  assert.ok(rightState.aircraft.roll >= -MAX_BANK_ANGLE - 0.001);
  assert.ok(rightState.aircraft.yaw < initialYaw - 0.3, "banking right should turn yaw CW (-yaw)");
});

test("barrel roll performs a 360-degree aileron stunt without losing heading", () => {
  const state = createWorldState();
  const startYaw = state.aircraft.yaw;

  const first = stepFlight(state, makeInput({ rollLeft: true }), 1 / 60);
  assert.equal(first.barrelRollStarted, true);
  assert.ok(state.aircraft.barrelRoll > 0);

  const steps = Math.ceil(BARREL_ROLL_DURATION * 60) + 2;
  stepMany(state, NEUTRAL, steps);

  assert.equal(state.aircraft.barrelRoll, 0);
  assert.equal(state.aircraft.barrelRollTimer, 0);
  assert.equal(state.aircraft.yaw, startYaw);
});

test("afterburner boost accelerates beyond normal max, drains energy, and airbrake slows to min", () => {
  const state = createWorldState();
  stepMany(state, makeInput({ boost: true }), 120);

  assert.equal(state.aircraft.isBoosting, true);
  assert.ok(state.aircraft.speed > MAX_NORMAL_SPEED, `expected > ${MAX_NORMAL_SPEED}, got ${state.aircraft.speed}`);
  assert.ok(state.aircraft.speed <= BOOST_MAX_SPEED + 0.05);
  assert.ok(state.aircraft.boostEnergy < 0.6, "boost should drain energy");

  const drained = state.aircraft.boostEnergy;
  stepMany(state, NEUTRAL, 90);
  assert.ok(state.aircraft.boostEnergy > drained, "boost energy should regenerate");

  stepMany(state, makeInput({ brake: true }), 120);
  assert.equal(state.aircraft.airbraking, true);
  assert.ok(state.aircraft.speed < CRUISE_SPEED - 6, `expected deceleration, got ${state.aircraft.speed}`);
  assert.ok(state.aircraft.speed >= MIN_AIRSPEED - 0.01);
});

test("sea-skim floor, ceiling bounds, and soft horizontal world turnback keep aircraft safe", () => {
  const lowState = createWorldState();
  lowState.aircraft.x = -38;
  lowState.aircraft.z = 140;
  stepMany(lowState, makeInput({ pitchDown: true }), 180);

  assert.ok(lowState.aircraft.y >= MIN_ALTITUDE);
  assert.ok(lowState.aircraft.y <= SEA_SKIM_HEIGHT);
  assert.equal(lowState.aircraft.seaSkimming, true);

  const highState = createWorldState();
  highState.aircraft.y = MAX_ALTITUDE - 2;
  stepMany(highState, makeInput({ pitchUp: true, boost: true }), 90);
  assert.ok(highState.aircraft.y <= MAX_ALTITUDE);

  const edgeState = createWorldState();
  edgeState.aircraft.x = WORLD_HALF_X - 4;
  edgeState.aircraft.z = 0;
  edgeState.aircraft.yaw = -Math.PI / 2; // Facing +X directly toward boundary
  const startYaw = edgeState.aircraft.yaw;
  stepMany(edgeState, NEUTRAL, 90);

  assert.ok(Math.abs(edgeState.aircraft.x) <= WORLD_HALF_X);
  assert.ok(Math.abs(edgeState.aircraft.z) <= WORLD_HALF_Z);
  assert.notEqual(edgeState.aircraft.yaw, startYaw, "soft boundary should smoothly turn aircraft inward");
});

test("flying through a sky ring grants boost energy, increments combo, and cools down", () => {
  const state = createWorldState();
  const ring = state.rings[0];
  state.aircraft.boostEnergy = 0.2;
  state.aircraft.x = ring.x;
  state.aircraft.y = ring.y;
  state.aircraft.z = ring.z + 2;
  state.aircraft.yaw = 0;

  const events = stepFlight(state, NEUTRAL, 1 / 60);
  assert.equal(events.ringClearedId, ring.id);
  assert.equal(events.combo, 1);
  assert.equal(state.ringsCleared, 1);
  assert.equal(ring.cleared, true);
  assert.ok(state.aircraft.boostEnergy > 0.5, "clearing a ring should refill boost energy");

  const cooldownSteps = Math.ceil(RING_COOLDOWN * 60) + 5;
  stepMany(state, NEUTRAL, cooldownSteps);
  assert.equal(ring.cleared, false);
});

test("warpToStation approaches each island at y=18 and resetAircraft restores coastal takeoff", () => {
  const state = createWorldState();
  for (const station of TRACK_STATIONS) {
    const ok = warpToStation(state, station.id);
    assert.equal(ok, true);
    assert.equal(state.aircraft.y, 18);
    assert.equal(state.activeStationId, station.id);
    assert.ok(state.visitedStations.includes(station.id));

    const events = stepFlight(state, NEUTRAL, 1 / 60);
    assert.equal(events.activeStationId, station.id);
  }

  assert.equal(warpToStation(state, "non-existent"), false);

  resetAircraft(state);
  assert.equal(state.aircraft.x, START_SPAWN.x);
  assert.equal(state.aircraft.y, START_SPAWN.y);
  assert.equal(state.aircraft.z, START_SPAWN.z);
  assert.equal(state.aircraft.speed, CRUISE_SPEED);
});
