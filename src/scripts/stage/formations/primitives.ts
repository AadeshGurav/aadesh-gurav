/**
 * The drawing kit for the work stage: a point builder plus the few shapes every
 * drawing is made of. Pure and seeded, so every build draws the same picture.
 *
 * x right, y up, z toward you. Drawings are about 3 units across; the camera steps back to fit.
 */

export const POINTS = 24000;
/** The night water every drawing stands over. */
export const FLOOR = -1.3;
/** Default space between two dots of a stroke, close enough to read as a line. */
const GAP = 0.0092;

export type Vec = [number, number, number];

export interface Formation {
  position: Float32Array;
  /** 0..1 per point: when the system reaches it. The light runs along this. */
  order: Float32Array;
  /** 0 = structure, 1 = work moving through, 2 = the part that decides. */
  role: Float32Array;
  /** 0..1 per point: how bright it rests. */
  tone: Float32Array;
  /** How many points are the drawing itself; the rest are dust in the water. */
  drawn: number;
}

/** A numbered part of a drawing: where its balloon sits, and when the light reaches it. */
export interface Part { at: Vec; text: string; order: number; }

export interface Drawing {
  /** The angle the drawing reads best from. */
  view: { tilt: number; yaw: number };
  parts: Part[];
  draw(b: Builder): void;
}

export interface Ink {
  role?: 0 | 1 | 2;
  tone?: number;
  /** Order at the start and end of the stroke. */
  from?: number;
  to?: number;
  gap?: number;
  /** Lengths drawn and skipped, for centre lines and hidden edges. */
  dash?: [on: number, off: number];
}

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Collects a drawing's points; what is left of the budget becomes dust in the water around it. */
export class Builder {
  readonly rand: () => number;
  private pts: Vec[] = [];
  private look: [order: number, role: number, tone: number][] = [];

  constructor(seed: number) { this.rand = seeded(seed); }

  dot(p: Vec, { role = 0, tone = 1, from = 0 }: Ink = {}): void {
    if (this.pts.length >= POINTS) throw new Error(`a drawing needs more than ${POINTS} points`);
    this.pts.push(p);
    this.look.push([Math.min(1, Math.max(0, from)), role, tone]);
  }

  /** Dots at even spacing along a path. */
  stroke(path: Vec[], ink: Ink = {}): void {
    const { from = 0, to = from, gap = GAP, dash } = ink;
    const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]));
    const total = lens.reduce((sum, l) => sum + l, 0);
    const n = Math.max(1, Math.round(total / gap));
    let seg = 0;
    let start = 0;
    for (let k = 0; k <= n; k++) {
      const d = (k / n) * total;
      while (seg < lens.length - 1 && d > start + lens[seg]) start += lens[seg++];
      if (dash && d % (dash[0] + dash[1]) > dash[0]) continue;
      this.dot(mix(path[seg], path[seg + 1], lens[seg] ? Math.min(1, (d - start) / lens[seg]) : 0), { ...ink, from: from + (to - from) * (k / n) });
    }
  }

  strokes(paths: Vec[][], ink?: Ink): void { paths.forEach((path) => this.stroke(path, ink)); }

  /** Loose dots over a surface, given a function from two randoms to a point. */
  scatter(count: number, at: (u: number, v: number) => Vec, ink?: Ink): void {
    for (let k = 0; k < count; k++) this.dot(at(this.rand(), this.rand()), ink);
  }

  /** An even shell of dots, lit from the upper left so it reads as round. */
  ball(centre: Vec, radius: number, count: number, { tone = 1, ...ink }: Ink = {}): void {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const n: Vec = [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r];
      this.dot([centre[0] + n[0] * radius, centre[1] + n[1] * radius, centre[2] + n[2] * radius], { ...ink, tone: tone * lit(n) });
    }
  }

  build(): Formation {
    const f: Formation = {
      position: new Float32Array(POINTS * 3), order: new Float32Array(POINTS),
      role: new Float32Array(POINTS), tone: new Float32Array(POINTS), drawn: this.pts.length,
    };
    while (this.pts.length < POINTS) {
      const a = this.rand() * Math.PI * 2;
      const r = 0.7 + Math.sqrt(this.rand()) * 1.7;
      this.dot([Math.cos(a) * r, FLOOR + this.rand() ** 1.6 * 2.7, Math.sin(a) * r * 0.8], { from: this.rand(), tone: 0.05 + this.rand() ** 4 * 0.3 });
    }
    this.pts.forEach((p, i) => {
      f.position.set(p, i * 3);
      [f.order[i], f.role[i], f.tone[i]] = this.look[i];
    });
    return f;
  }
}

/**
 * Where a camera facing -z has to stand for a drawing to fill the frame without being cut,
 * at every one of `yaws`. Leaves a strip of water below; points fainter than dust may run off.
 */
export function standAt(f: Formation, tilt: number, yaws: number[], tanX: number, tanY: number): Vec {
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const [lo, hi] = [[Infinity, Infinity], [-Infinity, -Infinity]];
  const turned: Vec[] = [];
  for (const yaw of yaws) for (let i = 0; i < f.drawn; i++) {
    if (f.tone[i] < 0.2) continue;
    const [x, y, z] = [f.position[i * 3], f.position[i * 3 + 1], f.position[i * 3 + 2]];
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    const p: Vec = [x * Math.cos(yaw) + z * Math.sin(yaw), y * ct - depth * st, y * st + depth * ct];
    turned.push(p);
    for (const k of [0, 1]) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  }
  const [cx, cy] = [(lo[0] + hi[0]) / 2, (lo[1] - 0.22 + hi[1]) / 2];
  const back = turned.reduce((far, [x, y, z]) => Math.max(far, z + Math.max(Math.abs(x - cx) / tanX, Math.abs(y - cy) / tanY)), 0);
  return [cx, cy, back];
}

/** Baked light: a key from the upper left, and a thin rim so the dark side keeps its edge. */
export const lit = (n: Vec): number => 0.16 + 0.84 * Math.max(0, n[0] * -0.45 + n[1] * 0.62 + n[2] * 0.64) ** 1.4;

/* ── Shapes. Each returns a path; a Plane says which way the paper faces. ── */

/** Across, up, and out of the paper toward its reader. */
export type Plane = (u: number, v: number, w?: number) => Vec;

/** Upright paper centred at `o`. Positive yaw turns its right edge away from you, positive lean tips its top back. */
export function paper(o: Vec, yaw = 0, lean = 0): Plane {
  const [cy, sy, cl, sl] = [Math.cos(yaw), Math.sin(yaw), Math.cos(lean), Math.sin(lean)];
  return (u, v, w = 0) => [o[0] + u * cy - v * sl * sy + w * sy * cl, o[1] + v * cl + w * sl, o[2] - u * sy - v * sl * cy + w * cy * cl];
}

/** The same paper, lifted toward its reader. */
export const raise = (p: Plane, by: number): Plane => (u, v, w = 0) => p(u, v, w + by);

/** Paper lying flat at `o`, u to the right and v away from you. */
export const flat = (o: Vec): Plane => (u, v, w = 0) => [o[0] + u, o[1] + w, o[2] - v];

/** Paper facing along x, for discs and gates threaded on a horizontal axis. */
export const side = (o: Vec): Plane => (u, v, w = 0) => [o[0] + w, o[1] + v, o[2] + u];

export const poly = (at: Plane, pts: [number, number][]): Vec[] => pts.map(([u, v]) => at(u, v));

export function circle(at: Plane, cu: number, cv: number, r: number, a0 = 0, a1 = Math.PI * 2): Vec[] {
  const n = Math.max(12, Math.ceil(Math.abs(a1 - a0) * 12));
  return Array.from({ length: n + 1 }, (_, i) => at(cu + Math.cos(a0 + ((a1 - a0) * i) / n) * r, cv + Math.sin(a0 + ((a1 - a0) * i) / n) * r));
}

/** A closed rectangle by centre and size, with optional round corners. */
export function rect(at: Plane, cu: number, cv: number, w: number, h: number, r = 0): Vec[] {
  const [x, y] = [w / 2 - r, h / 2 - r];
  const corner = (sx: number, sy: number, a: number): [number, number][] =>
    r === 0 ? [[cu + sx * x, cv + sy * y]] : Array.from({ length: 6 }, (_, i) => [cu + sx * x + Math.cos(a + (i / 5) * (Math.PI / 2)) * r, cv + sy * y + Math.sin(a + (i / 5) * (Math.PI / 2)) * r]);
  const pts = [...corner(1, 1, 0), ...corner(-1, 1, Math.PI / 2), ...corner(-1, -1, Math.PI), ...corner(1, -1, Math.PI * 1.5)];
  return poly(at, [...pts, pts[0]]);
}

/** An arc through the air from a to b, bowed toward `lift`. */
export function arc(a: Vec, b: Vec, lift: Vec, n = 28): Vec[] {
  const c = add(mix(a, b, 0.5), lift);
  return Array.from({ length: n + 1 }, (_, i) => mix(mix(a, c, i / n), mix(c, b, i / n), i / n));
}

/** The twelve edges of a box by centre and size. */
export function box([x, y, z]: Vec, w: number, h: number, d: number): Vec[][] {
  const front = rect((u, v) => [x + u, y + v, z + d / 2], 0, 0, w, h);
  const back = front.map(([a, b, c]) => [a, b, c - d] as Vec);
  return [front, back, ...front.slice(0, 4).map((p, i) => [p, back[i]])];
}

/** A tick inside a ring: a person said yes. */
export const tick = (at: Plane, cu: number, cv: number, r: number): Vec[][] => [
  circle(at, cu, cv, r),
  poly(at, [[cu - r * 0.42, cv + r * 0.02], [cu - r * 0.1, cv - r * 0.34], [cu + r * 0.48, cv + r * 0.38]]),
];
