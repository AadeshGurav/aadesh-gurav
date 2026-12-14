/**
 * Deterministic 2D & periodic tileable procedural noise primitives
 * (value noise, FBM, ridged multifractal, and Voronoi cellular edges).
 */

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function wrapMod(n: number, period: number): number {
  const m = n % period;
  return m < 0 ? m + period : m;
}

export function hash2i(ix: number, iy: number, seed = 0): number {
  let h =
    Math.imul(ix, 374761393) +
    Math.imul(iy, 668265263) +
    Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function tileableValueNoise(
  u: number,
  v: number,
  period: number,
  seed: number,
): number {
  const px = u * period;
  const py = v * period;
  const ix0 = Math.floor(px);
  const iy0 = Math.floor(py);
  const fx = fade(px - ix0);
  const fy = fade(py - iy0);

  const x0 = wrapMod(ix0, period);
  const y0 = wrapMod(iy0, period);
  const x1 = wrapMod(ix0 + 1, period);
  const y1 = wrapMod(iy0 + 1, period);

  return lerp(
    lerp(hash2i(x0, y0, seed), hash2i(x1, y0, seed), fx),
    lerp(hash2i(x0, y1, seed), hash2i(x1, y1, seed), fx),
    fy,
  );
}

export function tileableFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
  ridged = false,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    const n = tileableValueNoise(u, v, period, seed + i * 97);
    sum += (ridged ? 1 - Math.abs(n * 2 - 1) : n) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

export function tileableVoronoiEdge(
  u: number,
  v: number,
  cells: number,
  seed: number,
): { edge: number; f1: number; id: number } {
  const px = u * cells;
  const py = v * cells;
  const cx = Math.floor(px);
  const cy = Math.floor(py);
  let f1 = 9;
  let f2 = 9;
  let bestId = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const gx = wrapMod(cx + dx, cells);
      const gy = wrapMod(cy + dy, cells);
      const jx = 0.15 + hash2i(gx, gy, seed) * 0.7;
      const jy = 0.15 + hash2i(gx, gy, seed + 53) * 0.7;
      const dist = Math.hypot(cx + dx + jx - px, cy + dy + jy - py);
      if (dist < f1) {
        f2 = f1;
        f1 = dist;
        bestId = hash2i(gx, gy, seed + 191);
      } else if (dist < f2) {
        f2 = dist;
      }
    }
  }
  return { edge: clamp01((f2 - f1) * 1.4), f1: clamp01(f1), id: bestId };
}

export function valueNoise2(x: number, z: number, seed = 11): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const ux = fade(x - ix);
  const uz = fade(z - iz);
  return lerp(
    lerp(hash2i(ix, iz, seed), hash2i(ix + 1, iz, seed), ux),
    lerp(hash2i(ix, iz + 1, seed), hash2i(ix + 1, iz + 1, seed), ux),
    uz,
  );
}

export function fbm2(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2(x * freq, z * freq, 19 + i * 37) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

export function ridgedMultifractal(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let weight = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(valueNoise2(x * freq, z * freq, 71 + i * 43) * 2 - 1);
    n = n * n * weight;
    weight = clamp(n * 1.8, 0.25, 1);
    sum += n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.12;
  }
  return sum / norm;
}
