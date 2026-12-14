/**
 * Shared state and event interfaces for the Konkan open-world flight game.
 */

export type TerrainSampler = (x: number, z: number) => number;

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
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  cleared: boolean;
  cooldown: number;
}

export interface BuoyState {
  id: string;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  popped: boolean;
  respawnTimer: number;
  tone: number;
}

export interface PatrolBoatState {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  waypointIndex: number;
  path: Array<{ x: number; z: number }>;
}

export interface WorldState {
  aircraft: AircraftState;
  rings: SkyRingState[];
  buoys: BuoyState[];
  patrolBoats: PatrolBoatState[];
  ringsCleared: number;
  buoysClipped: number;
  elapsed: number;
}

export interface FlightStepEvents {
  ringClearedId: string | null;
  buoyClippedId: string | null;
  combo: number;
  seaSkimming: boolean;
  barrelRollStarted: boolean;
  boostIgnited: boolean;
}
