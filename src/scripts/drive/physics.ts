/**
 * Pure deterministic 3D arcade aircraft flight physics, sky-ring capture, and station beacons.
 */

import { applyWorldBounds, clamp, findStationAt, wrapAngle } from "./surfaces.ts";
import { SEA_SKIM_HEIGHT, SKY_RINGS, START_SPAWN, TRACK_STATIONS } from "./track.ts";
import type {
  AircraftState,
  FlightInput,
  FlightStepEvents,
  SkyRingState,
  WorldState,
} from "./types.ts";

export type {
  AircraftState,
  FlightInput,
  FlightStepEvents,
  SkyRingState,
  WorldState,
} from "./types.ts";
export { applyWorldBounds, clamp, findStationAt, sampleIslandFloor, wrapAngle } from "./surfaces.ts";

export const CRUISE_SPEED = 24.0;
export const MIN_AIRSPEED = 13.0;
export const MAX_NORMAL_SPEED = 36.0;
export const BOOST_MAX_SPEED = 58.0;
export const MAX_BANK_ANGLE = 1.15;
export const MAX_PITCH_ANGLE = 0.82;
export const PITCH_RATE = 1.45;
export const TURN_RATE = 1.35;
export const BARREL_ROLL_DURATION = 0.55;
export const RING_COOLDOWN = 10.0;
export const COMBO_WINDOW = 7.5;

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

export function createWorldState(): WorldState {
  return {
    aircraft: createInitialAircraft(),
    rings: createInitialRings(),
    activeStationId: null,
    visitedStations: [],
    ringsCleared: 0,
    elapsed: 0,
  };
}

export function resetAircraft(state: WorldState): void {
  state.aircraft = createInitialAircraft();
  state.activeStationId = findStationAt(state.aircraft.x, state.aircraft.y, state.aircraft.z);
}

export function warpToStation(state: WorldState, stationId: string): boolean {
  const station = TRACK_STATIONS.find((s) => s.id === stationId);
  if (!station) return false;

  const a = state.aircraft;
  const offset = Math.min(station.beaconRadius * 0.6, 8.5);
  const yaw = station.approachHeading;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);

  a.x = station.x + Math.sin(yaw) * offset;
  a.y = 18;
  a.z = station.z + Math.cos(yaw) * offset;
  a.yaw = yaw;
  a.pitch = 0;
  a.roll = 0;
  a.barrelRoll = 0;
  a.barrelRollTimer = 0;
  a.barrelRollDir = 0;
  a.speed = CRUISE_SPEED;
  a.vx = fwdX * CRUISE_SPEED;
  a.vy = 0;
  a.vz = fwdZ * CRUISE_SPEED;
  a.isBoosting = false;
  a.airbraking = false;
  a.seaSkimming = a.y <= SEA_SKIM_HEIGHT;

  state.activeStationId = station.id;
  if (!state.visitedStations.includes(station.id)) {
    state.visitedStations.push(station.id);
  }
  return true;
}

function stepAircraft(a: AircraftState, input: FlightInput, dt: number): boolean {
  const stickX = Number.isFinite(input.stickX) ? input.stickX : 0;
  const stickY = Number.isFinite(input.stickY) ? input.stickY : 0;
  const turnAxis = clamp((input.turnRight ? 1 : 0) - (input.turnLeft ? 1 : 0) + stickX, -1, 1);
  const pitchAxis = clamp((input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + stickY, -1, 1);

  const canBoost = input.boost && !input.brake && a.boostEnergy > 0.03;
  a.isBoosting = canBoost;
  a.airbraking = input.brake && !canBoost;

  if (canBoost) {
    a.boostEnergy = Math.max(0, a.boostEnergy - dt * 0.28);
  } else {
    const regenRate = a.seaSkimming ? 0.22 : 0.12;
    a.boostEnergy = Math.min(1, a.boostEnergy + dt * regenRate);
  }

  // Pitch control with gentle auto-leveling when neutral.
  if (Math.abs(pitchAxis) > 0.02) {
    a.pitch = clamp(a.pitch + pitchAxis * PITCH_RATE * dt, -MAX_PITCH_ANGLE, MAX_PITCH_ANGLE);
  } else {
    a.pitch *= Math.exp(-1.8 * dt);
  }

  // Bank wings smoothly and coordinate yaw turn proportional to bank angle.
  const targetRoll = -turnAxis * MAX_BANK_ANGLE;
  a.roll += (targetRoll - a.roll) * (1 - Math.exp(-7.5 * dt));
  a.yaw = wrapAngle(a.yaw + (a.roll / MAX_BANK_ANGLE) * TURN_RATE * dt);

  // Barrel roll stunt (Q/E) adds a crisp 360° roll without perturbing heading.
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

  // Airspeed: boost, airbrake, and dive/climb energy exchange.
  const pitchGravity = -Math.sin(a.pitch);
  if (canBoost) {
    a.speed += (BOOST_MAX_SPEED - a.speed) * (1 - Math.exp(-3.2 * dt));
  } else if (a.airbraking) {
    a.speed += (MIN_AIRSPEED - a.speed) * (1 - Math.exp(-3.6 * dt));
  } else {
    const targetCruise = clamp(CRUISE_SPEED + pitchGravity * 14.0, MIN_AIRSPEED, MAX_NORMAL_SPEED);
    const relaxRate = a.speed > MAX_NORMAL_SPEED ? 1.8 : 1.4;
    a.speed += (targetCruise - a.speed) * (1 - Math.exp(-relaxRate * dt));
  }
  a.speed = clamp(a.speed, MIN_AIRSPEED, BOOST_MAX_SPEED);

  const cosPitch = Math.cos(a.pitch);
  a.vx = -Math.sin(a.yaw) * cosPitch * a.speed;
  a.vy = Math.sin(a.pitch) * a.speed;
  a.vz = -Math.cos(a.yaw) * cosPitch * a.speed;

  a.x += a.vx * dt;
  a.y += a.vy * dt;
  a.z += a.vz * dt;

  applyWorldBounds(a, dt);
  a.seaSkimming = a.y <= SEA_SKIM_HEIGHT;

  if (a.comboTimer > 0) {
    a.comboTimer = Math.max(0, a.comboTimer - dt);
    if (a.comboTimer === 0) a.combo = 0;
  }

  return barrelRollStarted;
}

function stepSkyRings(state: WorldState, dt: number): string | null {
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

export function stepFlight(state: WorldState, input: FlightInput, rawDt: number): FlightStepEvents {
  const dt = clamp(rawDt, 0, MAX_DT);
  if (dt <= 0) {
    return {
      activeStationId: state.activeStationId,
      enteredStationId: null,
      ringClearedId: null,
      combo: state.aircraft.combo,
      seaSkimming: state.aircraft.seaSkimming,
      barrelRollStarted: false,
    };
  }

  state.elapsed += dt;
  const barrelRollStarted = stepAircraft(state.aircraft, input, dt);
  const ringClearedId = stepSkyRings(state, dt);

  const prevStation = state.activeStationId;
  const nextStation = findStationAt(state.aircraft.x, state.aircraft.y, state.aircraft.z);
  state.activeStationId = nextStation;

  let enteredStationId: string | null = null;
  if (nextStation && nextStation !== prevStation) {
    enteredStationId = nextStation;
    if (!state.visitedStations.includes(nextStation)) {
      state.visitedStations.push(nextStation);
    }
  }

  return {
    activeStationId: nextStation,
    enteredStationId,
    ringClearedId,
    combo: state.aircraft.combo,
    seaSkimming: state.aircraft.seaSkimming,
    barrelRollStarted,
  };
}

export const stepWorld = stepFlight;
export const resetVehicle = resetAircraft;
