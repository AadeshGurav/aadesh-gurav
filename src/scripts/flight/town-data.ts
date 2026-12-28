/** Reads town.bin (made by tools/ratnagiri-map/town.py): every real building and road on the near map. */

/** The map is cut into this many squares each way; buildings are stored square by square. */
export const CELLS = 256;
export const TILED = 0;
export const SHEET = 1;
export const FLAT = 2;
/** Room taken by a real landmark. It counts as solid, but landmarks.ts draws what stands there. */
export const LANDMARK = 3;
/** Half the paved width of a trunk, primary, secondary or tertiary, and small road, in metres. */
export const ROAD_HALF = [5, 3.75, 3, 2.1];

export interface Town {
  size: number;
  count: number;
  /** Where each square's buildings start; one extra entry closes the last square. */
  start: Uint32Array;
  /** Five numbers each: x, z, length, depth, and which way the long side runs, in radians. */
  boxes: Float32Array;
  height: Float32Array;
  kind: Uint8Array;
  roads: { kind: number; bridge: boolean; points: Float32Array }[];
}

export function unpackTown(bytes: Uint8Array, size: number): Town {
  const [count, ways, points] = new Uint32Array(bytes.slice(0, 12).buffer);
  const squares = CELLS * CELLS;
  if (bytes.length !== 12 + squares + count * 7 + ways * 3 + points * 4) throw new Error(`Town file has the wrong length: ${bytes.length}`);
  let at = 12;
  const plane = (length: number) => bytes.subarray(at, (at += length));
  const counts = plane(squares);
  const [dx, dz, long, deep, turn, tall, kind] = Array.from({ length: 7 }, () => plane(count));

  const start = new Uint32Array(squares + 1);
  const boxes = new Float32Array(count * 5);
  const height = new Float32Array(count);
  const cell = size / CELLS;
  for (let s = 0, i = 0; s < squares; s++) {
    start[s + 1] = start[s] + counts[s];
    for (let x = 0; i < start[s + 1]; i++) {
      x += dx[i];
      boxes[i * 5] = ((s % CELLS) + x / 255) * cell - size / 2;
      boxes[i * 5 + 1] = (Math.floor(s / CELLS) + dz[i] / 255) * cell - size / 2;
      boxes[i * 5 + 2] = long[i] / 2;
      boxes[i * 5 + 3] = deep[i] / 2;
      boxes[i * 5 + 4] = (turn[i] / 256) * Math.PI;
      height[i] = tall[i] / 4;
    }
  }

  const [roadKind, low, high] = Array.from({ length: 3 }, () => plane(ways));
  const small = plane(points * 2);
  const big = plane(points * 2);
  const move = (i: number) => {
    const zig = small[i] | (big[i] << 8);
    return ((zig >>> 1) ^ -(zig & 1)) / 2;
  };
  const roads: Town["roads"] = [];
  for (let w = 0, i = 0; w < ways; w++) {
    const line = new Float32Array((low[w] | (high[w] << 8)) * 2);
    for (let k = 0, x = 0, z = 0; k < line.length; k += 2, i++) {
      line[k] = x += move(i);
      line[k + 1] = z += move(points + i);
    }
    roads.push({ kind: roadKind[w] & 7, bridge: roadKind[w] > 7, points: line });
  }
  return { size, count, start, boxes, height, kind, roads };
}

/** Calls back for each building whose middle is within `reach` metres (measured in whole squares, so a little more). */
export function forBuildingsNear(town: Town, x: number, z: number, reach: number, each: (i: number) => void): void {
  const cell = town.size / CELLS;
  const clip = (v: number) => Math.min(CELLS - 1, Math.max(0, Math.floor((v + town.size / 2) / cell)));
  for (let row = clip(z - reach); row <= clip(z + reach); row++) {
    for (let i = town.start[row * CELLS + clip(x - reach)]; i < town.start[row * CELLS + clip(x + reach) + 1]; i++) each(i);
  }
}

/** How far a point is outside a building's walls, in metres; below 0 is inside. */
export function gapTo(town: Town, i: number, x: number, z: number): number {
  const b = i * 5;
  const dx = x - town.boxes[b];
  const dz = z - town.boxes[b + 1];
  const c = Math.cos(town.boxes[b + 4]);
  const s = Math.sin(town.boxes[b + 4]);
  const along = Math.abs(dx * c + dz * s) - town.boxes[b + 2] / 2;
  const across = Math.abs(dz * c - dx * s) - town.boxes[b + 3] / 2;
  return Math.max(along, across) < 0 ? Math.max(along, across) : Math.hypot(Math.max(along, 0), Math.max(across, 0));
}
