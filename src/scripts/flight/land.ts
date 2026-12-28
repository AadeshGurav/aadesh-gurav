/**
 * Land and sea in one draw call: nested grids that follow the camera (geometry clipmaps), shaped by the
 * real height map in the vertex shader and coloured by the satellite photo plus close-up ground detail.
 * Sea and land share one surface, so the coastline can never flicker between two meshes.
 */

import {
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Color,
  DataArrayTexture,
  DataTexture,
  DataUtils,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  NoColorSpace,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { EDGE_BLEND, type HeightGrid, type MapData } from "./map-data.ts";
import type { FlightSky } from "./sky.ts";
import { LAND_FRAG, LAND_VERT } from "./land-shader.ts";

export interface LandQuality {
  /** Cells across each ring; must divide by 4. */
  ringCells: number;
  /** Smallest cell in metres. */
  cell: number;
  anisotropy: number;
  /** Trees stand on a square grid around the camera: how many each way, and how many metres apart. */
  treesAcross: number;
  treeSpacing: number;
  /** Leaves out the costliest blending, for phones. */
  lite: boolean;
}

const LEVELS = 9;

/** Rings of cells: level 0 is a full square, each later level has a hole where the finer one sits. */
export function buildClipmap(ringCells: number, levels = LEVELS): BufferGeometry {
  const half = ringCells / 2;
  const side = ringCells + 1;
  const positions = new Float32Array(side * side * levels * 3);
  const index: number[] = [];
  for (let level = 0; level < levels; level++) {
    const base = level * side * side;
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) positions.set([i - half, level, j - half], (base + j * side + i) * 3);
    }
    // The finer square can sit 0 or 1 of our cells off-centre, so the hole is one cell short on that side.
    const from = -ringCells / 4 + 1;
    const to = ringCells / 4;
    for (let j = 0; j < ringCells; j++) {
      for (let i = 0; i < ringCells; i++) {
        const x = i - half;
        const z = j - half;
        if (level > 0 && x >= from && x < to && z >= from && z < to) continue;
        const a = base + j * side + i;
        index.push(a, a + side, a + side + 1, a, a + side + 1, a + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  return geometry;
}

function heightTexture(grid: HeightGrid): DataTexture {
  const half = new Uint16Array(grid.data.length);
  for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(grid.data[i]);
  const tex = new DataTexture(half, grid.px, grid.px, RedFormat, HalfFloatType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Slope direction in red and green, how hollow the ground is in blue. */
function slopeTexture(grid: HeightGrid, anisotropy: number): DataTexture {
  const { px, data, size } = grid;
  const metres = size / px;
  const out = new Uint8Array(px * px * 4);
  for (let z = 0; z < px; z++) {
    const up = z ? -px : 0;
    const down = z < px - 1 ? px : 0;
    for (let x = 0; x < px; x++) {
      const i = z * px + x;
      const l = data[x ? i - 1 : i];
      const r = data[x < px - 1 ? i + 1 : i];
      const n = data[i + up];
      const s = data[i + down];
      const gx = (l - r) / (2 * metres);
      const gz = (n - s) / (2 * metres);
      const len = Math.hypot(gx, 1, gz);
      const hollow = (l + r + n + s) / 4 - data[i];
      out[i * 4] = 127.5 + (gx / len) * 127.5;
      out[i * 4 + 1] = 127.5 + (gz / len) * 127.5;
      out[i * 4 + 2] = Math.max(0, Math.min(255, 128 + (hollow / metres) * 700));
      out[i * 4 + 3] = 255;
    }
  }
  const tex = new DataTexture(out, px, px, RGBAFormat, UnsignedByteType);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** A tile of overlapping swell, stored as slopes. Whole wave counts across the tile keep it seamless. */
function waveTexture(anisotropy: number): DataTexture {
  const px = 256;
  const out = new Uint8Array(px * px * 4);
  let seed = 41;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const waves = Array.from({ length: 34 }, () => {
    const reach = 2 + random() ** 1.6 * 22;
    const angle = (random() - 0.5) * 2.3 + 0.5;
    const kx = Math.round(Math.cos(angle) * reach);
    const kz = Math.round(Math.sin(angle) * reach);
    return { kx, kz, phase: random() * 6.283, slope: 0.9 / Math.sqrt(1 + Math.hypot(kx, kz)) / 3.2 };
  });
  for (let z = 0; z < px; z++) {
    for (let x = 0; x < px; x++) {
      let sx = 0;
      let sz = 0;
      for (const w of waves) {
        const c = Math.cos(((x * w.kx + z * w.kz) / px) * 6.283185 + w.phase) * w.slope;
        const k = Math.hypot(w.kx, w.kz) || 1;
        sx += (c * w.kx) / k;
        sz += (c * w.kz) / k;
      }
      const i = (z * px + x) * 4;
      out[i] = Math.max(0, Math.min(255, 127.5 + sx * 90));
      out[i + 1] = Math.max(0, Math.min(255, 127.5 + sz * 90));
      out[i + 3] = 255;
    }
  }
  const tex = new DataTexture(out, px, px, RGBAFormat, UnsignedByteType);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

const TILE = 512;

/** Cuts a stacked picture into layers. With `grey`, three pictures side by side become one layer's red, green and blue. */
function tileLayers(image: ImageBitmap, anisotropy: number, grey: boolean): DataArrayTexture {
  const { width, height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0);
  image.close();
  const from = pen.getImageData(0, 0, width, height).data;
  const layers = height / TILE;
  canvas.width = canvas.height = 0;
  let out = new Uint8Array(from.buffer);
  if (grey) {
    out = new Uint8Array(TILE * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < TILE; x++) {
        const i = (y * TILE + x) * 4;
        for (let k = 0; k < 3; k++) out[i + k] = from[(y * width + x + k * TILE) * 4];
        out[i + 3] = 255;
      }
    }
  }
  const tex = new DataArrayTexture(out, TILE, TILE, layers);
  tex.format = RGBAFormat;
  tex.colorSpace = grey ? NoColorSpace : SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function photoTexture(image: ImageBitmap, anisotropy: number, srgb = true): Texture {
  const tex = new Texture(image);
  tex.flipY = false;
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  // The graphics card has its own copy now. Phones run short of memory and reload the page when these stay.
  tex.onUpdate = () => image.close();
  return tex;
}

export interface Land {
  mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** Shared with trees and buildings so everything sits on the same ground. */
  uniforms: ShaderMaterial["uniforms"];
  update(eye: Vector3): void;
  dispose(): void;
}

export function createLand(map: MapData, sky: FlightSky, quality: LandQuality): Land {
  const { runway } = map.info;
  const along = new Vector2(runway.b[0] - runway.a[0], runway.b[1] - runway.a[1]);
  const length = along.length();
  along.normalize();
  const aniso = quality.anisotropy;

  const uniforms: ShaderMaterial["uniforms"] = {
    uEye: { value: new Vector3() },
    ...sky.air,
    uCell: { value: quality.cell },
    uHalf: { value: quality.ringCells / 2 },
    uNearSize: { value: map.near.size },
    uFarSize: { value: map.far.size },
    uNearHeight: { value: heightTexture(map.near) },
    uFarHeight: { value: heightTexture(map.far) },
    uNearSlope: { value: slopeTexture(map.near, aniso) },
    uFarSlope: { value: slopeTexture(map.far, aniso) },
    uNearPhoto: { value: photoTexture(map.nearPhoto, aniso) },
    uFarPhoto: { value: photoTexture(map.farPhoto, aniso) },
    uShore: { value: photoTexture(map.shore, 1, false) },
    uShoreRange: { value: map.info.shoreRange },
    uScan: { value: tileLayers(map.scanColor, aniso, false) },
    uRelief: { value: tileLayers(map.scanRelief, aniso, true) },
    uSpacing: { value: quality.treeSpacing },
    uReach: { value: (quality.treesAcross / 2 - 1) * quality.treeSpacing },
    uClose: { value: 0 }, // set by grove.ts: nearer trees than this are built leaf by leaf
    uWaves: { value: waveTexture(aniso) },
    uRunway: { value: new Vector4(runway.a[0], runway.a[1], along.x, along.y) },
    uRunwaySize: { value: new Vector2(length, runway.width) },
    // Filled in by town.ts and hills.ts.
    uPlanAll: { value: null },
    uPlan: { value: null },
    uPlanFrame: { value: new Vector4() },
    uHills: { value: null },
    // Filled in by shade.ts and sky.ts: shadows of near things, and of the jet.
    uShade: { value: null },
    uShadeNear: { value: new Matrix4() },
    uShadeWide: { value: new Matrix4() },
    uShadeTexel: { value: 1 },
    uShadeTrees: { value: 0 }, // 1 while grove.ts has real trees standing around the camera
    uJet: { value: new Vector3() },
    uWash: { value: 0 }, // speed of the air the wing throws down, m/s
    uJetNose: { value: new Vector2(0, -1) },
    uDeep: { value: new Color(0.009, 0.056, 0.072) },
    uShallow: { value: new Color(0.085, 0.2, 0.165) },
  };

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms,
    vertexShader: LAND_VERT,
    fragmentShader: LAND_FRAG,
    defines: { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1), JET_TAPS: quality.lite ? 9 : 16, ...(quality.lite && { LITE: 1 }) },
  });
  const mesh = new Mesh(buildClipmap(quality.ringCells), material);
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms,
    update(eye) {
      uniforms.uEye.value.copy(eye);
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      for (const { value } of Object.values(uniforms)) {
        if (value instanceof Texture && uniforms.uSky.value !== value && uniforms.uJetShade.value !== value) value.dispose();
      }
    },
  };
}
