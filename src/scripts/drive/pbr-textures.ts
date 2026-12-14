/**
 * Material-Maker-inspired procedural tileable PBR texture synthesizer.
 * Generates seamless tangent-space normal, roughness, metalness, AO, and detail
 * albedo DataTextures using periodic 2D FBM, Voronoi cellular noise, and Sobel filters.
 */

import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from "three";
import {
  clamp01,
  hash2i,
  tileableFbm,
  tileableValueNoise,
  tileableVoronoiEdge,
  wrapMod,
} from "./terrain-noise.ts";

export interface TerrainPbrMaps {
  rockNormalMap: DataTexture;
  rockRoughnessMap: DataTexture;
  detailAlbedoMap: DataTexture;
}

export interface AircraftPbrMaps {
  map: DataTexture;
  normalMap: DataTexture;
  roughnessMap: DataTexture;
  metalnessMap: DataTexture;
  aoMap: DataTexture;
}

export type PbrTextureSet =
  | TerrainPbrMaps
  | AircraftPbrMaps
  | Record<string, Texture | null | undefined>;

const TEXTURE_SIZE = 256;

function writeGrayRgba(buf: Uint8Array, idx: number, value01: number): void {
  const byte = Math.round(clamp01(value01) * 255);
  buf[idx] = byte;
  buf[idx + 1] = byte;
  buf[idx + 2] = byte;
  buf[idx + 3] = 255;
}

function buildDataTexture(
  data: Uint8Array,
  size: number,
  srgb: boolean,
  maxAnisotropy: number,
): DataTexture {
  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(16, maxAnisotropy));
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightFieldToNormalRgba(
  heights: Float32Array,
  size: number,
  strength: number,
): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) =>
    heights[wrapMod(y, size) * size + wrapMod(x, size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);

      const idx = (y * size + x) * 4;
      out[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  return out;
}

/**
 * Generates seamless basalt/laterite rock PBR maps:
 * strata-faceted normal map, mineral matte-granular roughness map, and cavity albedo detail.
 */
export function createTerrainPbrMaps(maxAnisotropy = 8): TerrainPbrMaps {
  const size = TEXTURE_SIZE;
  const total = size * size;
  const heights = new Float32Array(total);
  const roughData = new Uint8Array(total * 4);
  const albedoData = new Uint8Array(total * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = tileableFbm(u, v, 4, 3, 17);
      const strata = Math.sin((v * 5 + warp * 0.75) * Math.PI * 2) * 0.5 + 0.5;
      const ridged = tileableFbm(u + warp * 0.08, v, 6, 4, 41, true);
      const cell = tileableVoronoiEdge(u, v, 10, 83);
      const microPit = tileableFbm(u, v, 24, 3, 131);

      // Sharp terraced basalt facets + pitted laterite pores
      const facet = Math.min(1, cell.edge * 1.15) * (0.65 + 0.35 * cell.id);
      const pit = microPit < 0.34 ? (0.34 - microPit) * 1.4 : 0;
      const h = clamp01(ridged * 0.44 + strata * 0.24 + facet * 0.32 - pit * 0.28);
      heights[y * size + x] = h;

      // High mineral roughness (0.74 - 0.99) prevents plastic specular highlights
      const rough = 0.74 + (1 - h) * 0.16 + pit * 0.22 + (1 - cell.edge) * 0.08;
      const idx = (y * size + x) * 4;
      writeGrayRgba(roughData, idx, rough);

      const grain = 0.79 + h * 0.18 - pit * 0.14;
      const mossSpeck = microPit > 0.72 && strata > 0.45 ? 0.04 : 0;
      albedoData[idx] = Math.round(clamp01(grain - mossSpeck * 0.6) * 255);
      albedoData[idx + 1] = Math.round(clamp01(grain + mossSpeck * 0.5) * 255);
      albedoData[idx + 2] = Math.round(clamp01(grain - 0.02) * 255);
      albedoData[idx + 3] = 255;
    }
  }

  return {
    rockNormalMap: buildDataTexture(heightFieldToNormalRgba(heights, size, 2.75), size, false, maxAnisotropy),
    rockRoughnessMap: buildDataTexture(roughData, size, false, maxAnisotropy),
    detailAlbedoMap: buildDataTexture(albedoData, size, true, maxAnisotropy),
  };
}

/**
 * Generates a seamless tileable Arabian Sea ripple normal map for crisp water reflections.
 */
export function createOceanNormalMap(maxAnisotropy = 8): DataTexture {
  const size = TEXTURE_SIZE;
  const heights = new Float32Array(size * size);
  const tau = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const swellA = Math.sin((u * 3 + v * 2) * tau) * 0.34;
      const swellB = Math.cos((u * 2 - v * 5) * tau + 0.7) * 0.26;
      const chop = tileableFbm(u, v, 8, 4, 211, true) * 0.45;
      const micro = tileableFbm(u, v, 20, 2, 307) * 0.18;
      heights[y * size + x] = clamp01(0.5 + (swellA + swellB) * 0.35 + (chop + micro - 0.31) * 0.7);
    }
  }

  return buildDataTexture(heightFieldToNormalRgba(heights, size, 1.9), size, false, maxAnisotropy);
}

/**
 * Generates brushed aerospace titanium/composite PBR maps with precision panel seams and rivets.
 */
export function createAircraftPbrMaps(maxAnisotropy = 8): AircraftPbrMaps {
  const size = TEXTURE_SIZE;
  const total = size * size;
  const heights = new Float32Array(total);
  const mapData = new Uint8Array(total * 4);
  const roughData = new Uint8Array(total * 4);
  const metalData = new Uint8Array(total * 4);
  const aoData = new Uint8Array(total * 4);

  const panelsX = 6;
  const panelsY = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const py = (v * panelsY) % 1;
    const panelRow = Math.floor(v * panelsY);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const px = (u * panelsX) % 1;
      const panelCol = Math.floor(u * panelsX);
      const panelTint = (hash2i(panelCol, panelRow, 409) - 0.5) * 0.06;

      // Anisotropic brushed metal grain along fuselage axis
      const brush =
        tileableValueNoise(u, (v * 8) % 1, 16, 503) * 0.65 +
        tileableValueNoise(u, (v * 32) % 1, 8, 521) * 0.35;
      const edgeDist = Math.min(px, 1 - px, py, 1 - py);
      const seam = edgeDist < 0.028 ? 1 - edgeDist / 0.028 : 0;

      const nearBorder = edgeDist >= 0.055 && edgeDist <= 0.105;
      const rivetSpacing = 1 / 6;
      const rivetDist = Math.hypot(
        ((px % rivetSpacing) / rivetSpacing) - 0.5,
        ((py % rivetSpacing) / rivetSpacing) - 0.5,
      );
      const rivet = nearBorder && rivetDist < 0.24 ? 1 - rivetDist / 0.24 : 0;

      heights[y * size + x] = clamp01(0.55 + (brush - 0.5) * 0.14 - seam * 0.45 + rivet * 0.26);

      const idx = (y * size + x) * 4;
      const albedo = clamp01(0.93 + panelTint + (brush - 0.5) * 0.06 - seam * 0.24 - rivet * 0.07);
      writeGrayRgba(mapData, idx, albedo);
      mapData[idx + 2] = Math.round(clamp01(albedo + 0.01) * 255);

      writeGrayRgba(roughData, idx, 0.29 + (brush - 0.5) * 0.1 + seam * 0.38 + rivet * 0.14);
      writeGrayRgba(metalData, idx, 0.88 - seam * 0.48 - rivet * 0.12);
      writeGrayRgba(aoData, idx, 1 - seam * 0.38 - rivet * 0.16);
    }
  }

  return {
    map: buildDataTexture(mapData, size, true, maxAnisotropy),
    normalMap: buildDataTexture(heightFieldToNormalRgba(heights, size, 2.2), size, false, maxAnisotropy),
    roughnessMap: buildDataTexture(roughData, size, false, maxAnisotropy),
    metalnessMap: buildDataTexture(metalData, size, false, maxAnisotropy),
    aoMap: buildDataTexture(aoData, size, false, maxAnisotropy),
  };
}

/** Disposes every Texture inside a generated PBR texture set. */
export function disposePbrTextureSet(set: PbrTextureSet): void {
  for (const tex of Object.values(set)) {
    if (tex && typeof (tex as Texture).dispose === "function") {
      (tex as Texture).dispose();
    }
  }
}
