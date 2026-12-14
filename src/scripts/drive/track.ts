/**
 * Konkan Coast open-world 1300x1300 flight arena: 24 scenic sky-rings,
 * 18 buoyant sky-targets, coastal landforms, and autonomous patrol channels.
 */

export type LandformKind = "headland" | "sea-arch" | "canyon" | "saddle" | "seastack";

export interface LandformSpec {
  id: string;
  name: string;
  kind: LandformKind;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface SkyRingSeed {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
}

export interface BalloonTargetSeed {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  tone: number;
}

export interface PatrolRouteSeed {
  id: string;
  name: string;
  speed: number;
  waypoints: readonly [number, number][];
}

export const WORLD_HALF = 650;
export const WORLD_HALF_X = WORLD_HALF;
export const WORLD_HALF_Z = WORLD_HALF;
export const WORLD_SIZE = WORLD_HALF * 2;
export const MIN_ALTITUDE = 2.5;
export const MAX_ALTITUDE = 160;
export const SEA_SKIM_HEIGHT = 7.5;

export const START_SPAWN = {
  x: 0,
  y: 28,
  z: 240,
  yaw: 0,
} as const;

export const LANDMARKS: readonly LandformSpec[] = [
  { id: "stack-jaigad-s", name: "Jaigad South Stack", kind: "seastack", x: 104, z: 188, radius: 28, height: 22 },
  { id: "stack-ratnagiri-s", name: "Ratnagiri South Stack", kind: "seastack", x: -108, z: 174, radius: 30, height: 24 },
  { id: "stack-pawas-e", name: "Pawas Sea Stack", kind: "seastack", x: 138, z: -36, radius: 34, height: 28 },
  { id: "stack-malvan-w", name: "Malvan Sea Stack", kind: "seastack", x: -134, z: -72, radius: 32, height: 26 },
  { id: "stack-vijaydurg-e", name: "Vijaydurg North Stack", kind: "seastack", x: 78, z: -196, radius: 28, height: 21 },
  { id: "stack-ambolgad-w", name: "Ambolgad North Stack", kind: "seastack", x: -74, z: -206, radius: 26, height: 20 },
  { id: "cliff-east-south", name: "Bhatye Laterite Cliff", kind: "headland", x: 280, z: 185, radius: 95, height: 52 },
  { id: "cliff-east-mid", name: "Ganpatipule Bluff", kind: "saddle", x: 310, z: -30, radius: 105, height: 64 },
  { id: "cliff-west-south", name: "Vengurla Bluff", kind: "headland", x: -280, z: 165, radius: 95, height: 48 },
  { id: "cliff-west-mid", name: "Devgad Laterite Ridge", kind: "saddle", x: -310, z: -25, radius: 105, height: 62 },
  { id: "spine-sahyadri-n", name: "Sahyadri North Spine", kind: "canyon", x: 0, z: -430, radius: 195, height: 112 },
  { id: "spine-sahyadri-ne", name: "Sahyadri East Saddle", kind: "saddle", x: 340, z: -340, radius: 175, height: 96 },
  { id: "spine-sahyadri-nw", name: "Sahyadri West Saddle", kind: "saddle", x: -340, z: -340, radius: 175, height: 96 },
];

const RING_SEEDS: readonly [string, number, number, number, number][] = [
  ["Bhatye Gate", 0, 28, 170, 8.8],
  ["Jaigad Stack Pass", 104, 38, 188, 8.6],
  ["East Bay Skim", 160, 18, 140, 9.0],
  ["South River Canyon", 240, 58, 96, 8.6],
  ["Bhatye Canyon Saddle", 340, 74, 71, 8.4],
  ["East Cliff Traverse", 360, 82, -25, 8.6],
  ["North River Canyon", 340, 78, -147, 8.6],
  ["Ganpatipule Gorge", 240, 68, -125, 8.6],
  ["Pawas Stack Flyby", 138, 44, -36, 8.6],
  ["Vijaydurg Strait", 78, 36, -196, 8.8],
  ["Sahyadri East Climb", 185, 118, -320, 8.8],
  ["Arabian Crest Apex", 0, 142, -415, 9.2],
  ["Sahyadri West Saddle", -185, 122, -335, 8.8],
  ["Ambolgad Descent", -74, 36, -206, 8.8],
  ["West River Canyon", -240, 68, -125, 8.6],
  ["Devgad Canyon Rim", -340, 76, -147, 8.4],
  ["West Cliff Traverse", -360, 82, -18, 8.6],
  ["Malvan Canyon Gate", -340, 72, 65, 8.4],
  ["Vengurla Canyon Exit", -240, 56, 40, 8.6],
  ["Malvan Stack Pass", -134, 42, -72, 8.6],
  ["Central Sea Skim", -18, 13, 35, 9.2],
  ["Ratnagiri Stack", -108, 40, 174, 8.6],
  ["Southern Bay Sprint", -75, 18, 295, 9.2],
  ["Home Channel Approach", 28, 22, 315, 9.0],
];

function createSkyRings(): SkyRingSeed[] {
  return RING_SEEDS.map(([label, x, y, z, radius], idx) => {
    const [, nx, , nz] = RING_SEEDS[(idx + 1) % RING_SEEDS.length];
    return {
      id: `ring-${String(idx + 1).padStart(2, "0")}`,
      label,
      x,
      y,
      z,
      yaw: Math.atan2(-(nx - x), -(nz - z)),
      radius,
    };
  });
}

export const SKY_RINGS: readonly SkyRingSeed[] = createSkyRings();

const BALLOON_COORDS: readonly [number, number, number, number][] = [
  [18, 24, 210, 3.2],
  [58, 22, 165, 3.4],
  [140, 26, 115, 3.2],
  [285, 68, 82, 3.4],
  [370, 84, 20, 3.4],
  [290, 76, -135, 3.2],
  [165, 48, -95, 3.4],
  [45, 22, -140, 3.2],
  [95, 128, -365, 3.5],
  [-95, 130, -375, 3.5],
  [-155, 58, -165, 3.2],
  [-295, 76, -135, 3.4],
  [-365, 84, -45, 3.2],
  [-285, 68, 52, 3.4],
  [-155, 32, 80, 3.2],
  [-55, 26, 130, 3.4],
  [15, 18, 285, 3.4],
  [-110, 24, 255, 3.2],
];

export const BALLOON_TARGETS: readonly BalloonTargetSeed[] = BALLOON_COORDS.map(
  ([x, y, z, radius], idx) => ({
    id: `buoy-${String(idx + 1).padStart(2, "0")}`,
    x,
    y,
    z,
    radius,
    tone: (idx % 3) / 2,
  }),
);

export const PATROL_ROUTES: readonly PatrolRouteSeed[] = [
  {
    id: "patrol-south-bay",
    name: "Jaigad Cutter",
    speed: 9.5,
    waypoints: [
      [-75, 315],
      [75, 315],
      [95, 245],
      [-85, 250],
    ],
  },
  {
    id: "patrol-central-south",
    name: "Ratnagiri Skiff",
    speed: 10.0,
    waypoints: [
      [25, 215],
      [42, 135],
      [12, 65],
      [-22, 140],
    ],
  },
  {
    id: "patrol-central-mid",
    name: "Malvan Drone",
    speed: 9.2,
    waypoints: [
      [16, 42],
      [24, -45],
      [-14, -108],
      [-30, -20],
    ],
  },
  {
    id: "patrol-north-strait",
    name: "Vijaydurg Sentinel",
    speed: 8.8,
    waypoints: [
      [-12, -135],
      [-38, -220],
      [14, -235],
      [22, -155],
    ],
  },
];
