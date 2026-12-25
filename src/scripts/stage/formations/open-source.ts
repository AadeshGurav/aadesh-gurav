/** Open-source drawings: FastAPI Foundation, polystore and NebulaDB. */
import { add, arc, box, circle, flat, mix, paper, poly, rect, side, type Drawing, type Vec } from "./primitives.ts";

/* ── FastAPI Foundation: an optical bench. Requests pass every lens, meet in one crystal, and split three ways ── */

const LENSES = 7;
const lensX = (i: number): number => -1.72 + i * 0.27;
const lensR = (i: number): number => 0.8 - i * 0.055;
const CRYSTAL: Vec = [0.5, 0, 0];
const STORES_Y = [0.86, 0, -0.86];

export const fastapi: Drawing = {
  view: { tilt: 0.22, yaw: 0.86 },
  parts: [
    { at: [lensX(2), lensR(2), 0], text: "Every request passes seven layers", order: 0.2 },
    { at: add(CRYSTAL, [0, 0.27, 0]), text: "One data service", order: 0.66 },
    { at: [1.42, STORES_Y[0] + 0.24, 0], text: "PostgreSQL or MongoDB", order: 0.82 },
    { at: [1.42, STORES_Y[1] + 0.24, 0], text: "Redis or memory", order: 0.88 },
    { at: [1.42, STORES_Y[2] + 0.24, 0], text: "Local disk or S3", order: 0.95 },
  ],
  draw(b) {
    // Body limit, CSRF, timeout, rate limit, idempotency, RBAC, errors: each lens has its own figure.
    const figures: ((p: ReturnType<typeof side>, r: number) => Vec[][])[] = [
      (p, r) => [rect(p, 0, 0, r * 1.2, r * 1.2)],
      (p, r) => [0, 1, 2].map((k) => poly(p, [0, 1, 2, 3].map((i): [number, number] => { const a = (k * Math.PI) / 9 + (i * Math.PI * 2) / 3; return [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9]; }))),
      (p, r) => Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return poly(p, [[Math.cos(a) * r * (i % 6 ? 0.82 : 0.7), Math.sin(a) * r * (i % 6 ? 0.82 : 0.7)], [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92]]); }),
      (p, r) => Array.from({ length: 9 }, (_, i) => { const u = (i - 4) * r * 0.2; const v = Math.sqrt(Math.max(0, (r * 0.9) ** 2 - u * u)); return poly(p, [[u, -v], [u, v]]); }),
      (p, r) => [circle(p, -r * 0.22, 0, r * 0.6), circle(p, r * 0.22, 0, r * 0.6)],
      (p, r) => Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return poly(p, [[Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42], [Math.cos(a + 0.7) * r * 0.95, Math.sin(a + 0.7) * r * 0.95]]); }),
      (p, r) => [0.75, 0.5].map((k) => poly(p, Array.from({ length: 7 }, (_, i): [number, number] => [Math.cos((i * Math.PI) / 3) * r * k, Math.sin((i * Math.PI) / 3) * r * k]))),
    ];
    for (let i = 0; i < LENSES; i++) {
      const [x, r, from] = [lensX(i), lensR(i), 0.08 + i * 0.075];
      b.stroke(circle(side([x, 0, 0]), 0, 0, r), { role: 1, tone: 1, from });
      b.stroke(circle(side([x + 0.045, 0, 0]), 0, 0, r), { role: 1, tone: 0.8, gap: 0.016, from });
      b.stroke(circle(side([x, 0, 0]), 0, 0, r * 0.95), { tone: 0.5, gap: 0.018, from });
      b.strokes(figures[i](side([x, 0, 0]), r), { tone: 0.6, gap: 0.02, from });
      b.scatter(110, (u, v) => { const [a, q] = [u * Math.PI * 2, Math.sqrt(v) * r * 0.95]; return [x, Math.sin(a) * q, Math.cos(a) * q]; }, { tone: 0.13, from });
    }
    // The requests: a wide beam that the lenses bring to one point.
    for (let k = 0; k < 34; k++) {
      const [a, q] = [k * Math.PI * (3 - Math.sqrt(5)), 0.6 * Math.sqrt((k + 0.5) / 34)];
      const [y, z] = [Math.sin(a) * q, Math.cos(a) * q];
      b.stroke([[-2.05, y, z], [lensX(0), y, z], CRYSTAL], { role: 1, tone: 0.55, gap: 0.022, from: 0, to: 0.64 });
    }
    // The data service: a cut crystal.
    const tip = (y: number): Vec => add(CRYSTAL, [0, y, 0]);
    const girdle = Array.from({ length: 9 }, (_, i): Vec => add(CRYSTAL, [Math.cos((i * Math.PI) / 4) * 0.19, 0, Math.sin((i * Math.PI) / 4) * 0.19]));
    b.stroke(girdle, { role: 2, from: 0.66 });
    girdle.slice(0, 8).forEach((g, i) => b.strokes([[tip(0.27), g], [tip(-0.27), g], [tip(0.27), mix(g, girdle[i + 1], 0.5)]], { role: 2, tone: 0.9, from: 0.66 }));
    b.ball(CRYSTAL, 0.075, 300, { role: 2, from: 0.66 });

    // Three stores, each with the twin you can swap it for.
    STORES_Y.forEach((y, s) => {
      const from = 0.82 + s * 0.06;
      for (let k = 0; k < 7; k++) { const a = (k * Math.PI * 2) / 7; b.stroke(arc(add(CRYSTAL, [0.12, y * 0.1, 0]), [1.21, y + Math.sin(a) * 0.09, Math.cos(a) * 0.09], [0, y * 0.12, 0]), { role: 1, tone: 0.55, gap: 0.016, from: 0.68, to: from }); }
      for (const [cx, cz, tone, dash] of [[1.42, 0, 1, undefined], [1.84, -0.1, 0.5, [0.03, 0.03]]] as [number, number, number, [number, number] | undefined][]) {
        const drum = (h: number, r = 0.21) => circle(flat([cx, y + h, cz]), 0, 0, r);
        b.strokes([-0.2, -0.07, 0.07, 0.2].map((h) => drum(h)), { role: 1, tone, gap: 0.014, from, dash });
        b.strokes([drum(0.2, 0.15), drum(0.2, 0.05)], { tone: tone * 0.6, from, dash });
        for (let k = 0; k < 22; k++) { const a = (k * Math.PI) / 11; b.stroke([[cx + Math.cos(a) * 0.21, y - 0.2, cz + Math.sin(a) * 0.21], [cx + Math.cos(a) * 0.21, y + 0.2, cz + Math.sin(a) * 0.21]], { tone: tone * (0.16 + 0.5 * Math.max(0, Math.sin(a + 0.7)) ** 6), gap: 0.026, from }); }
      }
    });
  },
};

/* ── polystore: one record at the centre of a room, casting a different shadow on each wall ── */

const ROOM = 1.0;
const rows = paper([-ROOM, 0, 0], Math.PI / 2);
const documents = paper([0, 0, -ROOM]);
const links = flat([0, -ROOM, 0]);
const NODES: [number, number, number][] = [[0, 0, 0.11], [-0.52, 0.42, 0.07], [0.46, 0.5, 0.085], [0.6, -0.28, 0.07], [-0.36, -0.52, 0.085], [-0.7, -0.12, 0.05], [0.12, 0.72, 0.05], [0.18, -0.68, 0.05]];
const EDGES = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 6], [4, 7], [1, 6], [4, 5], [3, 7]];

export const polystore: Drawing = {
  view: { tilt: 0.46, yaw: -0.7 },
  parts: [
    { at: [0, 0.36, 0], text: "One Frappe record, behind one adapter", order: 0 },
    { at: rows(0, ROOM * 0.86), text: "Its row in MariaDB, written first", order: 0.35 },
    { at: documents(0, ROOM * 0.86), text: "Its flexible fields in MongoDB", order: 0.6 },
    { at: links(0.6, -0.28), text: "Its links in Neo4j", order: 0.85 },
  ],
  draw(b) {
    // The room.
    for (const p of [rows, documents, links]) {
      b.stroke(rect(p, 0, 0, ROOM * 2, ROOM * 2), { tone: 0.55 });
      b.scatter(800, (u, v) => p((u - 0.5) * 2 * ROOM, (v - 0.5) * 2 * ROOM), { tone: 0.12 });
    }
    // The record: a solid block with its fields cut into it.
    const s = 0.24;
    for (const k of [s, s - 0.008]) b.strokes(box([0, 0, 0], k * 2, k * 2, k * 2), { role: 2, from: 0 });
    for (let i = 1; i < 6; i++) b.stroke([[-s, -s + i * 0.08, s], [s, -s + i * 0.08, s], [s, -s + i * 0.08, -s]], { role: 2, tone: 0.65, from: 0 });
    b.ball([0, 0, 0], 0.12, 420, { role: 2, from: 0 });
    b.stroke(circle(flat([0, 0, 0]), 0, 0, 0.5), { role: 2, tone: 0.7, from: 0, dash: [0.05, 0.03] });

    // The light that carries it to each wall.
    const cast = (p: typeof rows, face: (u: number, v: number) => Vec, to: number) => {
      for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) b.stroke([face(u * s, v * s), p(u * 0.78, v * 0.78, 0.01)], { role: 1, tone: 0.34, gap: 0.019, from: 0.06, to });
    };
    cast(rows, (u, v) => [-s, v, -u], 0.33);
    cast(documents, (u, v) => [u, v, -s], 0.58);
    cast(links, (u, v) => [u, -s, -v], 0.83);

    // As a row: a table with one line lit.
    for (let r = 0; r <= 9; r++) b.stroke(poly(rows, [[-0.78, 0.78 - r * (1.56 / 9)], [0.78, 0.78 - r * (1.56 / 9)]]), { tone: r < 2 ? 0.9 : 0.5, from: 0.35 });
    for (const u of [-0.78, -0.42, 0.02, 0.42, 0.78]) b.stroke(poly(rows, [[u, 0.78], [u, -0.78]]), { tone: 0.5, from: 0.35 });
    for (let r = 0; r < 9; r++) for (const [u, w] of [[-0.7, 0.18], [-0.34, 0.26], [0.1, 0.2], [0.5, 0.18]]) b.stroke(poly(rows, [[u, 0.69 - r * (1.56 / 9)], [u + w * (0.6 + ((r * 3 + w * 50) % 5) * 0.09), 0.69 - r * (1.56 / 9)]]), { role: r === 4 ? 1 : 0, tone: r === 4 ? 1 : 0.45, from: 0.35 });
    for (const v of [0.78 - 4 * (1.56 / 9), 0.78 - 5 * (1.56 / 9)]) b.strokes([poly(rows, [[-0.78, v], [0.78, v]]), poly(rows, [[-0.78, v - 0.008], [0.78, v - 0.008]])], { role: 1, from: 0.35 });

    // As a document: braces, and fields nested to different depths.
    for (const sx of [-1, 1]) b.stroke([[0.62, 0.78], [0.72, 0.78], [0.76, 0.7], [0.76, 0.12], [0.84, 0], [0.76, -0.12], [0.76, -0.7], [0.72, -0.78], [0.62, -0.78]].map(([u, v]) => documents(u * sx, v)), { role: 1, from: 0.6 });
    [[0, 0.5], [0, 0.72], [1, 0.4], [1, 0.56], [2, 0.3], [2, 0.42], [1, 0.34], [0, 0.6], [0, 0.44]].forEach(([depth, w], i) => {
      const [u, v] = [-0.52 + depth * 0.16, 0.62 - i * 0.155];
      for (const dv of [0, 0.01]) b.strokes([poly(documents, [[u, v + dv], [u + w * 0.34, v + dv]]), poly(documents, [[u + w * 0.44, v + dv], [u + w, v + dv]])], { role: 1, tone: depth === 2 ? 1 : 0.7, from: 0.6 });
    });

    // As edges: the record's links to its neighbours.
    EDGES.forEach(([i, j]) => b.stroke([links(NODES[i][0], NODES[i][1]), links(NODES[j][0], NODES[j][1])], { role: 1, tone: 0.75, from: 0.85 }));
    NODES.forEach(([u, v, r], i) => {
      b.strokes([circle(links, u, v, r), circle(links, u, v, r * 0.86)], { role: 1, from: 0.85 });
      b.scatter(i ? 40 : 110, (a, q) => links(u + Math.cos(a * 6.283) * Math.sqrt(q) * r * 0.8, v + Math.sin(a * 6.283) * Math.sqrt(q) * r * 0.8), { role: 1, tone: 0.7, from: 0.85 });
    });
  },
};

/* ── NebulaDB: a galaxy with one arm for each way in, the log as its ring, and compressed blocks at the core ── */

const LOG_R = 0.62;
const disc = flat([0, 0, 0]);
/** The stored blocks, turned so two of their sides always face you. */
const BLOCK = { half: 0.24, top: 0.74, turn: 0.4 };
/** A point on one of the three arms, t from the outside in. */
const arm = (n: number, t: number): [r: number, a: number] => [LOG_R + 0.06 + (1 - t) ** 1.15 * 1.16, (n * Math.PI * 2) / 3 + t * 3.1];

export const nebuladb: Drawing = {
  view: { tilt: 0.74, yaw: 0.2 },
  parts: [
    { at: disc(Math.cos(arm(0, 0.12)[1]) * arm(0, 0.12)[0], Math.sin(arm(0, 0.12)[1]) * arm(0, 0.12)[0]), text: "Writes come in by CLI, HTTP or gRPC", order: 0.1 },
    { at: disc(-LOG_R, 0), text: "The write-ahead log takes each one first", order: 0.62 },
    { at: paper([0, BLOCK.top, 0], BLOCK.turn, Math.PI / 2)(BLOCK.half, -BLOCK.half), text: "Then it is compressed into blocks", order: 0.86 },
  ],
  draw(b) {
    for (let n = 0; n < 3; n++) {
      // Dust thrown along the arm, thickest at its spine.
      for (let k = 0; k < 4000; k++) {
        const t = b.rand();
        const [r, a] = arm(n, t);
        const off = (b.rand() + b.rand() + b.rand() - 1.5) * (0.36 - t * 0.2);
        const y = (b.rand() + b.rand() - 1) * (0.16 - t * 0.08);
        b.dot([Math.cos(a) * (r + off), y, -Math.sin(a) * (r + off)], { role: k % 3 ? 0 : 1, tone: 0.18 + 0.82 * Math.exp(-((off * 9) ** 2)) * (0.5 + t * 0.5), from: t * 0.56 });
      }
      // The writes themselves, one behind another.
      for (let k = 0; k < 26; k++) {
        const t = k / 26;
        const [r, a] = arm(n, t);
        const p = paper([Math.cos(a) * r, 0, -Math.sin(a) * r], a + Math.PI / 2 - 0.4, Math.PI / 2);
        b.stroke(rect(p, 0, 0, 0.07, 0.034), { role: 1, from: t * 0.56 });
      }
    }
    // The log: a ring of records, each one closed before the next opens.
    for (let k = 0; k < 44; k++) {
      const [a0, a1] = [(k / 44) * Math.PI * 2, ((k + 0.74) / 44) * Math.PI * 2];
      const from = 0.56 + (k / 44) * 0.14;
      for (const r of [LOG_R, LOG_R - 0.055]) for (const y of [0, 0.006]) b.stroke(circle(flat([0, y, 0]), 0, 0, r, a0, a1), { role: 2, from });
      for (const a of [a0, a1]) b.stroke([disc(Math.cos(a) * LOG_R, Math.sin(a) * LOG_R), disc(Math.cos(a) * (LOG_R - 0.055), Math.sin(a) * (LOG_R - 0.055))], { role: 2, from });
    }
    // The blocks: the deeper they are stored, the tighter they are packed. Only the three faces you can see are drawn.
    let y = BLOCK.top;
    for (let layer = 0; layer < 7; layer++) {
      const h = 0.18 * 0.8 ** layer;
      const ink = { role: 1, from: 0.72 + layer * 0.038 } as const;
      const top = paper([0, y, 0], BLOCK.turn, Math.PI / 2);
      const faces = [BLOCK.turn, BLOCK.turn - Math.PI / 2].map((a) => paper([Math.sin(a) * BLOCK.half, y - h / 2, Math.cos(a) * BLOCK.half], a));
      b.strokes([rect(top, 0, 0, BLOCK.half * 2, BLOCK.half * 2), ...faces.map((f) => rect(f, 0, 0, BLOCK.half * 2, h))], ink);
      b.scatter(150, (u, v) => top((u - 0.5) * BLOCK.half * 1.9, (v - 0.5) * BLOCK.half * 1.9), { ...ink, tone: 0.55 });
      faces.forEach((f, i) => b.scatter(40 + layer * 22, (u, v) => f((u - 0.5) * BLOCK.half * 1.9, (v - 0.5) * h), { ...ink, tone: (0.34 + layer * 0.08) / (1 + i) }));
      y -= h + 0.075 * 0.7 ** layer;
    }
    b.scatter(700, (u, v) => { const [a, r] = [u * Math.PI * 2, LOG_R * 0.94 * Math.sqrt(v)]; return [Math.cos(a) * r, 0, Math.sin(a) * r]; }, { tone: 0.2, from: 0.72 });
  },
};
