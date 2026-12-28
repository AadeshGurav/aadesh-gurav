/** Applied AI drawings: the RAG Document Assistant, and AlphaForge. */
import { arc, circle, flat, paper, poly, rect, tick, type Drawing, type Plane, type Vec } from "./primitives.ts";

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
