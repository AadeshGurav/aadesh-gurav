import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BARREL_ROLL_DURATION,
  BOOST_MAX_SPEED,
  BUOY_RESPAWN_TIME,
  CRUISE_SPEED,
  MAX_BANK_ANGLE,
  MAX_NORMAL_SPEED,
  MIN_AIRSPEED,
  RING_COOLDOWN,
  createWorldState,
  resetAircraft,
  sampleFallbackTerrainHeight,
  stepFlight,
  type FlightInput,
} from "./physics.ts";
import {
  BALLOON_TARGETS,
  LANDMARKS,
  MAX_ALTITUDE,
  MIN_ALTITUDE,
  PATROL_ROUTES,
  SEA_SKIM_HEIGHT,
  SKY_RINGS,
  START_SPAWN,
  WORLD_HALF,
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
  sampler = sampleFallbackTerrainHeight,
) {
  let lastEvents = stepFlight(state, input, dt, sampler);
  for (let i = 1; i < steps; i++) {
    lastEvents = stepFlight(state, input, dt, sampler);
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

test("open-world arena exports 24 sky rings, 18 balloon targets, 4 patrols, and 1300x1300 bounds", () => {
  assert.equal(WORLD_HALF, 650);
  assert.equal(SKY_RINGS.length, 24);
  assert.equal(BALLOON_TARGETS.length, 18);
  assert.equal(PATROL_ROUTES.length, 4);
  assert.ok(LANDMARKS.length >= 10);

  for (const ring of SKY_RINGS) {
    const floor = sampleFallbackTerrainHeight(ring.x, ring.z);
    assert.ok(ring.y >= floor + MIN_ALTITUDE + 5, `ring ${ring.id} clips terrain`);
    assert.ok(ring.y < MAX_ALTITUDE, `ring ${ring.id} exceeds ceiling`);
    assert.ok(Math.abs(ring.x) < WORLD_HALF && Math.abs(ring.z) < WORLD_HALF);
  }

  for (const buoy of BALLOON_TARGETS) {
    const floor = sampleFallbackTerrainHeight(buoy.x, buoy.z);
    assert.ok(buoy.y >= floor + buoy.radius, `buoy ${buoy.id} clips terrain`);
  }
});

test("pitching climbs and dives smoothly, trades speed, and auto-levels when neutral", () => {
  const state = createWorldState();
  const startY = state.aircraft.y;

  stepMany(state, makeInput({ pitchUp: true }), 45);
  assert.ok(state.aircraft.pitch > 0.3);
  assert.ok(state.aircraft.y > startY + 2);
  assert.ok(state.aircraft.speed < CRUISE_SPEED);

  const climbedPitch = state.aircraft.pitch;
  stepMany(state, NEUTRAL, 90);
  assert.ok(Math.abs(state.aircraft.pitch) < climbedPitch * 0.25);

  const diveStartY = state.aircraft.y;
  stepMany(state, makeInput({ pitchDown: true }), 45);
  assert.ok(state.aircraft.pitch < -0.3);
  assert.ok(state.aircraft.y < diveStartY - 2);
  assert.ok(state.aircraft.speed > CRUISE_SPEED);
});

test("banking wings induces coordinated yaw turn and respects max bank angle", () => {
  const leftState = createWorldState();
  const initialYaw = leftState.aircraft.yaw;
  stepMany(leftState, makeInput({ turnLeft: true }), 45);

  assert.ok(leftState.aircraft.roll > 0.5);
  assert.ok(leftState.aircraft.roll <= MAX_BANK_ANGLE + 0.001);
  assert.ok(leftState.aircraft.yaw > initialYaw + 0.3);

  const rightState = createWorldState();
  stepMany(rightState, makeInput({ stickX: 1 }), 45);
  assert.ok(rightState.aircraft.roll < -0.5);
  assert.ok(rightState.aircraft.roll >= -MAX_BANK_ANGLE - 0.001);
  assert.ok(rightState.aircraft.yaw < initialYaw - 0.3);
});

test("barrel roll performs a 360-degree aileron stunt without losing heading", () => {
  const state = createWorldState();
  const startYaw = state.aircraft.yaw;

  const first = stepFlight(state, makeInput({ rollLeft: true }), 1 / 60);
  assert.equal(first.barrelRollStarted, true);
  assert.ok(state.aircraft.barrelRoll > 0);

  stepMany(state, NEUTRAL, Math.ceil(BARREL_ROLL_DURATION * 60) + 2);

  assert.equal(state.aircraft.barrelRoll, 0);
  assert.equal(state.aircraft.barrelRollTimer, 0);
  assert.equal(state.aircraft.yaw, startYaw);
});

test("afterburner boost accelerates beyond normal max, drains energy, and airbrake slows to min", () => {
  const state = createWorldState();
  state.aircraft.x = 60;
  const ignite = stepFlight(state, makeInput({ boost: true }), 1 / 60);
  assert.equal(ignite.boostIgnited, true);

  stepMany(state, makeInput({ boost: true }), 120);
  assert.equal(state.aircraft.isBoosting, true);
  assert.ok(state.aircraft.speed > MAX_NORMAL_SPEED);
  assert.ok(state.aircraft.speed <= BOOST_MAX_SPEED + 0.05);
  assert.ok(state.aircraft.boostEnergy < 0.6);

  const drained = state.aircraft.boostEnergy;
  stepMany(state, NEUTRAL, 90);
  assert.ok(state.aircraft.boostEnergy > drained);

  stepMany(state, makeInput({ brake: true }), 120);
  assert.equal(state.aircraft.airbraking, true);
  assert.ok(state.aircraft.speed < CRUISE_SPEED - 6);
  assert.ok(state.aircraft.speed >= MIN_AIRSPEED - 0.01);
});

test("terrain-floor clearance, sea-skim floor, ceiling, and horizontal world turnback keep aircraft safe", () => {
  const lowState = createWorldState();
  lowState.aircraft.x = 0;
  lowState.aircraft.z = 260;
  lowState.aircraft.y = 14;
  stepMany(lowState, makeInput({ pitchDown: true }), 180);

  assert.ok(lowState.aircraft.y >= MIN_ALTITUDE);
  assert.ok(lowState.aircraft.y <= SEA_SKIM_HEIGHT);
  assert.equal(lowState.aircraft.seaSkimming, true);

  const ridgeState = createWorldState();
  ridgeState.aircraft.x = 340;
  ridgeState.aircraft.z = 195;
  ridgeState.aircraft.y = 38;
  const customTerrain = () => 40;
  stepMany(ridgeState, makeInput({ pitchDown: true }), 20, 1 / 60, customTerrain);
  assert.ok(ridgeState.aircraft.y >= 40 + MIN_ALTITUDE - 0.01);

  const highState = createWorldState();
  highState.aircraft.y = MAX_ALTITUDE - 2;
  stepMany(highState, makeInput({ pitchUp: true, boost: true }), 90);
  assert.ok(highState.aircraft.y <= MAX_ALTITUDE);

  const edgeState = createWorldState();
  edgeState.aircraft.x = WORLD_HALF - 8;
  edgeState.aircraft.z = 0;
  edgeState.aircraft.yaw = -Math.PI / 2;
  const startYaw = edgeState.aircraft.yaw;
  stepMany(edgeState, NEUTRAL, 90);

  assert.ok(Math.abs(edgeState.aircraft.x) <= WORLD_HALF);
  assert.ok(Math.abs(edgeState.aircraft.z) <= WORLD_HALF);
  assert.notEqual(edgeState.aircraft.yaw, startYaw);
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
  assert.ok(state.aircraft.boostEnergy > 0.5);

  stepMany(state, NEUTRAL, Math.ceil(RING_COOLDOWN * 60) + 5);
  assert.equal(ring.cleared, false);
});

test("clipping a buoyant sky-target scatters it in 3D, increments buoysClipped, and respawns", () => {
  const state = createWorldState();
  const buoy = state.buoys[0];
  state.aircraft.x = buoy.x;
  state.aircraft.y = buoy.y;
  state.aircraft.z = buoy.z + 1;

  const events = stepFlight(state, NEUTRAL, 1 / 60);
  assert.equal(events.buoyClippedId, buoy.id);
  assert.equal(buoy.popped, true);
  assert.equal(state.buoysClipped, 1);
  assert.ok(Math.hypot(buoy.vx, buoy.vy, buoy.vz) > 10);

  stepMany(state, NEUTRAL, Math.ceil(BUOY_RESPAWN_TIME * 60) + 10);
  assert.equal(buoy.popped, false);
  assert.equal(buoy.x, buoy.homeX);
  assert.equal(buoy.y, buoy.homeY);
  assert.equal(buoy.z, buoy.homeZ);
});

test("patrol boats advance smoothly and resetAircraft restores coastal launch state", () => {
  const state = createWorldState();
  const startBoatX = state.patrolBoats[0].x;
  const startBoatZ = state.patrolBoats[0].z;

  stepMany(state, NEUTRAL, 60);
  const moved = Math.hypot(
    state.patrolBoats[0].x - startBoatX,
    state.patrolBoats[0].z - startBoatZ,
  );
  assert.ok(moved > 2, "patrol boats should advance along sea channels");

  state.aircraft.x = 123;
  state.aircraft.y = 88;
  resetAircraft(state);
  assert.equal(state.aircraft.x, START_SPAWN.x);
  assert.equal(state.aircraft.y, START_SPAWN.y);
  assert.equal(state.aircraft.z, START_SPAWN.z);
  assert.equal(state.aircraft.speed, CRUISE_SPEED);
});
