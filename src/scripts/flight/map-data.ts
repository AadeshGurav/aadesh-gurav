/**
 * Loads the real Ratnagiri map (built by tools/ratnagiri-map) and answers "how high is the ground here?".
 * Metres everywhere: +x east, +z south, y up, origin at the map centre.
 */

import { unpackTown, type Town } from "./town-data.ts";

export interface HeightGrid {
  size: number;
  px: number;
  data: Float32Array;
}

export interface MapInfo {
  near: { size: number; px: number; step: number };
  far: { size: number; px: number; step: number };
  shoreRange: number;
  center: { lon: number; lat: number };
  runway: { a: [number, number]; b: [number, number]; ya: number; yb: number; width: number };
}

export interface MapData {
  info: MapInfo;
  near: HeightGrid;
  far: HeightGrid;
  nearPhoto: ImageBitmap;
  farPhoto: ImageBitmap;
  shore: ImageBitmap;
  /** Where the beaches are, 0 to 255: the blue of the shore picture, kept where the code can read it. */
  sand: { px: number; data: Uint8Array };
  /** Seven scanned ground tiles stacked: laterite, grass, rock, sand, asphalt, forest from above, stones. Then leaves, a laterite wall and plaster. */
  scanColor: ImageBitmap;
  /** The same tiles in grey, side by side: slope east, slope south, height. */
  scanRelief: ImageBitmap;
  /** Trees photographed from 8 sides and 3 heights, and which way each leaf faces. */
  trees: ImageBitmap;
  treesFacing: ImageBitmap;
  /** Leafy twigs, palm fronds, a grass tuft and bark, for the trees close by. */
  twigs: ImageBitmap;
  town: Town;
}

/** Undoes `pack_heights` in bake.py: two byte planes of zigzag leftovers from a left + up - corner guess. */
export function unpackHeights(bytes: Uint8Array, px: number, step: number): Float32Array {
  const count = px * px;
  if (bytes.length !== count * 2) throw new Error(`Height file is ${bytes.length} bytes, expected ${count * 2}`);
  const q = new Int32Array(count);
  const out = new Float32Array(count);
  for (let z = 0, i = 0; z < px; z++) {
    for (let x = 0; x < px; x++, i++) {
      const stored = bytes[i] | (bytes[count + i] << 8);
      const left = x ? q[i - 1] : 0;
      const up = z ? q[i - px] : 0;
      const corner = x && z ? q[i - px - 1] : 0;
      q[i] = ((stored >>> 1) ^ -(stored & 1)) + left + up - corner;
      out[i] = q[i] * step;
    }
  }
  return out;
}

export function sampleGrid(grid: HeightGrid, x: number, z: number): number {
  const { px, size, data } = grid;
  const u = Math.min(px - 1, Math.max(0, ((x + size / 2) / size) * px - 0.5));
  const v = Math.min(px - 1, Math.max(0, ((z + size / 2) / size) * px - 0.5));
  const ix = Math.min(px - 2, Math.floor(u));
  const iz = Math.min(px - 2, Math.floor(v));
  const fx = u - ix;
  const fz = v - iz;
  const i = iz * px + ix;
  const top = data[i] + (data[i + 1] - data[i]) * fx;
  const low = data[i + px] + (data[i + px + 1] - data[i + px]) * fx;
  return top + (low - top) * fz;
}

/** Width of the strip at the near map's edge where it blends into the coarse map. land.ts blends the same way. */
export const EDGE_BLEND = [700, 60] as const;

/** Ground height at a point: the sharp map near Ratnagiri, the coarse one beyond it, blended at the edge. */
export function groundHeight(map: Pick<MapData, "near" | "far">, x: number, z: number): number {
  const toEdge = map.near.size / 2 - Math.max(Math.abs(x), Math.abs(z));
  if (toEdge >= EDGE_BLEND[0]) return sampleGrid(map.near, x, z);
  if (toEdge <= EDGE_BLEND[1]) return sampleGrid(map.far, x, z);
  const t = (EDGE_BLEND[0] - toEdge) / (EDGE_BLEND[0] - EDGE_BLEND[1]);
  const near = sampleGrid(map.near, x, z);
  return near + (sampleGrid(map.far, x, z) - near) * t * t * (3 - 2 * t);
}

/**
 * The survey's heights come in half-metre steps, which on a runway would leave a wheel in the air. The strip is made
 * the even slope it really is, easing into the land around it.
 */
export function levelRunway({ size, px, data }: HeightGrid, { a, b, ya, yb, width }: MapInfo["runway"]): void {
  const cell = size / px;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const flat = width / 2 + cell * 1.5;
  const ease = 90;
  const rows = [Math.min(a[1], b[1]), Math.max(a[1], b[1])].map((z, i) => Math.round((z + size / 2) / cell) + (i ? 12 : -12));
  const columns = [Math.min(a[0], b[0]), Math.max(a[0], b[0])].map((x, i) => Math.round((x + size / 2) / cell) + (i ? 12 : -12));
  for (let row = rows[0]; row <= rows[1]; row++) {
    for (let column = columns[0]; column <= columns[1]; column++) {
      const dx = (column + 0.5) * cell - size / 2 - a[0];
      const dz = (row + 0.5) * cell - size / 2 - a[1];
      const along = dx * ux + dz * uz;
      const beyond = Math.max(0, -along - 60, along - long - 60);
      const off = Math.hypot(Math.max(0, Math.abs(dx * uz - dz * ux) - flat), beyond) / ease;
      if (off >= 1) continue;
      const i = row * px + column;
      const even = ya + (yb - ya) * (along / long);
      data[i] = even + (data[i] - even) * off * off * (3 - 2 * off);
    }
  }
}

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

async function fetchPacked(url: string): Promise<Uint8Array> {
  const res = await fetchOk(url);
  const raw = res.body!.pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(raw).arrayBuffer());
}

const fetchHeights = async (url: string, px: number, step: number) => unpackHeights(await fetchPacked(url), px, step);

async function fetchBitmap(url: string, maxPx: number): Promise<ImageBitmap> {
  const blob = await (await fetchOk(url)).blob();
  const image = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  if (image.width <= maxPx) return image;
  const small = await createImageBitmap(image, { resizeWidth: maxPx, resizeHeight: maxPx, resizeQuality: "high" });
  image.close();
  return small;
}

function readSand(shore: ImageBitmap): MapData["sand"] {
  const px = shore.width;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(shore, 0, 0);
  const { data } = pen.getImageData(0, 0, px, px);
  canvas.width = 0; // phones free the memory sooner this way
  return { px, data: Uint8Array.from({ length: px * px }, (_, i) => data[i * 4 + 2]) };
}

/** True on a sandy beach, from the dry sand down to where the waves break. */
export function onSand({ info, sand: { px, data } }: Pick<MapData, "info" | "sand">, x: number, z: number): boolean {
  const u = (x / info.near.size + 0.5) * px - 0.5;
  const v = (z / info.near.size + 0.5) * px - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  if (i < 0 || j < 0 || i >= px - 1 || j >= px - 1) return false;
  const at = j * px + i;
  const top = data[at] + (data[at + 1] - data[at]) * (u - i);
  const low = data[at + px] + (data[at + px + 1] - data[at + px]) * (u - i);
  return top + (low - top) * (v - j) > 90;
}

export async function loadMap(base: string, maxPhotoPx: number, onProgress?: (done: number) => void): Promise<MapData> {
  const info: MapInfo = await (await fetchOk(`${base}map.json`)).json();
  let done = 0;
  const track = <T>(job: Promise<T>) => job.then((value) => (onProgress?.(++done / 11), value));
  const [near, far, nearPhoto, farPhoto, shore, scanColor, scanRelief, trees, treesFacing, twigs, town] = await Promise.all([
    track(fetchHeights(`${base}near.bin`, info.near.px, info.near.step)),
    track(fetchHeights(`${base}far.bin`, info.far.px, info.far.step)),
    track(fetchBitmap(`${base}near.webp`, maxPhotoPx)),
    track(fetchBitmap(`${base}far.webp`, maxPhotoPx)),
    track(fetchBitmap(`${base}shore.webp`, maxPhotoPx)),
    track(fetchBitmap(`${base}scan-color.webp`, 4096)),
    track(fetchBitmap(`${base}scan-relief.webp`, 4096)),
    track(fetchBitmap(`${base}trees.webp`, 4096)),
    track(fetchBitmap(`${base}trees-normal.webp`, 4096)),
    track(fetchBitmap(`${base}twigs.webp`, 4096)),
    track(fetchPacked(`${base}town.bin`).then((bytes) => unpackTown(bytes, info.near.size))),
  ]);
  levelRunway({ ...info.near, data: near }, info.runway);
  return {
    info,
    near: { ...info.near, data: near },
    far: { ...info.far, data: far },
    nearPhoto,
    farPhoto,
    shore,
    sand: readSand(shore),
    scanColor,
    scanRelief,
    trees,
    treesFacing,
    twigs,
    town,
  };
}
