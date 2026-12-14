/**
 * Continuous multi-LOD Konkan coastal open-world terrain generator.
 * Synthesizes domain-warped ridged multifractal mountains, terraced laterite
 * cliffs, carved river canyons, and chunked LOD meshes simplified via meshoptimizer.
 */

import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import {
  type BufferGeometry,
  Color,
  Group,
  LOD,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import { createTerrainPbrMaps, disposePbrTextureSet, type TerrainPbrMaps } from "./pbr-textures.ts";
import { buildTerrainGridGeometry, simplifyTerrainGeometry } from "./terrain-geometry.ts";
import { clamp, fbm2, lerp, ridgedMultifractal, smoothstep } from "./terrain-noise.ts";

export const TERRAIN_WORLD_SIZE = 1400;
export const WATER_LEVEL = 0;
export const TERRAIN_GRID_RES = 160;
export const TERRAIN_CHUNK_DIVISIONS = 4;

export interface TerrainMeshBundle {
  group: Group;
  chunks: LOD[];
  highDetailGeometry: BufferGeometry;
  collisionGeometry: BufferGeometry;
  material: MeshStandardMaterial;
  textures: TerrainPbrMaps;
  stats: {
    highTriangles: number;
    collisionTriangles: number;
    chunkCount: number;
  };
  dispose(): void;
}

const C_SEABED = new Color().setHex(0x07141c, SRGBColorSpace);
const C_SHOAL = new Color().setHex(0x2d3336, SRGBColorSpace);
const C_LATERITE_DARK = new Color().setHex(0x9b4f32, SRGBColorSpace);
const C_LATERITE_WARM = new Color().setHex(0xc96a42, SRGBColorSpace);
const C_SCRUB = new Color().setHex(0x243b34, SRGBColorSpace);
const C_BASALT = new Color().setHex(0x54626a, SRGBColorSpace);
const C_MIST_PEAK = new Color().setHex(0x9eaab0, SRGBColorSpace);

const SEA_STACKS: readonly [number, number, number, number][] = [
  [104, 188, 28, 22],
  [-108, 174, 30, 24],
  [138, -36, 34, 28],
  [-134, -72, 32, 26],
  [78, -196, 28, 21],
  [-74, -206, 26, 20],
];

function terraceHeight(h: number, step: number): number {
  if (h <= 0) return h;
  const idx = Math.floor(h / step);
  const frac = (h - idx * step) / step;
  return (idx + smoothstep(0.18, 0.85, frac) * 0.88) * step;
}

/** Deterministic Konkan terrain heightfield function in meters (`y = 0` is sea level). */
export function sampleTerrainHeight(x: number, z: number): number {
  const warpX = (fbm2(x * 0.0026 + 4.1, z * 0.0026 - 1.7, 3) - 0.5) * 86;
  const warpZ = (fbm2(x * 0.0026 - 9.3, z * 0.0026 + 6.4, 3) - 0.5) * 86;
  const wx = x + warpX;
  const wz = z + warpZ;

  const ridge = ridgedMultifractal(wx * 0.0023, wz * 0.0023, 4);
  const rolling = fbm2(wx * 0.0038 + 11.2, wz * 0.0038 - 5.8, 4);

  // Meandering central Arabian Sea channel framing spawn at (0, 32, 260)
  const channelCenter = Math.sin(z * 0.0055) * 38;
  const channelDist = Math.abs(x - channelCenter);
  const inCorridor = 1 - smoothstep(310, 440, Math.abs(z - 40));
  const channelMask =
    smoothstep(68, 152, channelDist) * (1 - inCorridor * 0.15) + (1 - inCorridor);
  const r = Math.hypot(x, z);
  const southSeaMask =
    1 - smoothstep(235, 395, z) * (1 - smoothstep(140, 340, Math.abs(x)));
  const outerRimMask = smoothstep(195, 510, r);
  const northSpineMask = smoothstep(-160, -470, z);

  // Carved East-West Konkan river canyons
  const canyonSouth = Math.abs(z - (68 + Math.sin(x * 0.009) * 34));
  const canyonNorth = Math.abs(z - (-112 + Math.cos(x * 0.008) * 38));
  const canyonCarve =
    (1 - smoothstep(16, 48, canyonSouth)) * 0.68 +
    (1 - smoothstep(16, 46, canyonNorth)) * 0.65;

  const headlandBoost = smoothstep(130, 320, Math.abs(x)) * 46;
  const peakMass = (outerRimMask * 56 + northSpineMask * 68 + headlandBoost) * (0.38 + ridge * 0.92);
  const coastalPlatform = rolling * 26 * smoothstep(105, 225, channelDist);

  let elevation = (peakMass + coastalPlatform) * clamp(channelMask, 0, 1) * southSeaMask;
  elevation *= clamp(1 - canyonCarve, 0.12, 1);

  const cliffBlend = 1 - smoothstep(48, 92, elevation);
  elevation = lerp(elevation, terraceHeight(elevation, 11.5), cliffBlend * 0.72);

  const seabed = -15.5 + rolling * 7.5 + (1 - smoothstep(0, 75, channelDist)) * -1.8;
  let height = lerp(seabed, elevation, smoothstep(0.08, 0.42, channelMask * southSeaMask));

  for (const [sx, sz, sr, sh] of SEA_STACKS) {
    const d = Math.hypot(x - sx, z - sz);
    if (d < sr * 1.4) {
      const profile = Math.pow(1 - smoothstep(0, sr, d), 1.35);
      height = Math.max(height, profile * (sh + ridge * 10) - (1 - profile) * 4);
    }
  }
  return clamp(height, -16, 135);
}

/** Computes surface normal via central finite difference over `sampleTerrainHeight`. */
export function sampleTerrainNormal(x: number, z: number, target = new Vector3()): Vector3 {
  const eps = 2.0;
  const hL = sampleTerrainHeight(x - eps, z);
  const hR = sampleTerrainHeight(x + eps, z);
  const hD = sampleTerrainHeight(x, z - eps);
  const hU = sampleTerrainHeight(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

/** Returns Konkan PBR vertex color blending seabed, basalt shoals, laterite strata, scrub, and peaks. */
export function sampleTerrainBiome(x: number, z: number, height: number, slope: number, target = new Color()): Color {
  const strataBand = Math.sin(height * 0.42 + fbm2(x * 0.02, z * 0.02, 2) * 2.4) * 0.5 + 0.5;
  if (height < -1.5) return target.copy(C_SEABED).lerp(C_SHOAL, smoothstep(-10, -1.5, height));
  if (height < 3.5) return target.copy(C_SHOAL).lerp(C_LATERITE_DARK, smoothstep(-1.5, 3.5, height) * 0.55);

  const laterite = target.copy(C_LATERITE_DARK).lerp(C_LATERITE_WARM, strataBand);
  const steepness = smoothstep(0.24, 0.66, slope);
  const scrubFactor = (1 - steepness) * (1 - smoothstep(42, 74, height));
  laterite.lerp(C_SCRUB, scrubFactor * 0.98);

  const highRock = smoothstep(56, 92, height);
  if (highRock > 0) {
    const peakCol = C_BASALT.clone().lerp(C_MIST_PEAK, smoothstep(88, 126, height));
    laterite.lerp(peakCol, highRock);
  }
  return laterite;
}

/** Builds row-major Float32Array `[z * N + x]` over `[-worldSize/2, +worldSize/2]` for Jolt HeightFieldShape. */
export function buildTerrainHeightfield(samplesPerSide = TERRAIN_GRID_RES + 1, worldSize = TERRAIN_WORLD_SIZE): Float32Array {
  const field = new Float32Array(samplesPerSide * samplesPerSide);
  const half = worldSize * 0.5;
  const denom = Math.max(1, samplesPerSide - 1);
  for (let zi = 0; zi < samplesPerSide; zi++) {
    const z = -half + (zi / denom) * worldSize;
    for (let xi = 0; xi < samplesPerSide; xi++) {
      field[zi * samplesPerSide + xi] = sampleTerrainHeight(-half + (xi / denom) * worldSize, z);
    }
  }
  return field;
}

/**
 * Builds a multi-LOD Konkan terrain mesh group with procedural PBR rock maps
 * and MeshoptSimplifier-reduced LOD tiers & collision mesh.
 */
export async function buildTerrainMeshBundle(
  colors: ThreeDriveColors,
  maxAnisotropy = 8,
): Promise<TerrainMeshBundle> {
  await MeshoptSimplifier.ready;

  const textures = createTerrainPbrMaps(maxAnisotropy);
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    map: textures.detailAlbedoMap,
    normalMap: textures.rockNormalMap,
    normalScale: new Vector2(1.2, 1.2),
    roughnessMap: textures.rockRoughnessMap,
    roughness: 0.96,
    metalness: 0.04,
    vertexColors: true,
  });

  const samplers = { sampleHeight: sampleTerrainHeight, sampleNormal: sampleTerrainNormal, sampleBiome: sampleTerrainBiome };
  const half = TERRAIN_WORLD_SIZE * 0.5;
  const highDetailGeometry = buildTerrainGridGeometry(
    -half, half, -half, half, TERRAIN_GRID_RES, TERRAIN_GRID_RES, 0, 0, colors.deepSea, samplers,
  );
  const collisionGeometry = simplifyTerrainGeometry(highDetailGeometry, 0.3, 0.025);

  const group = new Group();
  const chunks: LOD[] = [];
  const chunkGeos: BufferGeometry[] = [];
  const chunkSize = TERRAIN_WORLD_SIZE / TERRAIN_CHUNK_DIVISIONS;
  const chunkSegs = Math.floor(TERRAIN_GRID_RES / TERRAIN_CHUNK_DIVISIONS);

  for (let cz = 0; cz < TERRAIN_CHUNK_DIVISIONS; cz++) {
    for (let cx = 0; cx < TERRAIN_CHUNK_DIVISIONS; cx++) {
      const minX = -half + cx * chunkSize;
      const minZ = -half + cz * chunkSize;
      const centerX = minX + chunkSize * 0.5;
      const centerZ = minZ + chunkSize * 0.5;

      const lod0 = buildTerrainGridGeometry(
        minX, minX + chunkSize, minZ, minZ + chunkSize, chunkSegs, chunkSegs, centerX, centerZ, colors.deepSea, samplers,
      );
      const lod1 = simplifyTerrainGeometry(lod0, 0.36, 0.015);
      const lod2 = simplifyTerrainGeometry(lod0, 0.14, 0.045);
      chunkGeos.push(lod0, lod1, lod2);

      const lod = new LOD();
      lod.position.set(centerX, 0, centerZ);
      lod.addLevel(new Mesh(lod0, material), 0);
      lod.addLevel(new Mesh(lod1, material), 360);
      lod.addLevel(new Mesh(lod2, material), 680);
      chunks.push(lod);
      group.add(lod);
    }
  }

  return {
    group,
    chunks,
    highDetailGeometry,
    collisionGeometry,
    material,
    textures,
    stats: {
      highTriangles: (highDetailGeometry.getIndex()?.count ?? 0) / 3,
      collisionTriangles: (collisionGeometry.getIndex()?.count ?? 0) / 3,
      chunkCount: chunks.length,
    },
    dispose() {
      highDetailGeometry.dispose();
      collisionGeometry.dispose();
      for (const geo of chunkGeos) geo.dispose();
      material.dispose();
      disposePbrTextureSet(textures);
    },
  };
}
