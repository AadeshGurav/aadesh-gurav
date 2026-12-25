/** Applied AI drawings: Auto-Ballooning, the RAG Document Assistant, and AlphaForge. */
import { arc, circle, flat, paper, poly, raise, rect, tick, type Drawing, type Plane, type Vec } from "./primitives.ts";

/* ── Auto-Ballooning: a flange drawing on the water, a balloon rising off every dimension, a row for each ── */

const SCALE = 1.22;
const table = flat([-0.1, -1.02, 0.3]);
const sheet: Plane = (u, v, w = 0) => table(u * SCALE, v * SCALE, w);
const report = paper([0.84, 0.5, -0.78], -0.2);

/** Each dimension on the sheet, and how high its balloon floats. Far ones float higher, so none hides another. */
const DIMENSIONS: [u: number, v: number, height: number][] = [
  [-0.98, -0.56, 0.3], [-0.42, -0.46, 0.5], [0.62, -0.46, 0.34], [1.06, -0.2, 0.56], [-0.62, 0.0, 0.74],
  [0.9, 0.2, 0.5], [-1.0, 0.44, 0.84], [-0.2, 0.44, 0.92], [0.37, 0.7, 0.62],
];
const HEAD = 0.1;
const balloon = (i: number): Vec => sheet(...DIMENSIONS[i]);
const row = (i: number): number => 0.36 - i * 0.092;

export const autoBallooning: Drawing = {
  view: { tilt: 0.56, yaw: -0.16 },
  parts: [
    { at: sheet(-1.22, -0.88), text: "A drawing arrives: PDF, scan, DXF or DWG", order: 0 },
    { at: sheet(0.3, -0.86, 0.12), text: "It is cut into overlapping tiles", order: 0.14 },
    { at: balloon(6), text: "The dimensions get numbered balloons", order: 0.32 },
    { at: balloon(3), text: "A second model re-reads the doubtful ones", order: 0.56 },
    { at: report(0.3, -0.58), text: "A person approves the inspection sheet", order: 0.92 },
  ],
  draw(b) {
    const thin = { tone: 0.6 };
    const centre = { tone: 0.6, dash: [0.09, 0.035] as [number, number] };
    b.stroke(rect(sheet, 0, 0, 2.44, 1.76), { role: 1, tone: 0.9 });
    b.stroke(rect(sheet, 0, 0, 2.34, 1.66), { tone: 0.45 });
    b.scatter(1300, (u, v) => sheet((u - 0.5) * 2.44, (v - 0.5) * 1.76), { tone: 0.16 });

    // The flange, face on: rim, boss, bore, and six holes on their pitch circle.
    for (const r of [0.5, 0.21, 0.16]) b.stroke(circle(sheet, -0.5, 0.12, r), { role: 1 });
    b.stroke(circle(sheet, -0.5, 0.12, 0.36), centre);
    for (let i = 0; i < 6; i++) b.stroke(circle(sheet, -0.5 + Math.cos((i * Math.PI) / 3 + 0.52) * 0.36, 0.12 + Math.sin((i * Math.PI) / 3 + 0.52) * 0.36, 0.05), { role: 1 });
    b.strokes([poly(sheet, [[-1.1, 0.12], [0.1, 0.12]]), poly(sheet, [[-0.5, -0.46], [-0.5, 0.7]]), poly(sheet, [[0.2, 0.12], [0.98, 0.12]])], centre);

    // The same flange cut through: plate, hub, hidden bore, hatching.
    b.stroke(poly(sheet, [[0.3, -0.38], [0.44, -0.38], [0.44, -0.09], [0.8, -0.09], [0.8, 0.33], [0.44, 0.33], [0.44, 0.62], [0.3, 0.62], [0.3, -0.38]]), { role: 1 });
    b.strokes([poly(sheet, [[0.3, -0.04], [0.8, -0.04]]), poly(sheet, [[0.3, 0.28], [0.8, 0.28]])], { tone: 0.7, dash: [0.045, 0.03] });
    for (let i = 0; i < 7; i++) b.strokes([poly(sheet, [[0.3, -0.36 + i * 0.045], [0.44, -0.3 + i * 0.045]]), poly(sheet, [[0.3, 0.3 + i * 0.043], [0.44, 0.36 + i * 0.043]])], { tone: 0.5 });

    // Dimension lines with their extension lines, and the title block.
    const dims: [number, number][][] = [
      [[-1, -0.56], [0, -0.56]], [[-1, 0.1], [-1, -0.6]], [[0, 0.1], [0, -0.6]],
      [[0.3, 0.7], [0.44, 0.7]], [[0.3, 0.64], [0.3, 0.76]], [[0.44, 0.64], [0.44, 0.76]],
      [[0.44, -0.46], [0.8, -0.46]], [[0.44, -0.4], [0.44, -0.5]], [[0.8, -0.12], [0.8, -0.5]],
      [[0.9, -0.09], [0.9, 0.33]], [[0.82, -0.09], [0.94, -0.09]], [[0.82, 0.33], [0.94, 0.33]],
      [[1.06, -0.38], [1.06, 0.62]], [[0.46, -0.38], [1.1, -0.38]], [[0.46, 0.62], [1.1, 0.62]],
      [[-0.32, 0.38], [-0.2, 0.44]], [[-0.6, 0.0], [-0.68, -0.08]], [[-0.84, 0.36], [-1.0, 0.44]], [[-0.44, -0.24], [-0.42, -0.46]],
      [[0.34, -0.83], [0.34, -0.6], [1.17, -0.6]], [[0.34, -0.71], [1.17, -0.71]], [[0.78, -0.83], [0.78, -0.6]],
    ];
    b.strokes(dims.map((d) => poly(sheet, d)), thin);

    // Overlapping crop frames, lifting off the sheet.
    for (let i = 0; i < 6; i++) {
      const [cu, cv, from] = [((i % 3) - 1) * 0.78, i < 3 ? 0.4 : -0.4, 0.12 + i * 0.028];
      const tile = raise(sheet, 0.1 + (i % 2) * 0.05);
      b.stroke(rect(tile, cu, cv, 0.88, 0.94), { role: 1, tone: 0.32, gap: 0.014, from });
      for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const [x, y] = [cu + su * 0.44, cv + sv * 0.47];
        b.stroke(poly(tile, [[x - su * 0.1, y], [x, y], [x, y - sv * 0.1]]), { role: 1, from });
      }
    }

    // The balloons, one after another. Two get a second ring: read again by the other model.
    DIMENSIONS.forEach(([u, v, height], i) => {
      const from = 0.3 + i * 0.03;
      const at = balloon(i);
      const head = paper(at);
      b.stroke([sheet(u, v), sheet(u, v, height - HEAD)], { role: 2, tone: 0.85, from: from - 0.03, to: from });
      b.stroke(circle(sheet, u, v, 0.025), { role: 2, from: from - 0.03 });
      b.strokes([circle(head, 0, 0, HEAD), circle(head, 0, 0, HEAD - 0.007)], { role: 2, from });
      b.scatter(60, (a, r) => head(Math.cos(a * 6.283) * Math.sqrt(r) * 0.085, Math.sin(a * 6.283) * Math.sqrt(r) * 0.085), { role: 2, tone: 0.4, from });
      if (i === 3 || i === 7) b.stroke(circle(head, 0, 0, 0.15), { role: 1, from: 0.56, dash: [0.05, 0.03] });
      // Its thread to its own row in the inspection sheet.
      b.stroke(arc(at, report(-0.45, row(i)), [-0.1, 0.36 - i * 0.03, 0.2]), { role: 1, tone: 0.4, gap: 0.026, from: from + 0.02, to: 0.7 + i * 0.022 });
    });

    // The inspection sheet: balloon, nominal, tolerance, measured.
    b.stroke(rect(report, 0, 0, 1.12, 1.46), { role: 1, tone: 0.9 });
    b.scatter(500, (u, v) => report((u - 0.5) * 1.12, (v - 0.5) * 1.46), { tone: 0.16 });
    b.strokes([poly(report, [[-0.47, 0.6], [0.1, 0.6]]), poly(report, [[-0.56, 0.48], [0.56, 0.48]])], { tone: 0.75 });
    for (let i = 0; i < 9; i++) {
      const from = 0.7 + i * 0.022;
      b.stroke(circle(report, -0.45, row(i), 0.03), { role: 2, from });
      b.strokes([poly(report, [[-0.35, row(i)], [-0.12, row(i)]]), poly(report, [[-0.03, row(i)], [0.13, row(i)]]), poly(report, [[0.22, row(i)], [0.45, row(i)]])], { role: 1, tone: 0.8, from });
    }
    for (const w of [0.02, 0.028]) b.strokes(tick(raise(report, w), 0.3, -0.58, 0.13), { role: 2, from: 1 });
  },
};

/* ── RAG Document Assistant: the documents, the model and the answer never leave one laptop ── */

const deck = flat([0, -0.86, 0.24]);
const screen = paper([0, 0.02, -0.72], 0, 0.2);
const page = (i: number): Plane => paper([-1.12 + i * 0.27, -0.44 + i * 0.06, 1.1 - i * 0.26], -0.3 + i * 0.04, 0.05);
/** The model: four layers of a small network, hanging over the keys. */
const LAYERS = [4, 6, 6, 3];
const neuron = (l: number, n: number): Vec => [0.22 + l * 0.29, -0.24 + (n - (LAYERS[l] - 1) / 2) * 0.18, 0.46 - l * 0.1];

export const ragAssistant: Drawing = {
  view: { tilt: 0.3, yaw: 0.36 },
  parts: [
    { at: page(0)(-0.33, 0.44), text: "Your documents", order: 0 },
    { at: [-0.3, 0.1, 0.8], text: "The passages that match the question", order: 0.25 },
    { at: neuron(2, 5), text: "A local model, running in Ollama", order: 0.55 },
    { at: screen(0.9, 0.74), text: "The answer, on the same machine", order: 0.78 },
  ],
  draw(b) {
    // The laptop.
    b.stroke(rect(deck, 0, 0, 2.6, 1.7, 0.1), { role: 1, tone: 0.8 });
    b.stroke(rect(flat([0, -0.93, 0.24]), 0, 0, 2.6, 1.7, 0.1), { tone: 0.6 });
    b.scatter(600, (u, v) => deck((u - 0.5) * 2.56, (v - 0.5) * 1.66), { tone: 0.12 });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) b.stroke(rect(deck, (c - 6.5) * 0.164, 0.6 - r * 0.15, 0.128, 0.11), { tone: 0.36, gap: 0.02 });
    b.stroke(rect(deck, 0, -0.52, 0.76, 0.4, 0.03), { tone: 0.5 });
    b.stroke(rect(screen, 0, 0, 2.6, 1.66, 0.07), { role: 1, tone: 0.8 });
    b.stroke(rect(screen, 0, 0, 2.46, 1.52, 0.03), { tone: 0.5 });
    b.scatter(600, (u, v) => screen((u - 0.5) * 2.46, (v - 0.5) * 1.52), { tone: 0.12 });

    // The documents, fanned in front. A few passages in them match, and lift off the page.
    for (let i = 0; i < 3; i++) {
      const p = page(i);
      b.stroke(poly(p, [[-0.33, -0.44], [-0.33, 0.44], [0.21, 0.44], [0.33, 0.32], [0.33, -0.44], [-0.33, -0.44]]), { role: 1, tone: 0.95 - i * 0.14, from: 0.02 * i });
      b.stroke(poly(p, [[0.21, 0.44], [0.21, 0.32], [0.33, 0.32]]), { role: 1, tone: 0.6, from: 0.02 * i });
      for (let l = 0; l < 9; l++) {
        const y = 0.24 - l * 0.074;
        const match = (l * 3 + i * 5) % 7 === 1;
        b.stroke(poly(p, [[-0.25, y], [l % 4 === 3 ? 0.02 : 0.24, y]]), { role: match ? 2 : 0, tone: match ? 1 : 0.42 - i * 0.07, from: 0.08 + i * 0.03 });
        if (!match) continue;
        for (let k = 0; k < 4; k++) b.stroke(arc(p(-0.1 + k * 0.1, y), neuron(0, k), [-0.05, 0.42 - i * 0.05, 0.12]), { role: 1, tone: 0.42, gap: 0.02, from: 0.14 + i * 0.04, to: 0.5 });
      }
    }

    LAYERS.forEach((size, l) => {
      const from = 0.5 + l * 0.05;
      for (let n = 0; n < size; n++) {
        b.ball(neuron(l, n), 0.042, 110, { role: 2, from });
        if (l + 1 < LAYERS.length) for (let m = 0; m < LAYERS[l + 1]; m++) b.stroke([neuron(l, n), neuron(l + 1, m)], { role: 1, tone: 0.42, gap: 0.02, from, to: from + 0.05 });
      }
    });

    // The answer writes itself on the screen, with its citations marked.
    for (let k = 0; k < 6; k++) b.stroke(arc(neuron(3, k % 3), screen(0.75 - k * 0.08, 0.3 - k * 0.1), [0.12, 0.1, -0.1], 20), { role: 1, tone: 0.36, gap: 0.022, from: 0.65, to: 0.74 });
    [1.62, 1.74, 1.3, 0, 1.68, 1.78, 1.5, 1.72, 0.9].forEach((w, l) => {
      if (!w) return;
      const [y, from] = [0.54 - l * 0.125, 0.74 + l * 0.028];
      b.strokes([0, -0.014].map((d) => poly(screen, [[-1.0, y + d], [-1.0 + w, y + d]])), { role: 1, tone: 0.8, from, to: from + 0.02 });
      if (l === 2 || l === 6 || l === 8) b.stroke(rect(screen, -1.0 + w + 0.08, y, 0.066, 0.066), { role: 2, from: from + 0.02 });
    });
  },
};

/* ── AlphaForge: the whole market in at the top, one human yes at the bottom ── */

const funnelRadius = (y: number): number => 0.1 + 1.42 * Math.max(0, (y + 0.98) / 1.9) ** 1.5;
const ring = (y: number, r = funnelRadius(y)): Vec[] => circle(flat([0, y, 0]), 0, 0, r);
const GATES = [0.28, -0.2, -0.6];
/** How deep each strand of the market gets before a gate stops it: 63 at the scanners, 4 at the review, 1 through. */
const reach = (s: number): number => (s % 14 !== 0 ? GATES[0] : s === 28 ? -0.88 : s % 28 === 0 ? GATES[2] : GATES[1]);

export const alphaForge: Drawing = {
  view: { tilt: 0.36, yaw: 0 },
  parts: [
    { at: [-1.2, 1.12, 0.95], text: "The market, held in DuckDB", order: 0 },
    { at: [funnelRadius(GATES[0]), GATES[0], 0], text: "Scanners with fixed rules drop most of it", order: 0.36 },
    { at: [-funnelRadius(GATES[1]) - 0.33, GATES[1], 0], text: "Two models critique what is left", order: 0.56 },
    { at: [funnelRadius(GATES[2]), GATES[2], 0], text: "A risk gate that fails closed", order: 0.74 },
    { at: [0.19, -1.06, 0], text: "I confirm each plan by hand", order: 0.95 },
  ],
  draw(b) {
    // A day of candles around the rim.
    let price = 0;
    for (let c = 0; c < 48; c++) {
      const a = (c / 48) * Math.PI * 2;
      const move = (b.rand() - 0.5) * 0.3 - price * 0.35;
      const [o, h] = [1.0 + price, Math.max(0.05, Math.abs(move))];
      price += move;
      const p = paper([Math.cos(a) * 1.56, o + move / 2, Math.sin(a) * 1.56], a - Math.PI / 2);
      const up = move > 0;
      b.stroke(rect(p, 0, 0, 0.1, h), { role: up ? 1 : 0, tone: up ? 1 : 0.6, from: 0.02 });
      if (up) b.scatter(Math.round(h * 190), (u, v) => p((u - 0.5) * 0.09, (v - 0.5) * h), { role: 1, tone: 0.55, from: 0.02 });
      b.strokes([poly(p, [[0, h / 2], [0, h / 2 + 0.05 + b.rand() * 0.07]]), poly(p, [[0, -h / 2], [0, -h / 2 - 0.05 - b.rand() * 0.07]])], { role: up ? 1 : 0, tone: 0.75, from: 0.02 });
    }

    // The market spiralling in. Almost every strand ends at the first gate.
    for (let s = 0; s < 70; s++) {
      const [top, end, a0] = [0.86, reach(s), (s / 70) * Math.PI * 2];
      const through = end < GATES[0];
      const path = Array.from({ length: 60 }, (_, i): Vec => {
        const y = top + (end - top) * (i / 59);
        const a = a0 + ((top - y) / 1.8) * 5.2;
        return [Math.cos(a) * funnelRadius(y), y, Math.sin(a) * funnelRadius(y)];
      });
      b.stroke(path, { role: through ? 1 : 0, tone: through ? 1 : 0.5, gap: through ? 0.0092 : 0.018, from: 0.04, to: 0.04 + ((top - end) / 1.8) * 0.9 });
    }
    GATES.forEach((y, i) => {
      const from = [0.36, 0.56, 0.74][i];
      b.strokes([ring(y), ring(y, funnelRadius(y) + 0.035)], { role: 1, tone: 0.95, from });
      b.stroke(ring(y, funnelRadius(y) + 0.1), { tone: 0.3, from, dash: [0.03, 0.04] });
    });
    // The two reviewers, facing each other across their gate.
    for (const sx of [-1, 1]) b.ball([sx * (funnelRadius(GATES[1]) + 0.24), GATES[1], 0], 0.09, 260, { role: 1, from: 0.56 });
    // My confirmation, last.
    for (const w of [0, 0.01]) b.strokes(tick(paper([0, -1.06, w]), 0, 0, 0.19), { role: 2, from: 1 });
    b.stroke(ring(-1.27, 0.34), { role: 2, tone: 0.6, from: 1, dash: [0.04, 0.05] });
  },
};
