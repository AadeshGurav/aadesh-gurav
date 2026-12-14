/**
 * Pure deterministic arcade vehicle physics, ramp launch, and station proximity.
 */

import { GRAVITY, VEHICLE_RADIUS, createInitialProps, stepProps } from "./props.ts";
import { clamp, clampArenaAndBumpers, findStationAt, sampleRampSurface } from "./surfaces.ts";
import { START_SPAWN, TRACK_STATIONS } from "./track.ts";
import type { DriveInput, StepEvents, VehicleState, WorldState } from "./types.ts";

export type { DriveInput, PropState, StepEvents, VehicleState, WorldState } from "./types.ts";
export { GRAVITY, VEHICLE_RADIUS } from "./props.ts";
export { clamp, findStationAt, sampleRampSurface } from "./surfaces.ts";

export const MAX_FORWARD_SPEED = 19.0;
export const MAX_REVERSE_SPEED = 9.5;
export const BOOST_SPEED_MULT = 1.42;
export const ACCEL_FORWARD = 27.0;
export const ACCEL_REVERSE = 17.0;
export const BOOST_ACCEL_MULT = 1.55;
export const HOP_IMPULSE = 7.4;
export const STEER_RATE = 2.7;

const MAX_DT = 0.05;

export function createInitialVehicle(): VehicleState {
  return {
    x: START_SPAWN.x,
    y: 0,
    z: START_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: START_SPAWN.heading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    grounded: true,
    boostEnergy: 1,
    isBoosting: false,
    isDrifting: false,
  };
}

export function createWorldState(): WorldState {
  return {
    vehicle: createInitialVehicle(),
    props: createInitialProps(),
    activeStationId: null,
    visitedStations: [],
    elapsed: 0,
    knockCount: 0,
  };
}

export function resetVehicle(state: WorldState): void {
  state.vehicle = createInitialVehicle();
  state.activeStationId = findStationAt(state.vehicle.x, state.vehicle.z);
}

export function warpToStation(state: WorldState, stationId: string): boolean {
  const station = TRACK_STATIONS.find((s) => s.id === stationId);
  if (!station) return false;

  const offset = station.monumentRadius + VEHICLE_RADIUS + 0.45;
  const heading = station.approachHeading;
  state.vehicle.x = station.x + Math.sin(heading) * offset;
  state.vehicle.z = station.z + Math.cos(heading) * offset;
  state.vehicle.y = 0;
  state.vehicle.vx = 0;
  state.vehicle.vy = 0;
  state.vehicle.vz = 0;
  state.vehicle.speed = 0;
  state.vehicle.heading = heading;
  state.vehicle.pitch = 0;
  state.vehicle.roll = 0;
  state.vehicle.grounded = true;
  state.vehicle.isBoosting = false;
  state.vehicle.isDrifting = false;
  state.activeStationId = station.id;

  if (!state.visitedStations.includes(station.id)) {
    state.visitedStations.push(station.id);
  }
  return true;
}

function stepVehicle(v: VehicleState, input: DriveInput, dt: number): number {
  const throttle = clamp(input.throttle, -1, 1);
  const steerInput = clamp(input.steer, -1, 1);
  const canBoost = input.boost && v.boostEnergy > 0.03 && throttle > 0.05;
  v.isBoosting = canBoost;
  v.boostEnergy = canBoost
    ? Math.max(0, v.boostEnergy - dt * 0.36)
    : Math.min(1, v.boostEnergy + dt * 0.22);

  const fwdX = -Math.sin(v.heading);
  const fwdZ = -Math.cos(v.heading);
  const rightX = Math.cos(v.heading);
  const rightZ = -Math.sin(v.heading);

  let vFwd = v.vx * fwdX + v.vz * fwdZ;
  let vLat = v.vx * rightX + v.vz * rightZ;

  const speedRatio = clamp(Math.abs(vFwd) / 5.5, 0, 1);
  const steerSign = vFwd >= -0.4 ? 1 : -1;
  if (Math.abs(steerInput) > 0.01 && speedRatio > 0.02) {
    v.heading += steerInput * STEER_RATE * speedRatio * steerSign * dt;
  }
  v.steerAngle += (steerInput * 0.42 - v.steerAngle) * Math.min(1, dt * 12);

  const accel =
    throttle >= 0
      ? throttle * ACCEL_FORWARD * (canBoost ? BOOST_ACCEL_MULT : 1)
      : throttle * ACCEL_REVERSE;

  if (v.grounded) {
    vFwd += accel * dt;
    if (Math.abs(throttle) < 0.04) vFwd *= Math.exp(-3.4 * dt);
    const grip = input.hop && Math.abs(vFwd) > 5 ? 2.1 : 7.8;
    vLat *= Math.exp(-grip * dt);
    v.isDrifting =
      Math.abs(vLat) > 2.2 || (input.hop && Math.abs(steerInput) > 0.3 && Math.abs(vFwd) > 6);
  } else {
    vFwd += accel * 0.22 * dt;
    vLat *= Math.exp(-0.7 * dt);
    v.isDrifting = false;
  }

  vFwd = clamp(vFwd, -MAX_REVERSE_SPEED, MAX_FORWARD_SPEED * (canBoost ? BOOST_SPEED_MULT : 1));

  const nextFwdX = -Math.sin(v.heading);
  const nextFwdZ = -Math.cos(v.heading);
  v.vx = nextFwdX * vFwd + Math.cos(v.heading) * vLat;
  v.vz = nextFwdZ * vFwd - Math.sin(v.heading) * vLat;
  v.speed = vFwd;

  if (input.hop && v.grounded) {
    v.vy = Math.max(v.vy, HOP_IMPULSE);
    v.grounded = false;
  }

  const prevSurface = sampleRampSurface(v.x, v.z);
  v.x += v.vx * dt;
  v.z += v.vz * dt;
  clampArenaAndBumpers(v);

  const nextSurface = sampleRampSurface(v.x, v.z);
  if (v.grounded && prevSurface.ramp && !nextSurface.ramp) {
    const launchVy = prevSurface.slopeX * v.vx + prevSurface.slopeZ * v.vz;
    if (launchVy > 1.2) {
      v.vy = Math.max(v.vy, launchVy * 1.12);
      v.grounded = false;
    }
  }

  v.vy -= GRAVITY * dt;
  v.y += v.vy * dt;

  let landedIntensity = 0;
  if (v.y <= nextSurface.height) {
    if (!v.grounded && v.vy < -3.5) {
      landedIntensity = clamp(Math.abs(v.vy) / 14, 0, 1);
    }
    const slopeFollow = nextSurface.slopeX * v.vx + nextSurface.slopeZ * v.vz;
    v.y = nextSurface.height;
    v.vy = Math.max(0, slopeFollow);
    v.grounded = true;
  } else {
    v.grounded = false;
  }

  v.wheelSpin += (vFwd * dt) / 0.36;
  const targetPitch = nextSurface.ramp
    ? -(nextSurface.slopeX * nextFwdX + nextSurface.slopeZ * nextFwdZ) * 0.85
    : clamp(-accel * 0.0032 + (v.grounded ? 0 : -v.vy * 0.018), -0.22, 0.22);
  const targetRoll = clamp(-vLat * 0.032 - steerInput * vFwd * 0.004, -0.2, 0.2);
  v.pitch += (targetPitch - v.pitch) * Math.min(1, dt * 10);
  v.roll += (targetRoll - v.roll) * Math.min(1, dt * 10);

  return landedIntensity;
}

export function stepWorld(state: WorldState, input: DriveInput, rawDt: number): StepEvents {
  const dt = clamp(rawDt, 0, MAX_DT);
  if (dt <= 0) {
    return {
      activeStationId: state.activeStationId,
      enteredStationId: null,
      propImpactIntensity: 0,
      landedIntensity: 0,
    };
  }

  state.elapsed += dt;
  const landedIntensity = stepVehicle(state.vehicle, input, dt);
  const propImpactIntensity = stepProps(state, dt);

  const prevStation = state.activeStationId;
  const nextStation = findStationAt(state.vehicle.x, state.vehicle.z);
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
    propImpactIntensity,
    landedIntensity,
  };
}
