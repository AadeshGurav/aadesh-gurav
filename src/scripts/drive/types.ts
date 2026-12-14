/**
 * Shared state and event interfaces for the deterministic 3D aircraft flight engine.
 */

export interface FlightInput {
  pitchUp: boolean;
  pitchDown: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  boost: boolean;
  brake: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  /** Analog roll/turn axis in [-1, 1]: -1 = left, +1 = right. */
  stickX: number;
  /** Analog pitch axis in [-1, 1]: -1 = dive (pitch down), +1 = climb (pitch up). */
  stickY: number;
}

export interface AircraftState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Heading in radians: 0 faces -Z (North), +PI/2 faces -X (West). */
  yaw: number;
  /** Nose pitch in radians: > 0 climbs, < 0 dives. */
  pitch: number;
  /** Coordinated bank angle in radians: > 0 banks left, < 0 banks right. */
  roll: number;
  /** Extra 360-degree aileron stunt roll offset in radians. */
  barrelRoll: number;
  barrelRollTimer: number;
  barrelRollDir: -1 | 0 | 1;
  speed: number;
  boostEnergy: number;
  isBoosting: boolean;
  airbraking: boolean;
  seaSkimming: boolean;
  combo: number;
  comboTimer: number;
}

export interface SkyRingState {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  cleared: boolean;
  cooldown: number;
}

export interface WorldState {
  aircraft: AircraftState;
  rings: SkyRingState[];
  activeStationId: string | null;
  visitedStations: string[];
  ringsCleared: number;
  elapsed: number;
}

export interface FlightStepEvents {
  activeStationId: string | null;
  enteredStationId: string | null;
  ringClearedId: string | null;
  combo: number;
  seaSkimming: boolean;
  barrelRollStarted: boolean;
}
