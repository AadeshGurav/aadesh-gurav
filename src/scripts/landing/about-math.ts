/**
 * Geometry specification for the About section's Liquid-Glass Harmonic Core.
 * Reuses the manifold and telemetry builders in `hero-math.ts` with distinct proportions.
 */
import type { ManifoldOptions, RingSpec } from "./hero-math.ts";

export const ABOUT_MANIFOLD_OPTIONS: ManifoldOptions = {
  p: 3,
  q: 5,
  majorRadius: 0.68,
  minorRadius: 0.27,
  tubeWidth: 0.165,
  tubeThickness: 0.105,
  uSegments: 192,
  vSegments: 32,
  twistCycles: 3,
  fluteDepth: 0.16,
};

export const ABOUT_RING_SPECS: readonly RingSpec[] = [
  { radius: 1.28, tilt: [-0.42, 0.28, 0.24], kind: "loop", segments: 128 },
  { radius: 1.42, tilt: [0.54, -0.22, -0.44], kind: "segments", segments: 36, dashRatio: 0.46 },
  { radius: 1.56, tilt: [0.18, 0.48, 0.68], kind: "segments", segments: 8, dashRatio: 0.64 },
];

export const ABOUT_MOTE_COUNT = 96;
export const ABOUT_MOTE_SEED = 2019;
export const ABOUT_BASE_ROTATION: readonly [number, number, number] = [-0.22, 0.42, -0.1];
