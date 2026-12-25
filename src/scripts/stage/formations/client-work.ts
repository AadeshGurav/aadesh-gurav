/** Client drawings: GPOSR, Senderrr and tiffin. */
import { arc, circle, flat, paper, poly, raise, rect, tick, type Builder, type Drawing, type Ink, type Plane, type Vec } from "./primitives.ts";

/** A phone: a rounded body with some thickness, its screen, and the speaker slot. */
function phone(b: Builder, p: Plane, w: number, h: number, ink: Ink): void {
  for (const [back, tone] of [[0, 1], [0.03, 0.5], [0.06, 0.6]]) b.stroke(rect(raise(p, -back), 0, 0, w, h, w * 0.17), { ...ink, tone });
  b.stroke(rect(p, 0, 0, w * 0.9, h * 0.94, w * 0.13), { ...ink, tone: 0.5 });
  b.stroke(poly(p, [[-w * 0.1, h * 0.432], [w * 0.1, h * 0.432]]), { ...ink, tone: 0.9 });
  b.scatter(Math.round(w * h * 700), (u, v) => p((u - 0.5) * w * 0.88, (v - 0.5) * h * 0.92), { ...ink, tone: 0.14 });
}

/** A QR code: three finder squares, and cells enough to read as one. */
function qr(b: Builder, p: Plane, cu: number, cv: number, size: number, ink: Ink): void {
  const n = 15;
  const cell = size / n;
  const at = (i: number): number => (i - (n - 1) / 2) * cell;
  for (const [i, j] of [[2, 2], [n - 3, 2], [2, n - 3]]) b.strokes([rect(p, cu + at(i), cv - at(j), cell * 5, cell * 5), rect(p, cu + at(i), cv - at(j), cell * 2, cell * 2), rect(p, cu + at(i), cv - at(j), cell, cell)], ink);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if ((i < 6 && (j < 6 || j > n - 7)) || (i > n - 7 && j < 6) || b.rand() > 0.5) continue;
    for (const [du, dv] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) b.dot(p(cu + at(i) + du * cell, cv - at(j) + dv * cell), ink);
  }
}

/* ── GPOSR: a village on the Konkan coast, a payment, and the person who approves it ── */

/** The hill the village stands on. */
const hill = (x: number, z: number): number => -0.3 + 0.72 * Math.exp(-((x / 1.05) ** 2) - ((z + 0.75) / 0.6) ** 2) + 0.05 * Math.sin(x * 3.1 + z * 2);
const HOMES: [x: number, z: number, yaw: number, size: number][] = [
  [0, -0.72, 0.1, 1.15], [-0.52, -0.62, 0.45, 1], [0.52, -0.66, -0.35, 1], [-0.95, -0.42, 0.2, 0.9], [0.98, -0.5, -0.5, 0.9],
  [-0.28, -0.26, -0.25, 1.05], [0.34, -0.22, 0.3, 1.05],
];
const upi = paper([-0.86, -0.72, 0.72], 0.32, 0.05);
const receipt = paper([-0.02, -0.82, 0.86], 0, 0.05);
const ledger = paper([0.88, -0.7, 0.66], -0.36, 0.05);

function home(b: Builder, [x, z, yaw, k]: (typeof HOMES)[number], order: number): void {
  const [w, d, wall, roof] = [0.17 * k, 0.12 * k, 0.13 * k, 0.12 * k];
  const p = paper([x, hill(x, z), z], yaw);
  const [ew, ed] = [w + 0.035, d + 0.045];
  b.strokes([-1, 1].flatMap((s) => [poly(raise(p, s * d), [[-w, 0], [w, 0], [w, wall], [-w, wall], [-w, 0]])]), { tone: 0.6, from: order });
  b.stroke([p(-w - 0.02, wall + roof), p(w + 0.02, wall + roof)], { role: 1, from: order });
  // Tiled roof: one line for each course of tiles, front and back.
  for (let i = 0; i <= 12; i++) {
    const u = -ew + (i / 12) * ew * 2;
    b.stroke([p(u, wall - 0.02, ed), p(u * 0.95, wall + roof)], { role: 1, tone: i % 12 ? 0.55 : 1, from: order });
    if (i % 3 === 0) b.stroke([p(u, wall - 0.02, -ed), p(u * 0.95, wall + roof)], { role: 1, tone: 0.3, from: order });
  }
  b.stroke([p(-ew, wall - 0.02, ed), p(ew, wall - 0.02, ed)], { role: 1, tone: 0.9, from: order });
  b.stroke(poly(raise(p, d), [[-0.028, 0], [-0.028, wall * 0.72], [0.028, wall * 0.72], [0.028, 0]]), { role: 1, tone: 0.9, from: order });
}

function palm(b: Builder, x: number, z: number, height: number, bend: number): void {
  const foot: Vec = [x, hill(x, z), z];
  const top: Vec = [x + bend, foot[1] + height, z];
  b.stroke(arc(foot, top, [-bend * 0.45, 0, 0]), { tone: 0.75 });
  for (let f = 0; f < 9; f++) {
    const a = (f / 9) * Math.PI * 2;
    const tip: Vec = [top[0] + Math.cos(a) * 0.27, top[1] - 0.07 + (f % 3) * 0.05, top[2] + Math.sin(a) * 0.27];
    const rib = arc(top, tip, [0, 0.14, 0], 14);
    b.stroke(rib, { tone: 0.8 });
    rib.forEach((q, i) => i > 2 && b.stroke([q, [q[0], q[1] - 0.075 * Math.sin((i / 14) * Math.PI), q[2]]], { tone: 0.4, gap: 0.016 }));
  }
}

export const gposr: Drawing = {
  view: { tilt: 0.24, yaw: 0.06 },
  parts: [
    { at: [0, hill(0, -0.72) + 0.31, -0.72], text: "Homes billed for property and water tax", order: 0.05 },
    { at: upi(-0.19, 0.36), text: "The citizen pays by UPI and uploads the proof", order: 0.34 },
    { at: receipt(0.27, -0.12, 0.03), text: "OCR reads the proof", order: 0.58 },
    { at: ledger(0.206, -0.38, 0.24), text: "A person approves it", order: 0.8 },
    { at: ledger(0.36, 0.42), text: "The village's own Google Sheet is updated", order: 0.96 },
  ],
  draw(b) {
    for (let r = 0; r < 17; r++) {
      const z = -1.45 + r * 0.115;
      const half = 1.5 - r * 0.02;
      b.stroke(Array.from({ length: 60 }, (_, i): Vec => { const x = -half + (i / 59) * half * 2; return [x, hill(x, z), z]; }), { tone: 0.3 + 0.02 * r, gap: 0.015 });
    }
    HOMES.forEach((h, i) => home(b, h, i * 0.012));
    palm(b, -0.74, -0.86, 0.62, 0.13); palm(b, 0.74, -0.98, 0.7, -0.15); palm(b, 1.24, -0.3, 0.52, 0.1); palm(b, -1.26, -0.24, 0.48, -0.08);

    // Every home's payment goes to the same place.
    HOMES.forEach(([x, z], i) => b.stroke(arc([x, hill(x, z) + 0.1, z + 0.14], upi(0, 0.12), [-0.1, 0.34, 0.3]), { role: 1, tone: 0.32, gap: 0.028, from: 0.12 + i * 0.01, to: 0.3 }));
    phone(b, upi, 0.46, 0.86, { role: 1, from: 0.34 });
    qr(b, raise(upi, 0.01), 0, 0.08, 0.32, { role: 1, from: 0.36 });
    b.stroke(rect(upi, 0, -0.25, 0.28, 0.09, 0.03), { role: 1, tone: 0.8, from: 0.38 });

    // The proof, and the line that reads it.
    b.stroke(arc(upi(0.24, 0), receipt(-0.21, 0.02), [0, 0.2, 0.12]), { role: 1, tone: 0.8, from: 0.4, to: 0.5 });
    const torn = Array.from({ length: 13 }, (_, i): [number, number] => [0.2 - i * (0.4 / 12), -0.32 + (i % 2) * 0.03]);
    b.stroke(poly(receipt, [[-0.2, -0.32], [-0.2, 0.32], [0.2, 0.32], ...torn]), { role: 1, tone: 0.95, from: 0.5 });
    [0.24, 0.16, 0.1, 0.04, -0.02].forEach((v, i) => b.stroke(poly(receipt, [[-0.15, v], [i === 1 ? 0.02 : 0.15 - i * 0.03, v]]), { tone: 0.55, from: 0.52 }));
    b.stroke(rect(receipt, 0.02, -0.15, 0.27, 0.11), { role: 1, from: 0.6 });
    b.strokes([poly(raise(receipt, 0.03), [[-0.27, -0.12], [0.27, -0.12]]), poly(raise(receipt, 0.03), [[-0.27, -0.127], [0.27, -0.127]])], { role: 2, tone: 0.8, from: 0.6 });

    // The ledger, and the approval that comes before it.
    b.stroke(arc(receipt(0.21, 0), ledger(-0.34, -0.05), [0, 0.2, 0.1]), { role: 1, tone: 0.8, from: 0.64, to: 0.76 });
    b.stroke(rect(ledger, 0, 0, 0.78, 0.9), { role: 1, tone: 0.95, from: 0.9 });
    for (let r = 0; r <= 9; r++) b.stroke(poly(ledger, [[-0.39, 0.33 - r * 0.082], [0.39, 0.33 - r * 0.082]]), { tone: 0.4, from: 0.9 });
    for (const u of [-0.24, 0.06, 0.24]) b.stroke(poly(ledger, [[u, 0.45], [u, -0.45]]), { tone: 0.4, from: 0.9 });
    for (let r = 0; r < 9; r++) b.strokes([poly(ledger, [[-0.2, 0.29 - r * 0.082], [-0.2 + 0.1 + ((r * 5) % 4) * 0.035, 0.29 - r * 0.082]]), poly(ledger, [[0.1, 0.29 - r * 0.082], [0.2, 0.29 - r * 0.082]])], { role: 1, tone: 0.75, from: 0.9 + r * 0.011 });
    for (const w of [0.24, 0.232]) b.strokes(tick(raise(ledger, w), 0, -0.24, 0.21), { role: 2, from: 0.8 });
    b.stroke(circle(raise(ledger, 0.24), 0, -0.24, 0.25), { role: 2, tone: 0.6, from: 0.8, dash: [0.03, 0.022] });
  },
};

/* ── Senderrr: one phone at the focus of a dish, 175 chat bubbles on it ── */

export const GROUPS = 175;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Where a group's bubble hangs: a sunflower head, dished toward you. The send ripples outward. */
function group(g: number): { at: Vec; out: number; turn: number } {
  const [out, turn] = [0.111 * Math.sqrt(g + 40), (g + 40) * GOLDEN];
  return { at: [Math.cos(turn) * out, Math.sin(turn) * out, -0.5 + 0.3 * out ** 2], out, turn };
}

const sender = paper([0, 0, -0.16]);

export const senderrr: Drawing = {
  view: { tilt: 0.1, yaw: -0.36 },
  parts: [
    { at: sender(-0.29, 0.5), text: "One sender, run by one person", order: 0 },
    { at: sender(0.12, -0.16), text: "Every send is paced and has its own key", order: 0.04 },
    { at: group(118).at, text: "175–200 WhatsApp groups, each messaged once", order: 0.8 },
  ],
  draw(b) {
    phone(b, sender, 0.62, 1.2, { role: 2, from: 0 });
    // The message on its screen, and the lock beside the send button.
    const say = raise(sender, 0.02);
    for (const [v, w] of [[0.3, 0.4], [0.12, 0.34], [-0.03, 0.4]]) {
      b.stroke(rect(say, 0.02, v, w, 0.11, 0.035), { role: 0, tone: 0.8 });
      b.stroke(poly(say, [[0.02 - w / 2 + 0.05, v], [0.02 + w / 2 - 0.08, v]]), { role: 0, tone: 0.55 });
    }
    b.strokes([rect(say, 0.12, -0.33, 0.13, 0.1, 0.015), [...circle(say, 0.12, -0.28, 0.042, 0, Math.PI)]], { role: 2, from: 0 });
    b.strokes([circle(say, -0.1, -0.33, 0.075), poly(say, [[-0.13, -0.3], [-0.055, -0.33], [-0.13, -0.36], [-0.115, -0.33], [-0.13, -0.3]])], { role: 2, from: 0 });

    for (let g = 0; g < GROUPS; g++) {
      const { at, out, turn } = group(g);
      const from = g / (GROUPS - 1);
      const lean = Math.atan(0.6 * out);
      const p = paper(at, -Math.cos(turn) * lean, Math.sin(turn) * -lean);
      const [w, h] = [0.076, 0.052];
      // A chat bubble: rounded box, tail at the lower left, two lines of text.
      b.stroke([...rect(p, 0, 0, w * 2, h * 2, 0.03)], { role: 1, tone: 1, from });
      b.stroke(poly(p, [[-w * 0.62, -h], [-w * 0.86, -h * 1.75], [-w * 0.15, -h]]), { role: 1, tone: 1, from });
      b.strokes([poly(p, [[-w * 0.6, h * 0.3], [w * 0.6, h * 0.3]]), poly(p, [[-w * 0.6, -h * 0.3], [w * 0.2, -h * 0.3]])], { role: 1, tone: 0.55, from });
      // The path its one message takes.
      const start: Vec = [Math.cos(turn) * 0.2, Math.sin(turn) * 0.2, -0.3];
      b.stroke([start, [at[0] * 0.93, at[1] * 0.93, at[2] - 0.02]], { tone: 0.3, gap: 0.05, from: from * 0.9, to: from });
    }
  },
};

/* ── tiffin: a coupon, a phone that scans it with no network, and the carrier it all ends up in ── */

const TINS: Vec = [0.62, -1.05, -0.12];
const [TIN_R, TIN_H] = [0.6, 0.46];
/** A tin's wall: narrow at the foot, straight, then a lip that holds the next one. */
const wall = (t: number): number => TIN_R * (t < 0.24 ? 0.8 + 0.2 * Math.sin((t / 0.24) * (Math.PI / 2)) : t > 0.9 ? 1.05 : 1);
const coupon = paper([-0.86, -0.94, 0.72], 0.3, 0.5);
const scanner = paper([-0.82, 0.22, 0.4], 0.3, -0.06);

export const tiffin: Drawing = {
  view: { tilt: 0.26, yaw: -0.08 },
  parts: [
    { at: coupon(-0.38, 0.16), text: "A meal coupon with a QR code", order: 0.02 },
    { at: scanner(-0.24, 0.42), text: "A phone scans it, network or not", order: 0.22 },
    { at: [-0.06, 0.95, 0.2], text: "Scans wait, then sync to Firestore", order: 0.5 },
    { at: [TINS[0] + TIN_R + 0.08, TINS[1] + TIN_H * 1.5, TINS[2]], text: "Security rules hold the three roles apart", order: 0.94 },
  ],
  draw(b) {
    // Three tins, one for each role: admin, counter, scanner. Lit as steel.
    for (let t = 0; t < 3; t++) {
      const y = TINS[1] + t * (TIN_H + 0.025);
      const from = 0.72 + t * 0.07;
      const rim = (h: number, r: number): Vec[] => circle(flat([TINS[0], y + h, TINS[2]]), 0, 0, r);
      b.strokes([rim(0, wall(0)), rim(TIN_H * 0.88, wall(0.5)), rim(TIN_H * 0.92, wall(1)), rim(TIN_H, wall(1))], { role: 1, tone: 0.9, from });
      // Spun steel: rings of light, brightest down two long highlights.
      for (let k = 1; k < 13; k++) for (let i = 0; i < 230; i++) {
        const a = (i / 230) * Math.PI * 2;
        const shine = Math.exp(-(((a - 2.05) / 0.2) ** 2)) + 0.55 * Math.exp(-(((a - 0.95) / 0.13) ** 2));
        const r = wall((k / 13) * 0.88);
        b.dot([TINS[0] + Math.cos(a) * r, y + (k / 13) * 0.88 * TIN_H, TINS[2] + Math.sin(a) * r], { role: 1, tone: 0.13 + shine * 0.86, from });
      }
    }
    // The lid, domed, with its knob.
    const top = TINS[1] + 3 * (TIN_H + 0.025);
    for (let k = 0; k < 9; k++) b.stroke(circle(flat([TINS[0], top + 0.15 * Math.cos((k / 9) * (Math.PI / 2)) , TINS[2]]), 0, 0, (TIN_R + 0.01) * Math.sin(((k + 0.6) / 9) * (Math.PI / 2))), { role: 1, tone: 0.25 + 0.5 * (k / 8), from: 0.92 });
    b.ball([TINS[0], top + 0.2, TINS[2]], 0.05, 160, { role: 1, from: 0.92 });
    // The clamp that keeps the three apart and the whole thing shut: the rules.
    const [x0, x1, y0, y1] = [TINS[0] - TIN_R - 0.08, TINS[0] + TIN_R + 0.08, TINS[1] - 0.05, top + 0.02];
    for (const dz of [-0.045, 0.045]) {
      const z = TINS[2] + dz;
      b.stroke([[x0, y1, z], [x0, y0, z], [x1, y0, z], [x1, y1, z]], { role: 2, from: 0.94 });
      b.stroke(arc([x0, y1, z], [x1, y1, z], [0, 0.86, 0], 40), { role: 2, from: 0.96 });
    }
    for (const x of [x0, x1]) for (const v of [0.5, 1.5, 2.5]) b.stroke(rect(paper([x, TINS[1] + v * (TIN_H + 0.025), TINS[2]], Math.PI / 2), 0, 0, 0.09, 0.11, 0.02), { role: 2, from: 0.95 });

    // The coupon, with its tear line.
    b.stroke(poly(coupon, [[-0.4, 0.22], [0.14, 0.22], [0.16, 0.19], [0.18, 0.22], [0.4, 0.22], [0.4, -0.22], [0.18, -0.22], [0.16, -0.19], [0.14, -0.22], [-0.4, -0.22], [-0.4, 0.22]]), { role: 1, tone: 1, from: 0 });
    b.stroke(poly(coupon, [[0.16, 0.17], [0.16, -0.17]]), { tone: 0.7, dash: [0.022, 0.022] });
    qr(b, coupon, -0.16, 0, 0.34, { role: 1, from: 0.04 });
    b.strokes([0.1, 0.03, -0.04].map((v, i) => poly(coupon, [[0.21, v], [0.35 - i * 0.03, v]])), { tone: 0.6 });

    // The scanner, its beam, and a tick for the meal.
    phone(b, scanner, 0.52, 0.98, { role: 1, from: 0.2 });
    qr(b, raise(scanner, 0.01), 0, 0.06, 0.25, { role: 1, tone: 0.8, from: 0.22 });
    for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) b.stroke(poly(raise(scanner, 0.01), [[su * 0.18, 0.06 + sv * 0.12], [su * 0.18, 0.06 + sv * 0.18], [su * 0.12, 0.06 + sv * 0.18]]), { role: 2, tone: 0.9, from: 0.2 });
    b.strokes(tick(raise(scanner, 0.01), 0, -0.3, 0.075), { role: 1, from: 0.26 });
    for (let k = 0; k < 9; k++) b.stroke([scanner(-0.2 + k * 0.05, -0.49), coupon(-0.33 + k * 0.042, 0.17)], { role: 1, tone: 0.3, gap: 0.02, from: 0.16, to: 0.06 });

    // Scans queue in the air until the network is back.
    const path = arc(scanner(0.3, 0.3), [TINS[0] - 0.1, top + 0.16, TINS[2]], [0, 0.72, 0.2], 60);
    b.stroke(path, { role: 1, tone: 0.45, from: 0.3, to: 0.7, dash: [0.045, 0.035] });
    for (let k = 0; k < 7; k++) {
      const i = 6 + k * 7;
      const p = paper(path[i], 0.34 - k * 0.06);
      b.stroke(rect(p, 0, 0, 0.1, 0.1, 0.02), { role: 1, from: 0.32 + k * 0.055 });
      b.stroke(poly(p, [[-0.022, 0.002], [-0.005, -0.018], [0.025, 0.02]]), { role: 1, from: 0.32 + k * 0.055 });
    }
  },
};

