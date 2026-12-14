/**
 * Pure parametric geometry and harmonic helpers for the landing hero's
 * Liquid-Glass Signal Manifold. Deterministic and framework-free.
 */

export type Vec3 = [number, number, number];

export interface ManifoldOptions {
  p: number; q: number;
  majorRadius: number; minorRadius: number;
  tubeWidth: number; tubeThickness: number;
  uSegments: number; vSegments: number;
  twistCycles: number; fluteDepth: number;
}

export interface ManifoldGeometryData {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  ridge: Float32Array;
  index: Uint16Array | Uint32Array;
  vertexCount: number;
  bounds: { min: Vec3; max: Vec3; radius: number };
}

export interface RingSpec { radius: number; tilt: Vec3; kind: "loop" | "segments"; segments: number; dashRatio?: number; }
export interface TelemetryRingData { position: Float32Array; progress: Float32Array; kind: "loop" | "segments"; tilt: Vec3; radius: number; }
export interface MotesData { position: Float32Array; seed: Float32Array; scale: Float32Array; tone: Float32Array; count: number; }

export const MAX_PARALLAX_RAD = 0.12;

export const DEFAULT_MANIFOLD_OPTIONS: ManifoldOptions = {
  p: 2, q: 3,
  majorRadius: 0.76, minorRadius: 0.32,
  tubeWidth: 0.22, tubeThickness: 0.13,
  uSegments: 180, vSegments: 36,
  twistCycles: 2, fluteDepth: 0.14,
};

export const DEFAULT_RING_SPECS: readonly RingSpec[] = [
  { radius: 1.38, tilt: [0.46, 0.2, -0.32], kind: "loop", segments: 128 },
  { radius: 1.51, tilt: [-0.58, -0.32, 0.38], kind: "segments", segments: 48, dashRatio: 0.42 },
  { radius: 1.64, tilt: [0.24, -0.16, 0.64], kind: "segments", segments: 6, dashRatio: 0.68 },
];

const TWO_PI = Math.PI * 2;
const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale3 = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length3 = (v: Vec3): number => Math.hypot(v[0], v[1], v[2]);
const cross3 = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];

function normalize3(v: Vec3): Vec3 {
  const len = length3(v);
  return len > 1e-10 ? [v[0] / len, v[1] / len, v[2] / len] : [0, 1, 0];
}

function rotateAroundUnitAxis(v: Vec3, axis: Vec3, cosA: number, sinA: number): Vec3 {
  const k = dot3(axis, v) * (1 - cosA);
  const c = cross3(axis, v);
  return [v[0] * cosA + c[0] * sinA + axis[0] * k, v[1] * cosA + c[1] * sinA + axis[1] * k, v[2] * cosA + c[2] * sinA + axis[2] * k];
}

function seededPrng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evaluates a point along the closed harmonic torus-knot spine at u in [0, 1]. */
export function sampleManifoldSpine(u: number, opts: ManifoldOptions = DEFAULT_MANIFOLD_OPTIONS): Vec3 {
  const theta = u * TWO_PI;
  const radial = opts.majorRadius + opts.minorRadius * Math.cos(opts.q * theta);
  return [
    radial * Math.cos(opts.p * theta),
    opts.minorRadius * Math.sin(opts.q * theta) * 1.15 + 0.075 * Math.sin((opts.p + opts.q) * theta),
    radial * Math.sin(opts.p * theta),
  ];
}

/** Computes a twist-free closed parallel-transport (Bishop) frame along the loop. */
function computeClosedFrames(spine: Vec3[], twistCycles: number): { normal: Vec3[]; binormal: Vec3[] } {
  const n = spine.length;
  const tangents = spine.map((_, i) => normalize3(sub3(spine[(i + 1) % n], spine[(i - 1 + n) % n])));
  const ref: Vec3 = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const n0 = normalize3(cross3(tangents[0], ref));
  const rawN: Vec3[] = [n0];

  for (let i = 0; i < n; i++) {
    const tCurr = tangents[i];
    const tNext = tangents[(i + 1) % n];
    const axis = cross3(tCurr, tNext);
    const sinA = length3(axis);
    const cosA = Math.max(-1, Math.min(1, dot3(tCurr, tNext)));
    const rotated = sinA > 1e-8 ? rotateAroundUnitAxis(rawN[i], scale3(axis, 1 / sinA), cosA, sinA) : rawN[i];
    rawN.push(normalize3(sub3(rotated, scale3(tNext, dot3(rotated, tNext)))));
  }

  const holonomy = Math.atan2(dot3(rawN[n], normalize3(cross3(tangents[0], n0))), dot3(rawN[n], n0));
  const normal: Vec3[] = [];
  const binormal: Vec3[] = [];

  for (let i = 0; i < n; i++) {
    const baseN = rawN[i];
    const baseB = normalize3(cross3(tangents[i], baseN));
    const twist = (i / n) * (twistCycles * TWO_PI - holonomy);
    const rotN = normalize3(add3(scale3(baseN, Math.cos(twist)), scale3(baseB, Math.sin(twist))));
    normal.push(rotN);
    binormal.push(normalize3(cross3(tangents[i], rotN)));
  }
  return { normal, binormal };
}

function accumulateWeldedNormals(
  position: Float32Array,
  index: Uint16Array | Uint32Array,
  uSeg: number,
  vSeg: number,
): Float32Array {
  const vCols = vSeg + 1;
  const canonical = new Float32Array(uSeg * vSeg * 3);
  const read = (i: number): Vec3 => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
  const addSlot = (s: number, [nx, ny, nz]: Vec3) => { const o = s * 3; canonical[o] += nx; canonical[o + 1] += ny; canonical[o + 2] += nz; };

  let ptr = 0;
  for (let i = 0; i < uSeg; i++) {
    const iNext = (i + 1) % uSeg;
    for (let j = 0; j < vSeg; j++) {
      const jNext = (j + 1) % vSeg;
      const a = i * vCols + j, b = (i + 1) * vCols + j, c = b + 1, d = a + 1;
      index.set([a, d, b, b, d, c], ptr);
      ptr += 6;

      const pa = read(a), pb = read(b);
      const n1 = cross3(sub3(read(d), pa), sub3(pb, pa));
      const n2 = cross3(sub3(read(d), pb), sub3(read(c), pb));
      const shared = add3(n1, n2);
      addSlot(i * vSeg + j, n1);
      addSlot(i * vSeg + jNext, shared);
      addSlot(iNext * vSeg + j, shared);
      addSlot(iNext * vSeg + jNext, n2);
    }
  }

  for (let s = 0; s < uSeg * vSeg; s++) {
    const o = s * 3;
    canonical.set(normalize3([canonical[o], canonical[o + 1], canonical[o + 2]]), o);
  }

  const welded = new Float32Array((uSeg + 1) * vCols * 3);
  for (let i = 0; i <= uSeg; i++) {
    const ci = i % uSeg;
    for (let j = 0; j <= vSeg; j++) {
      const src = (ci * vSeg + (j % vSeg)) * 3;
      welded.set(canonical.subarray(src, src + 3), (i * vCols + j) * 3);
    }
  }
  return welded;
}

/** Builds a seamless, closed Liquid-Glass harmonic manifold mesh with welded normals. */
export function buildSignalManifold(partial: Partial<ManifoldOptions> = {}): ManifoldGeometryData {
  const opts: ManifoldOptions = { ...DEFAULT_MANIFOLD_OPTIONS, ...partial };
  const uSeg = Math.max(16, Math.floor(opts.uSegments));
  const vSeg = Math.max(8, Math.floor(opts.vSegments));
  const spine = Array.from({ length: uSeg }, (_, i) => sampleManifoldSpine(i / uSeg, opts));
  const frames = computeClosedFrames(spine, opts.twistCycles);

  const vCols = vSeg + 1;
  const vertexCount = (uSeg + 1) * vCols;
  const position = new Float32Array(vertexCount * 3);
  const uv = new Float32Array(vertexCount * 2);
  const ridge = new Float32Array(vertexCount);
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  let maxRadiusSq = 0;

  for (let i = 0; i <= uSeg; i++) {
    const ci = i % uSeg;
    const theta = (ci / uSeg) * TWO_PI;
    for (let j = 0; j <= vSeg; j++) {
      const phi = ((j % vSeg) / vSeg) * TWO_PI;
      const flute = 1 + opts.fluteDepth * Math.cos(3 * phi) + 0.065 * Math.cos(2 * theta - 2 * phi);
      const offset = add3(
        scale3(frames.normal[ci], opts.tubeWidth * flute * Math.cos(phi)),
        scale3(frames.binormal[ci], opts.tubeThickness * flute * Math.sin(phi)),
      );
      const p = add3(spine[ci], offset);
      const idx = i * vCols + j;
      position.set(p, idx * 3);
      uv.set([i / uSeg, j / vSeg], idx * 2);
      ridge[idx] = 0.5 + 0.5 * Math.cos(3 * phi);
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], p[k]);
        max[k] = Math.max(max[k], p[k]);
      }
      maxRadiusSq = Math.max(maxRadiusSq, dot3(p, p));
    }
  }

  const indexCount = uSeg * vSeg * 6;
  const index = vertexCount > 65534 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  const normal = accumulateWeldedNormals(position, index, uSeg, vSeg);
  return { position, normal, uv, ridge, index, vertexCount, bounds: { min, max, radius: Math.sqrt(maxRadiusSq) } };
}

/** Builds concentric orbital telemetry rings (continuous closed loops and dashed arcs). */
export function buildTelemetryRings(specs: readonly RingSpec[] = DEFAULT_RING_SPECS): TelemetryRingData[] {
  const ringPt = (r: number, a: number): Vec3 => [Math.cos(a) * r, 0, Math.sin(a) * r];
  return specs.map((spec) => {
    const segs = Math.max(4, Math.floor(spec.segments));
    if (spec.kind === "loop") {
      const count = segs + 1;
      const position = new Float32Array(count * 3);
      const progress = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        position.set(ringPt(spec.radius, ((i % segs) / segs) * TWO_PI), i * 3);
        progress[i] = i / segs;
      }
      return { position, progress, kind: "loop", tilt: spec.tilt, radius: spec.radius };
    }

    const dash = Math.min(0.95, Math.max(0.1, spec.dashRatio ?? 0.5));
    const subSteps = segs <= 12 ? 12 : 2;
    const position = new Float32Array(segs * subSteps * 6);
    const progress = new Float32Array(segs * subSteps * 2);
    const arcSpan = (TWO_PI / segs) * dash;
    let ptr = 0;
    for (let s = 0; s < segs; s++) {
      const baseAngle = (s / segs) * TWO_PI;
      for (let k = 0; k < subSteps; k++) {
        for (const step of [k, k + 1]) {
          position.set(ringPt(spec.radius, baseAngle + (step / subSteps) * arcSpan), ptr * 3);
          progress[ptr++] = step / subSteps;
        }
      }
    }
    return { position, progress, kind: "segments", tilt: spec.tilt, radius: spec.radius };
  });
}

/** Builds deterministic depth-layered bioluminescent motes orbiting the glass manifold. */
export function buildBioluminescentMotes(count = 110, seed = 2026): MotesData {
  const safeCount = Math.max(1, Math.floor(count));
  const rand = seededPrng(seed);
  const position = new Float32Array(safeCount * 3);
  const moteSeed = new Float32Array(safeCount);
  const scale = new Float32Array(safeCount);
  const tone = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const theta = rand() * TWO_PI;
    const u = rand() * 2 - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - u * u));
    const r = 1.05 + Math.pow(rand(), 0.7) * 1.15;
    position.set([r * sinPhi * Math.cos(theta), r * u * 0.85, r * sinPhi * Math.sin(theta) * 0.78], i * 3);
    moteSeed[i] = rand();
    scale[i] = 0.45 + rand() * 0.85;
    tone[i] = rand();
  }
  return { position, seed: moteSeed, scale, tone, count: safeCount };
}

/** Maps normalized pointer offsets [-1, 1] to gentle passive parallax tilt angles. */
export function computeParallaxTilt(nx: number, ny: number, maxAngle = MAX_PARALLAX_RAD): [number, number] {
  const safeX = Number.isFinite(nx) ? Math.max(-1, Math.min(1, nx)) : 0;
  const safeY = Number.isFinite(ny) ? Math.max(-1, Math.min(1, ny)) : 0;
  const limit = Number.isFinite(maxAngle) ? Math.abs(maxAngle) : MAX_PARALLAX_RAD;
  return [safeY === 0 ? 0 : -safeY * limit, safeX === 0 ? 0 : safeX * limit];
}
