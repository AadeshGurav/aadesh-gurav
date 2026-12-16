/**
 * Shared geometric primitives and deterministic builder for 3D work-stage formations.
 */

export const POINTS = 3200;
export const GROUPS = 150;

export interface Formation {
  position: Float32Array;
  order: Float32Array;
  role: Float32Array;
}

export type Vec = [number, number, number];

export interface PartLabel {
  at: Vec;
  text: string;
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

/** Collects up to POINTS points, then pads by repeating them so every formation is the same length. */
export class Builder {
  private pts: Vec[] = [];
  private ord: number[] = [];
  private rol: number[] = [];

  add(p: Vec, order: number, role: number): void {
    if (this.pts.length >= POINTS) throw new Error(`formation needs more than ${POINTS} points`);
    this.pts.push(p);
    this.ord.push(order);
    this.rol.push(role);
  }

  build(): Formation {
    const n = this.pts.length;
    if (n === 0) throw new Error("formation has no points");
    const position = new Float32Array(POINTS * 3);
    const order = new Float32Array(POINTS);
    const role = new Float32Array(POINTS);
    for (let i = 0; i < POINTS; i++) {
      const j = i < n ? i : i % n;
      position.set(this.pts[j], i * 3);
      order[i] = this.ord[j];
      role[i] = this.rol[j];
    }
    return { position, order, role };
  }
}

export function jitter(rand: () => number, r: number): Vec {
  return [(rand() - 0.5) * r, (rand() - 0.5) * r, (rand() - 0.5) * r];
}

export function addVec(a: Vec, b: Vec): Vec {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/** Points spread evenly over a sphere (Fibonacci lattice). */
export function fibonacciSphere(count: number, radius: number): Vec[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    return [Math.cos(t) * r * radius, y * radius, Math.sin(t) * r * radius] as Vec;
  });
}

export function roundedRect(b: Builder, count: number, w: number, h: number, centre: Vec, role: number): void {
  // Walk the perimeter at even spacing; corners are cut at 45° for the phone's rounded look.
  const c = Math.min(w, h) * 0.18;
  const corners: [number, number][] = [
    [-w / 2 + c, h / 2], [w / 2 - c, h / 2], [w / 2, h / 2 - c], [w / 2, -h / 2 + c],
    [w / 2 - c, -h / 2], [-w / 2 + c, -h / 2], [-w / 2, -h / 2 + c], [-w / 2, h / 2 - c],
  ];
  const lens = corners.map((p, i) => {
    const q = corners[(i + 1) % corners.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = lens.reduce((s, l) => s + l, 0);
  for (let k = 0; k < count; k++) {
    let d = (k / count) * total;
    let i = 0;
    while (d > lens[i]) d -= lens[i++];
    const p = corners[i];
    const q = corners[(i + 1) % corners.length];
    const t = d / lens[i];
    b.add([centre[0] + p[0] + (q[0] - p[0]) * t, centre[1] + p[1] + (q[1] - p[1]) * t, centre[2]], 0, role);
  }
}

/** A point on a ring of radius r in the floor plane (x, z) at height y. */
export function onRing(angle: number, r: number, y: number): Vec {
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

/** Evenly spaced points on the segment a→b, ordered from a to b over [o0, o1]. */
export function line(b: Builder, from: Vec, to: Vec, count: number, role: number, o0 = 0, o1 = 1): void {
  for (let k = 0; k < count; k++) {
    const t = count === 1 ? 0 : k / (count - 1);
    b.add([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t], o0 + (o1 - o0) * t, role);
  }
}

/** Perimeter rectangle in the YZ plane at a fixed X depth (for sheets, tiles, and cards). */
export function rectYZ(
  b: Builder, x: number, yc: number, zc: number, w: number, h: number,
  perSide: number, role: number, order: number,
): void {
  const y0 = yc - h / 2, y1 = yc + h / 2;
  const z0 = zc - w / 2, z1 = zc + w / 2;
  line(b, [x, y0, z0], [x, y0, z1], perSide, role, order, order);
  line(b, [x, y0, z1], [x, y1, z1], perSide, role, order, order);
  line(b, [x, y1, z1], [x, y1, z0], perSide, role, order, order);
  line(b, [x, y1, z0], [x, y0, z0], perSide, role, order, order);
}

/** Perimeter rectangle in the XY plane at a fixed Z depth. */
export function rectXY(
  b: Builder, xc: number, yc: number, z: number, w: number, h: number,
  perSide: number, role: number, order: number,
): void {
  const x0 = xc - w / 2, x1 = xc + w / 2;
  const y0 = yc - h / 2, y1 = yc + h / 2;
  line(b, [x0, y0, z], [x1, y0, z], perSide, role, order, order);
  line(b, [x1, y0, z], [x1, y1, z], perSide, role, order, order);
  line(b, [x1, y1, z], [x0, y1, z], perSide, role, order, order);
  line(b, [x0, y1, z], [x0, y0, z], perSide, role, order, order);
}
