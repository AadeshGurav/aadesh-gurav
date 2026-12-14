/**
 * Deterministic 3D arcade aircraft aerodynamics and synchronous flight solver.
 */

import {
  BUOY_RESPAWN_TIME,
  COMBO_WINDOW,
  RING_COOLDOWN,
  applyWorldBounds,
  clamp,
  sampleFallbackTerrainHeight,
  stepBuoys,
  stepPatrolBoatsFallback,
  stepSkyRings,
  wrapAngle,
} from "./surfaces.ts";
import {
  BALLOON_TARGETS,
  PATROL_ROUTES,
  SEA_SKIM_HEIGHT,
  SKY_RINGS,
  START_SPAWN,
} from "./track.ts";
import type {
  AircraftState,
  BuoyState,
  FlightInput,
  FlightStepEvents,
  PatrolBoatState,
  SkyRingState,
  TerrainSampler,
  WorldState,
} from "./types.ts";

export type {
  AircraftState,
  BuoyState,
  FlightInput,
  FlightStepEvents,
  PatrolBoatState,
  SkyRingState,
  TerrainSampler,
  WorldState,
} from "./types.ts";
export {
  BUOY_RESPAWN_TIME,
  COMBO_WINDOW,
  RING_COOLDOWN,
  applyWorldBounds,
  clamp,
  sampleFallbackTerrainHeight,
  stepBuoys,
  stepPatrolBoatsFallback,
  stepSkyRings,
  wrapAngle,
} from "./surfaces.ts";

export const CRUISE_SPEED = 32.0;
export const MIN_AIRSPEED = 16.0;
export const MAX_NORMAL_SPEED = 48.0;
export const BOOST_MAX_SPEED = 84.0;
export const MAX_BANK_ANGLE = 1.18;
export const MAX_PITCH_ANGLE = 0.85;
export const PITCH_RATE = 1.55;
export const TURN_RATE = 1.38;
export const BARREL_ROLL_DURATION = 0.52;

const MAX_DT = 0.05;

export function createInitialAircraft(): AircraftState {
  const fwdX = -Math.sin(START_SPAWN.yaw);
  const fwdZ = -Math.cos(START_SPAWN.yaw);
  return {
    x: START_SPAWN.x,
    y: START_SPAWN.y,
    z: START_SPAWN.z,
    vx: fwdX * CRUISE_SPEED,
    vy: 0,
    vz: fwdZ * CRUISE_SPEED,
    yaw: START_SPAWN.yaw,
    pitch: 0,
    roll: 0,
    barrelRoll: 0,
    barrelRollTimer: 0,
    barrelRollDir: 0,
    speed: CRUISE_SPEED,
    boostEnergy: 1,
    isBoosting: false,
    airbraking: false,
    seaSkimming: false,
    combo: 0,
    comboTimer: 0,
  };
}

export function createInitialRings(): SkyRingState[] {
  return SKY_RINGS.map((ring) => ({
    ...ring,
    cleared: false,
    cooldown: 0,
  }));
}

export function createInitialBuoys(): BuoyState[] {
  return BALLOON_TARGETS.map((seed) => ({
    id: seed.id,
    x: seed.x,
    y: seed.y,
    z: seed.z,
    homeX: seed.x,
    homeY: seed.y,
    homeZ: seed.z,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: seed.radius,
    popped: false,
    respawnTimer: 0,
    tone: seed.tone,
  }));
}

export function createInitialPatrolBoats(): PatrolBoatState[] {
  return PATROL_ROUTES.map((route) => {
    const path = route.waypoints.map(([x, z]) => ({ x, z }));
    const start = path[0];
    const next = path[1] ?? start;
    return {
      id: route.id,
      name: route.name,
      x: start.x,
      y: 0,
      z: start.z,
      yaw: Math.atan2(-(next.x - start.x), -(next.z - start.z)),
      speed: route.speed,
      waypointIndex: 1 % path.length,
      path,
    };
  });
}

export function createWorldState(): WorldState {
  return {
    aircraft: createInitialAircraft(),
    rings: createInitialRings(),
    buoys: createInitialBuoys(),
    patrolBoats: createInitialPatrolBoats(),
    ringsCleared: 0,
    buoysClipped: 0,
    elapsed: 0,
  };
}

export function resetAircraft(state: WorldState): void {
  state.aircraft = createInitialAircraft();
}

export function stepAircraftAerodynamics(
  a: AircraftState,
  input: FlightInput,
  dt: number,
): { barrelRollStarted: boolean; boostIgnited: boolean } {
  const stickX = Number.isFinite(input.stickX) ? input.stickX : 0;
  const stickY = Number.isFinite(input.stickY) ? input.stickY : 0;
  const turnAxis = clamp((input.turnRight ? 1 : 0) - (input.turnLeft ? 1 : 0) + stickX, -1, 1);
  const pitchAxis = clamp((input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + stickY, -1, 1);

  const wasBoosting = a.isBoosting;
  const canBoost = input.boost && !input.brake && a.boostEnergy > 0.03;
  a.isBoosting = canBoost;
  a.airbraking = input.brake && !canBoost;
  const boostIgnited = canBoost && !wasBoosting;

  if (canBoost) {
    a.boostEnergy = Math.max(0, a.boostEnergy - dt * 0.25);
  } else {
    const regenRate = a.seaSkimming ? 0.24 : 0.13;
    a.boostEnergy = Math.min(1, a.boostEnergy + dt * regenRate);
  }

  if (Math.abs(pitchAxis) > 0.02) {
    a.pitch = clamp(a.pitch + pitchAxis * PITCH_RATE * dt, -MAX_PITCH_ANGLE, MAX_PITCH_ANGLE);
  } else {
    a.pitch *= Math.exp(-1.8 * dt);
  }

  const targetRoll = -turnAxis * MAX_BANK_ANGLE;
  a.roll += (targetRoll - a.roll) * (1 - Math.exp(-7.5 * dt));
  a.yaw = wrapAngle(a.yaw + (a.roll / MAX_BANK_ANGLE) * TURN_RATE * dt);

  let barrelRollStarted = false;
  if (a.barrelRollTimer <= 0 && (input.rollLeft || input.rollRight)) {
    a.barrelRollDir = input.rollLeft ? 1 : -1;
    a.barrelRollTimer = BARREL_ROLL_DURATION;
    barrelRollStarted = true;
  }
  if (a.barrelRollTimer > 0) {
    a.barrelRollTimer = Math.max(0, a.barrelRollTimer - dt);
    const progress = 1 - a.barrelRollTimer / BARREL_ROLL_DURATION;
    a.barrelRoll = progress * Math.PI * 2 * a.barrelRollDir;
    if (a.barrelRollTimer === 0) {
      a.barrelRoll = 0;
      a.barrelRollDir = 0;
    }
  }

  const pitchGravity = -Math.sin(a.pitch);
  if (canBoost) {
    a.speed += (BOOST_MAX_SPEED - a.speed) * (1 - Math.exp(-3.4 * dt));
  } else if (a.airbraking) {
    a.speed += (MIN_AIRSPEED - a.speed) * (1 - Math.exp(-3.8 * dt));
  } else {
    const targetCruise = clamp(CRUISE_SPEED + pitchGravity * 16.0, MIN_AIRSPEED, MAX_NORMAL_SPEED);
    const relaxRate = a.speed > MAX_NORMAL_SPEED ? 1.8 : 1.4;
    a.speed += (targetCruise - a.speed) * (1 - Math.exp(-relaxRate * dt));
  }
  a.speed = clamp(a.speed, MIN_AIRSPEED, BOOST_MAX_SPEED);

  const cosPitch = Math.cos(a.pitch);
  a.vx = -Math.sin(a.yaw) * cosPitch * a.speed;
  a.vy = Math.sin(a.pitch) * a.speed;
  a.vz = -Math.cos(a.yaw) * cosPitch * a.speed;

  if (a.comboTimer > 0) {
    a.comboTimer = Math.max(0, a.comboTimer - dt);
    if (a.comboTimer === 0) a.combo = 0;
  }

  return { barrelRollStarted, boostIgnited };
}

export function stepFlight(
  state: WorldState,
  input: FlightInput,
  rawDt: number,
  sampleTerrainHeight: TerrainSampler = sampleFallbackTerrainHeight,
): FlightStepEvents {
  const dt = clamp(rawDt, 0, MAX_DT);
  if (dt <= 0) {
    return {
      ringClearedId: null,
      buoyClippedId: null,
      combo: state.aircraft.combo,
      seaSkimming: state.aircraft.seaSkimming,
      barrelRollStarted: false,
      boostIgnited: false,
    };
  }

  state.elapsed += dt;
  const { barrelRollStarted, boostIgnited } = stepAircraftAerodynamics(state.aircraft, input, dt);

  state.aircraft.x += state.aircraft.vx * dt;
  state.aircraft.y += state.aircraft.vy * dt;
  state.aircraft.z += state.aircraft.vz * dt;

  const terrainFloor = applyWorldBounds(state.aircraft, dt, sampleTerrainHeight);
  state.aircraft.seaSkimming = state.aircraft.y <= terrainFloor + SEA_SKIM_HEIGHT;

  const ringClearedId = stepSkyRings(state, dt);
  const buoyClippedId = stepBuoys(state, dt, sampleTerrainHeight);
  stepPatrolBoatsFallback(state.patrolBoats, dt);

  return {
    ringClearedId,
    buoyClippedId,
    combo: state.aircraft.combo,
    seaSkimming: state.aircraft.seaSkimming,
    barrelRollStarted,
    boostIgnited,
  };
}

export const stepWorld = stepFlight;
export const resetVehicle = resetAircraft;
