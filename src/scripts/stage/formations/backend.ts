/** Backend drawings: PLM Lite and Clock App. */
import { box, circle, lit, paper, poly, rect, side, type Builder, type Drawing, type Ink, type Vec } from "./primitives.ts";

/* ── PLM Lite: a product pulled apart along its axis, and the bill of materials under it ── */

const AXIS = 0.42;
const on = (x: number) => side([x, AXIS, 0]);

/** A round part with some thickness: two faces and the light down its side. */
function disc(b: Builder, x: number, depth: number, r: number, ink: Ink = {}): void {
  b.strokes([circle(on(x), 0, 0, r), circle(on(x + depth), 0, 0, r)], ink);
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    const tone = 0.7 * lit([0, Math.sin(a), Math.cos(a)]) * (ink.tone ?? 1);
    b.stroke([on(x)(Math.cos(a) * r, Math.sin(a) * r), on(x + depth)(Math.cos(a) * r, Math.sin(a) * r)], { ...ink, tone });
  }
}

const TEETH = 22;
const gear = (x: number): Vec[] => Array.from({ length: TEETH * 4 + 1 }, (_, i) => {
  const a = ((i + [0.1, -0.1, 0.1, -0.1][i % 4]) / (TEETH * 4)) * Math.PI * 2;
  const r = i % 4 < 2 ? 0.62 : 0.53;
  return on(x)(Math.cos(a) * r, Math.sin(a) * r);
});

/** Part positions along the axis, and the assembly each one belongs to. */
const PARTS: [x: number, group: number][] = [[-1.62, 0], [-1.18, 0], [-0.74, 0], [-0.18, 1], [0.42, 1], [0.92, 1], [1.5, 2]];
const GROUPS_X = [-1.18, 0.38, 1.5];
const ROOT: Vec = [0.1, -1.12, 0];

export const plmLite: Drawing = {
  view: { tilt: 0.28, yaw: 0.78 },
  parts: [
    { at: on(-1.18)(0, 0.6), text: "Parts, each with its revisions", order: 0.08 },
    { at: on(-0.18)(0, 0.72), text: "A change waits here for approval", order: 0.36 },
    { at: [GROUPS_X[1], -0.78, 0], text: "The bill of materials, level by level", order: 0.72 },
    { at: ROOT, text: "The product they add up to", order: 0.95 },
  ],
  draw(b) {
    b.stroke([[-1.95, AXIS, 0], [1.95, AXIS, 0]], { tone: 0.5, dash: [0.12, 0.04] });
    // Four bolts.
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const [z, y] = [Math.cos(a) * 0.42, Math.sin(a) * 0.42];
      const hex = (x: number) => Array.from({ length: 7 }, (_, k) => on(x)(z + Math.cos((k * Math.PI) / 3) * 0.075, y + Math.sin((k * Math.PI) / 3) * 0.075));
      b.strokes([hex(-1.75), hex(-1.69)], { role: 1, tone: 0.95, from: 0.02 });
      b.strokes([circle(on(-1.42), z, y, 0.032), ...[0, 1, 2, 3].map((k) => [on(-1.69)(z + Math.cos(k * 1.57) * 0.032, y + Math.sin(k * 1.57) * 0.032), on(-1.42)(z + Math.cos(k * 1.57) * 0.032, y + Math.sin(k * 1.57) * 0.032)])], { tone: 0.7, from: 0.02 });
    }
    // Cover plate.
    disc(b, -1.22, 0.09, 0.6, { role: 1, tone: 0.95, from: 0.1 });
    b.strokes([circle(on(-1.22), 0, 0, 0.17), circle(on(-1.13), 0, 0, 0.17), ...[0, 1, 2, 3].map((i) => circle(on(-1.22), Math.cos(Math.PI / 4 + (i * Math.PI) / 2) * 0.42, Math.sin(Math.PI / 4 + (i * Math.PI) / 2) * 0.42, 0.045))], { tone: 0.8, from: 0.1 });
    b.scatter(420, (u, v) => { const r = Math.sqrt(0.09 + u * 0.27); return on(-1.22)(Math.cos(v * 6.283) * r, Math.sin(v * 6.283) * r); }, { tone: 0.2, from: 0.1 });
    // Gasket.
    b.strokes([circle(on(-0.74), 0, 0, 0.55), circle(on(-0.74), 0, 0, 0.45), circle(on(-0.72), 0, 0, 0.55)], { tone: 0.75, from: 0.2 });
    // The gear: the part being changed.
    b.strokes([gear(-0.26), gear(-0.08)], { role: 2, from: 0.36 });
    for (let k = 0; k < TEETH; k++) b.stroke([gear(-0.26)[k * 4], gear(-0.08)[k * 4]], { role: 2, tone: 0.6, from: 0.36 });
    b.strokes([circle(on(-0.26), 0, 0, 0.15), circle(on(-0.08), 0, 0, 0.15), ...[0, 1, 2, 3, 4, 5].map((i) => circle(on(-0.26), Math.cos((i * Math.PI) / 3) * 0.34, Math.sin((i * Math.PI) / 3) * 0.34, 0.085))], { role: 2, tone: 0.75, from: 0.36 });
    b.stroke(circle(on(-0.17), 0, 0, 0.78), { role: 2, tone: 0.6, from: 0.4, dash: [0.06, 0.05] });
    // Bearing.
    for (const x of [0.36, 0.48]) b.strokes([0.36, 0.29, 0.2, 0.13].map((r) => circle(on(x), 0, 0, r)), { tone: 0.85, from: 0.48 });
    for (let i = 0; i < 10; i++) b.ball(on(0.42)(Math.cos((i * Math.PI) / 5) * 0.245, Math.sin((i * Math.PI) / 5) * 0.245), 0.042, 44, { role: 1, from: 0.48 });
    // Stepped shaft.
    disc(b, 0.68, 0.3, 0.12, { role: 1, tone: 0.9, from: 0.54 });
    disc(b, 0.98, 0.2, 0.075, { role: 1, tone: 0.9, from: 0.56 });
    // Housing.
    b.strokes(box([1.5, AXIS, 0], 0.34, 1.16, 1.16), { role: 1, tone: 0.95, from: 0.6 });
    b.strokes([0.38, 0.32, 0.14].map((r) => circle(on(1.33), 0, 0, r)), { tone: 0.8, from: 0.6 });
    b.scatter(420, (u, v) => on(1.33)((u - 0.5) * 1.16, (v - 0.5) * 1.16), { tone: 0.2, from: 0.6 });

    // The bill of materials: part, assembly, product.
    PARTS.forEach(([x, group], i) => {
      const from = 0.62 + i * 0.012;
      b.stroke([[x, AXIS - 0.68, 0], [x, -0.42, 0]], { tone: 0.55, from, dash: [0.03, 0.03] });
      b.strokes(box([x, -0.46, 0], 0.075, 0.075, 0.075), { role: 1, tone: 0.9, from });
      b.stroke([[x, -0.5, 0], [x, -0.62, 0], [GROUPS_X[group], -0.62, 0], [GROUPS_X[group], -0.73, 0]], { role: 1, tone: 0.6, from, to: 0.76 });
    });
    GROUPS_X.forEach((x) => {
      b.strokes(box([x, -0.78, 0], 0.1, 0.1, 0.1), { role: 1, from: 0.78 });
      b.stroke([[x, -0.83, 0], [x, -0.96, 0], [ROOT[0], -0.96, 0], [ROOT[0], -1.05, 0]], { role: 1, tone: 0.7, from: 0.8, to: 0.94 });
    });
    b.strokes(box(ROOT, 0.14, 0.14, 0.14), { role: 1, from: 1 });
  },
};

/* ── Clock App: a chronograph. 55 markers for 55 DocTypes, and a sub-dial for each store ── */

const DIAL_Y = 0.12;
const face = (z: number) => paper([0, DIAL_Y, z]);
/** Clockwise from twelve, as an angle and as the moment the hand passes it. */
const at12 = (t: number): number => Math.PI / 2 - t * Math.PI * 2;
const SUB = 0.33;
const STORES: Vec[] = [[0.52, 0.02, 0.25], [0, -0.52, 0.5], [-0.52, 0.02, 0.75]];

export const clockApp: Drawing = {
  view: { tilt: 0.16, yaw: -0.5 },
  parts: [
    { at: face(0.02)(0, 0.92), text: "55 DocTypes around one dial", order: 0 },
    { at: face(0.02)(0.52 + SUB * 0.8, 0.22), text: "Rows in MariaDB", order: 0.25 },
    { at: face(0.02)(SUB * 0.75, -0.76), text: "Documents in MongoDB", order: 0.5 },
    { at: face(0.02)(-0.52 - SUB * 0.8, 0.22), text: "Links in Neo4j", order: 0.75 },
    { at: face(0.12)(0, 0), text: "One adapter keeps all three in step", order: 0.95 },
  ],
  draw(b) {
    // Case, lugs, crown and pushers.
    const sweep = (z: number, r: number, tone: number, role: 0 | 1 = 0) => b.stroke(circle(face(z), 0, 0, r, at12(0), at12(1)), { role, tone, from: 0, to: 1 });
    sweep(0.1, 1.2, 1, 1); sweep(0.1, 1.17, 0.8, 1); sweep(0.12, 1.1, 0.7); sweep(-0.18, 1.2, 0.5); sweep(-0.22, 1.12, 0.3);
    for (let k = 0; k < 96; k++) {
      const [c, s] = [Math.cos(at12(k / 96)), Math.sin(at12(k / 96))];
      b.stroke([face(0.1)(c * 1.2, s * 1.2), face(-0.18)(c * 1.2, s * 1.2)], { tone: 0.75 * lit([c, s, 0.15]), from: k / 96 });
    }
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) for (const z of [0.04, -0.14]) b.stroke([[0.72, 0.96], [0.72, 1.12], [0.68, 1.28], [0.6, 1.36], [0.48, 1.36], [0.42, 1.28], [0.4, 1.13]].map(([u, v]) => face(z)(sx * u, sy * v)), { role: 1, tone: z > 0 ? 0.75 : 0.35 });
    // A knurled crown between two pushers.
    for (const [v, x, r, teeth] of [[0, 1.24, 0.11, 22], [0.46, 1.14, 0.065, 12], [-0.46, 1.14, 0.065, 12]]) {
      const cap = (d: number) => side([x + d, DIAL_Y + v, 0.04]);
      b.strokes([circle(cap(0), 0, 0, r), circle(cap(0.12), 0, 0, r), circle(cap(0.12), 0, 0, r * 0.8)], { role: 1, tone: 0.85, from: 0.25 });
      b.strokes([poly(cap(-0.1), [[-r * 0.4, r * 0.4], [-r * 0.4, -r * 0.4]]), [cap(-0.1)(0, r * 0.5), cap(0)(0, r * 0.5)], [cap(-0.1)(0, -r * 0.5), cap(0)(0, -r * 0.5)]], { role: 1, tone: 0.8, from: 0.25 });
      for (let k = 0; k < teeth; k++) { const a = (k / teeth) * Math.PI * 2; b.stroke([cap(0)(Math.cos(a) * r, Math.sin(a) * r), cap(0.12)(Math.cos(a) * r, Math.sin(a) * r)], { role: 1, tone: 0.2 + 0.6 * lit([0, Math.sin(a), Math.cos(a)]), from: 0.25 }); }
    }

    // Minute track, and one marker for each DocType.
    for (let k = 0; k < 60; k++) {
      const a = at12(k / 60);
      const inner = k % 5 ? 1.0 : 0.95;
      b.stroke(poly(face(0.02), [[Math.cos(a) * inner, Math.sin(a) * inner], [Math.cos(a) * 1.06, Math.sin(a) * 1.06]]), { role: k % 5 ? 0 : 1, tone: k % 5 ? 0.6 : 1, from: k / 60 });
    }
    for (let k = 0; k < 55; k++) b.stroke(circle(face(0.02), Math.cos(at12(k / 55)) * 0.88, Math.sin(at12(k / 55)) * 0.88, 0.018), { role: 1, from: k / 55 });

    // The three stores.
    STORES.forEach(([u, v, from]) => {
      b.strokes([circle(face(0), u, v, SUB), circle(face(-0.03), u, v, SUB - 0.03)], { role: 1, tone: 0.85, from });
      b.scatter(210, (r, a) => face(-0.03)(u + Math.cos(a * 6.283) * Math.sqrt(r) * SUB, v + Math.sin(a * 6.283) * Math.sqrt(r) * SUB), { tone: 0.16, from });
    });
    for (let r = 0; r < 6; r++) {
      const y = 0.17 - r * 0.068;
      b.stroke(poly(face(0), [[0.52 - 0.19, 0.02 + y], [0.52 + 0.19, 0.02 + y]]), { role: r === 2 ? 1 : 0, tone: r === 2 ? 1 : 0.65, from: 0.25 });
    }
    for (const x of [-0.19, -0.06, 0.07, 0.19]) b.stroke(poly(face(0), [[0.52 + x, 0.19], [0.52 + x, -0.15]]), { tone: 0.5, from: 0.25 });
    for (let d = 0; d < 3; d++) {
      const p = face(0.05 - d * 0.05);
      const [cu, cv] = [-0.05 + d * 0.05, -0.54 + d * 0.045];
      b.stroke(rect(p, cu, cv, 0.24, 0.3), { role: d ? 0 : 1, tone: 0.95 - d * 0.3, from: 0.5 });
      if (d === 0) for (let l = 0; l < 4; l++) b.stroke(poly(p, [[cu - 0.08 + (l % 2) * 0.04, cv + 0.08 - l * 0.055], [cu + 0.08, cv + 0.08 - l * 0.055]]), { role: 1, tone: 0.7, from: 0.5 });
    }
    const nodes: [number, number][] = [[-0.52, 0.04], [-0.66, 0.16], [-0.38, 0.17], [-0.7, -0.08], [-0.36, -0.06], [-0.53, -0.2], [-0.54, 0.25]];
    for (const [i, j] of [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6], [2, 6], [3, 5]]) b.stroke(poly(face(0), [nodes[i], nodes[j]]), { tone: 0.65, from: 0.75 });
    nodes.forEach(([u, v], i) => b.ball(face(0)(u, v), i ? 0.028 : 0.042, i ? 40 : 90, { role: 1, from: 0.75 }));

    // Hands at ten past ten; the one that sweeps is the accent.
    const hand = (t: number, len: number, w: number, z: number, ink: Ink) => {
      const [c, s] = [Math.cos(at12(t)), Math.sin(at12(t))];
      const p = (r: number, off: number): [number, number] => [c * r - s * off, s * r + c * off];
      b.strokes([poly(face(z), [p(0.06, w * 0.5), p(len * 0.75, w), p(len, 0), p(len * 0.75, -w), p(0.06, -w * 0.5)]), poly(face(z), [p(0.06, 0), p(len, 0)])], ink);
    };
    hand(10.17 / 12, 0.55, 0.042, 0.1, { role: 1 });
    hand(10.2 / 60, 0.84, 0.034, 0.13, { role: 1 });
    b.strokes([poly(face(0.16), [[0.1, 0.17], [-0.52, -0.87]]), poly(face(0.16), [[0.106, 0.167], [-0.514, -0.873]])], { role: 2, from: 0.6 });
    b.strokes([circle(face(0.17), 0, 0, 0.055), circle(face(0.17), 0, 0, 0.035)], { role: 2, from: 1 });
  },
};
