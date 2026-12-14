/**
 * Shared state and event interfaces for the deterministic drive engine.
 */

import type { PropKind } from "./track.ts";

export interface DriveInput {
  throttle: number;
  steer: number;
  boost: boolean;
  hop: boolean;
}

export interface VehicleState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  grounded: boolean;
  boostEnergy: number;
  isBoosting: boolean;
  isDrifting: boolean;
}

export interface PropState {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  tiltX: number;
  tiltZ: number;
  spin: number;
  radius: number;
  mass: number;
}

export interface WorldState {
  vehicle: VehicleState;
  props: PropState[];
  activeStationId: string | null;
  visitedStations: string[];
  elapsed: number;
  knockCount: number;
}

export interface StepEvents {
  activeStationId: string | null;
  enteredStationId: string | null;
  propImpactIntensity: number;
  landedIntensity: number;
}
