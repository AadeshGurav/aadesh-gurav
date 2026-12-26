/**
 * Ratnagiri's real landmarks at full size, built in code. Outlines come from OpenStreetMap, the lighthouse's height and
 * markings from the official light lists, and the rest was measured off photos against those: the palace front, for
 * one, is 42.5 m wide on the map, which puts its windows at 3.2 m and its tower at 14 m. The sides no photo shows are
 * a best reading of the outline.
 *
 * What the jet can hit, and where no house or tree may stand, is in landmarks.json, which the map tools read too.
 */

import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, Group, Mesh, ShaderMaterial, ShapeUtils, Vector2, Vector3, type IUniform } from "three";
import { AIR_GLSL, CLOUD_GLSL, LIGHT_GLSL, PHOTO_GLSL } from "./land-shader.ts";
import sites from "./landmarks.json" with { type: "json" };

/** What a surface is made of. The numbers are read by the shader below. */
const S = {
  red: 0, // laterite blocks under red paint
  basalt: 1, // the fort's dark blocks with pale joints
  laterite: 2,
  trim: 3, // weathered cornices
  tile: 4,
  wood: 5,
  white: 6,
  crimson: 7,
  black: 8,
  gold: 9,
  tin: 10,
  arch: 11, // a window or door under an arch, drawn on one flat panel
  glazed: 12, // a closed-in verandah
  rail: 13, // stone balusters you can see between
  concrete: 14,
  flag: 15,
  mast: 16, // steel lattice in red and white bands
  spire: 17, // carved temple tower
  dark: 18, // an open doorway
  lamp: 19,
  window: 20,
} as const;
type Skin = (typeof S)[keyof typeof S];
type P3 = [number, number, number];
type P2 = [number, number];

const rad = (deg: number) => (deg * Math.PI) / 180;
const circle = (r: number, n: number, x = 0, z = 0): P2[] => Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * Math.PI * 2) * r, z + Math.cos((i / n) * Math.PI * 2) * r]);
/** A square with its corners cut off. */
const octagon = (half: number, cut: number, z = 0): P2[] => [[-half, half - cut], [cut - half, half], [half - cut, half], [half, half - cut], [half, cut - half], [half - cut, -half], [cut - half, -half], [-half, cut - half]].map(([x, d]) => [x, d + z]);
/** The stepped plan of a temple tower. */
const stepped = (r: number): P2[] => [0, 1, 2, 3].flatMap((k) => ([[-0.36, 1], [0.36, 1], [0.36, 0.88], [0.62, 0.88], [0.62, 0.74], [0.74, 0.74]] as P2[]).map(([x, z]): P2 => (k === 0 ? [x * r, z * r] : k === 1 ? [z * r, -x * r] : k === 2 ? [-x * r, -z * r] : [-z * r, x * r])));

/**
 * Collects triangles. Shapes are given in metres from the current spot: x to the right as you face the front, y up, z
 * out towards you. `turn` follows the same rule as buildings in town.bin.
 */
function createKit() {
  const position: number[] = [];
  const normal: number[] = [];
  const on: number[] = [];
  const size: number[] = [];
  const skins: number[] = [];
  const index: number[] = [];
  let [ox, oy, oz, c, s] = [0, 0, 0, 1, 0];

  const kit = {
    place(x: number, y: number, z: number, turn = 0) {
      [ox, oy, oz, c, s] = [x, y, z, Math.cos(turn), Math.sin(turn)];
    },
    /** Works from a spot measured in the current frame, then returns to it. */
    within(x: number, y: number, z: number, turn: number, draw: () => void) {
      const was = [ox, oy, oz, c, s];
      const now = Math.atan2(s, c) + turn;
      kit.place(ox + x * c - z * s, oy + y, oz + x * s + z * c, now);
      draw();
      [ox, oy, oz, c, s] = was;
    },
    /** `uv` is metres along and up; `normals` are only needed for round things. */
    quad(points: P3[], skin: Skin, uv: P2[], w = 0, h = 0, normals?: P3[]) {
      const base = skins.length;
      const [a, b] = points;
      const d = points[points.length - 1];
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const flat: P3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      points.forEach(([x, y, z], i) => {
        const [nx, ny, nz] = normals?.[i] ?? flat;
        const long = Math.hypot(nx, ny, nz) || 1;
        position.push(ox + x * c - z * s, oy + y, oz + x * s + z * c);
        normal.push((nx * c - nz * s) / long, ny / long, (nx * s + nz * c) / long);
        on.push(...uv[i]);
        size.push(w, h);
        skins.push(skin);
      });
      for (let i = 2; i < points.length; i++) index.push(base, base + i - 1, base + i);
    },
    /** A flat panel standing at x, z and facing `dir` degrees (0 is the front, 90 the right). */
    panel(x: number, y: number, z: number, w: number, h: number, skin: Skin, dir = 0) {
      const [dx, dz] = [Math.cos(rad(dir)) * w * 0.5, -Math.sin(rad(dir)) * w * 0.5];
      kit.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz]], skin, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], w, h);
    },
    /** Walls round a plan, narrowing to `top` if given, with a lid. */
    ring(plan: P2[], y0: number, y1: number, skin: Skin, { top = plan, round = false, lid = skin as Skin | null } = {}) {
      let along = 0;
      plan.forEach(([x, z], i) => {
        const j = (i + 1) % plan.length;
        const [x2, z2] = plan[j];
        const wide = Math.hypot(x2 - x, z2 - z);
        const out = (k: number): P3 => [plan[k][0], (Math.hypot(...plan[k]) - Math.hypot(...top[k])) / (y1 - y0) * Math.hypot(...plan[k]), plan[k][1]];
        kit.quad([[x, y0, z], [x2, y0, z2], [top[j][0], y1, top[j][1]], [top[i][0], y1, top[i][1]]], skin, [[along, y0], [along + wide, y0], [along + wide, y1], [along, y1]], wide, y1 - y0, round ? [out(i), out(j), out(j), out(i)] : undefined);
        along += wide;
      });
      if (lid !== null) {
        const base = skins.length;
        for (const [x, z] of top) {
          position.push(ox + x * c - z * s, oy + y1, oz + x * s + z * c);
          normal.push(0, 1, 0);
          on.push(x, z);
          size.push(0, 0);
          skins.push(lid);
        }
        for (const [p, q, r] of ShapeUtils.triangulateShape(top.map(([x, z]) => new Vector2(x, z)), [])) index.push(base + p, base + q, base + r);
      }
    },
    block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skin: Skin, lid: Skin = skin) {
      const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)];
      kit.ring([[a, z1], [b, z1], [b, z0], [a, z0]], y0, y1, skin, { lid });
      if (y0 > 1) kit.quad([[a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1]], skin, [[a, z0], [b, z0], [b, z1], [a, z1]]);
    },
    /** A hipped roof over a rectangle: `over` metres of eave all round, and a board along its edge. */
    hip(x0: number, x1: number, z0: number, z1: number, eave: number, ridge: number, over: number, skin: Skin = S.tile) {
      const [a, b, p, q] = [Math.min(x0, x1) - over, Math.max(x0, x1) + over, Math.min(z0, z1) - over, Math.max(z0, z1) + over];
      const half = Math.min(b - a, q - p) / 2;
      const [l, r]: P3[] = b - a > q - p ? [[a + half, ridge, (p + q) / 2], [b - half, ridge, (p + q) / 2]] : [[(a + b) / 2, ridge, p + half], [(a + b) / 2, ridge, q - half]];
      const slope = Math.hypot(half, ridge - eave);
      const side = (from: P3, to: P3, m: P3, n: P3) => {
        const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
        const lean = (long - Math.hypot(n[0] - m[0], n[2] - m[2])) / 2;
        kit.quad([from, to, n, m], skin, [[0, slope], [long, slope], [long - lean, 0], [lean, 0]]);
        kit.quad([from, to, [to[0], to[1] - 0.22, to[2]], [from[0], from[1] - 0.22, from[2]]], S.trim, [[0, 0.2], [long, 0.2], [long, 0], [0, 0]]);
      };
      const [A, B, C, D]: P3[] = [[a, eave, q], [b, eave, q], [b, eave, p], [a, eave, p]];
      // The ridge runs along the longer side.
      const wide = b - a > q - p;
      side(A, B, wide ? l : r, r);
      side(B, C, r, wide ? r : l);
      side(C, D, wide ? r : l, l);
      side(D, A, l, wide ? l : r);
      for (const [x, y, z] of [l, r]) kit.ring(circle(0.16, 6, x, z), y - 0.1, y + 0.75, S.trim, { top: circle(0.03, 6, x, z) });
    },
    /** A pointed roof over any plan. */
    cone(plan: P2[], eave: number, top: number, over: number, skin: Skin = S.tile, [cx, cz]: P2 = [0, 0]) {
      const edge = plan.map(([x, z]): P2 => {
        const r = Math.hypot(x - cx, z - cz);
        return [cx + ((x - cx) * (r + over)) / r, cz + ((z - cz) * (r + over)) / r];
      });
      edge.forEach(([x, z], i) => {
        const [x2, z2] = edge[(i + 1) % edge.length];
        const wide = Math.hypot(x2 - x, z2 - z);
        const slope = Math.hypot(top - eave, Math.hypot((x + x2) / 2 - cx, (z + z2) / 2 - cz));
        kit.quad([[x, eave, z], [x2, eave, z2], [cx, top, cz]], skin, [[0, slope], [wide, slope], [wide / 2, 0]]);
        kit.quad([[x, eave, z], [x2, eave, z2], [x2, eave - 0.22, z2], [x, eave - 0.22, z]], S.trim, [[0, 0.2], [wide, 0.2], [wide, 0], [0, 0]]);
      });
      kit.ring(circle(0.17, 6, cx, cz), top - 0.15, top + 0.9, S.trim, { top: circle(0.03, 6, cx, cz) });
    },
    /** A sloping sheet over a window: from the wall at `y`, dropping 0.8 m over `out` metres. */
    awning(x: number, y: number, z: number, w: number, out = 1.05, dir = 0) {
      const [ux, uz, nx, nz] = [Math.cos(rad(dir)), -Math.sin(rad(dir)), Math.sin(rad(dir)), Math.cos(rad(dir))];
      const at = (k: number, d: number, up: number): P3 => [x + ux * k + nx * d, y + up, z + uz * k + nz * d];
      kit.quad([at(-w / 2, out, -0.78), at(w / 2, out, -0.78), at(w / 2, 0, 0), at(-w / 2, 0, 0)], S.tin, [[0, 1.2], [w, 1.2], [w, 0], [0, 0]]);
    },
    /** A gold pot finial. */
    kalash(x: number, y: number, z: number, r: number) {
      for (const [a, b, h, k] of [[0.5, 1, 0, 0.7], [1, 0.95, 0.7, 1.3], [0.95, 0.3, 1.3, 1.9], [0.45, 0.4, 1.9, 2.3], [0.3, 0.03, 2.3, 4]]) kit.ring(circle(a * r, 10, x, z), y + h * r, y + k * r, S.gold, { top: circle(b * r, 10, x, z), round: true });
    },
    finish() {
      const geometry = new BufferGeometry();
      for (const [name, list, n] of [["position", position, 3], ["normal", normal, 3], ["aOn", on, 2], ["aSize", size, 2], ["aSkin", skins, 1]] as const) geometry.setAttribute(name, new BufferAttribute(Float32Array.from(list), n));
      geometry.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
      geometry.computeBoundingSphere();
      return geometry;
    },
  };
  return kit;
}
type Kit = ReturnType<typeof createKit>;
type Ground = (x: number, z: number) => number;

/** Thibaw Palace, 1910: a reception block to the west and a bedroom block behind, joined round a courtyard. */
function palace(kit: Kit, ground: Ground) {
  const y = ground(-1498, 5689);
  /** Ground floor arches and upstairs verandah along one straight side. */
  const arcade = (x0: number, x1: number, z: number, count: number, dir: number, open: boolean) => {
    const step = (x1 - x0) / count;
    const flip = dir === 180 ? -1 : 1;
    for (let i = 0; i < count; i++) kit.panel(x0 + (i + 0.5) * step, 0.45, z + flip * 0.04, Math.min(2.1, step * 0.8), 3.35, S.arch, dir);
    if (!open) return kit.panel((x0 + x1) / 2, 5.1, z + flip * 0.04, x1 - x0 - 0.3, 1.95, S.glazed, dir);
    kit.panel((x0 + x1) / 2, 5, z + flip * 0.05, x1 - x0, 0.95, S.rail, dir);
    for (let i = 0; i <= count; i++) kit.block(x0 + i * step - 0.11, x0 + i * step + 0.11, 4.95, 7.6, z - 0.12, z + 0.12, S.wood);
  };

  kit.place(-1508.3, y, 5688.75, rad(95.1));
  for (const s of [-1, 1]) {
    // The long wing: four arched doors under tin shades, a wooden verandah above.
    const [a, b] = [Math.min(s * 6.7, s * 16.4), Math.max(s * 6.7, s * 16.4)];
    kit.block(a, b, -4, 7.1, -9.5, -1.2, S.red);
    arcade(a + 0.2, b - 0.2, -1.2, 4, 0, false);
    arcade(a + 0.2, b - 0.2, -9.5, 4, 180, false);
    for (let i = 0; i < 4; i++) kit.awning(a + 0.2 + (i + 0.5) * 2.325, 3.15, -1.18, 2.25);
    kit.block(a, b, 4.82, 5.08, -1.2, -0.85, S.trim);
    kit.hip(a - 0.4, b + 0.4, -9.5, -1.2, 7.15, 10.15, 0.55);

    // Corner pavilion with its own pointed roof.
    kit.block(s * 16.35, s * 21.25, -4, 8.3, -5, 0, S.red);
    kit.block(s * 16.2, s * 21.4, 4.82, 5.1, -5.15, 0.18, S.trim);
    kit.block(s * 16.2, s * 21.4, -4, 0.4, -5.15, 0.18, S.red);
    for (const [x, z, dir] of [[s * 18.8, 0, 0], [s * 21.25, -2.5, s * 90]]) {
      const [ox, oz] = dir ? [s * 0.05, 0] : [0, 0.05];
      kit.panel(x + ox, 0.45, z + oz, 2.2, 3.4, S.arch, dir);
      kit.awning(x, 3.15, z, 3, 1.05, dir);
      kit.panel(x + ox, 5.35, z + oz, 2.5, 1.2, S.dark, dir);
      kit.panel(x + ox * 2, 5.25, z + oz * 2, 2.6, 0.85, S.rail, dir);
      kit.awning(x, 7.4, z, 3.1, 0.35, dir);
      kit.panel(x + ox, 7.45, z + oz, 0.7, 0.55, S.arch, dir);
    }
    kit.hip(s * 16.35, s * 21.25, -5, 0, 8.35, 9.85, 0.75);

    // The end block: arches below, an open verandah on wooden posts above.
    kit.block(s * 13, s * 19.7, -4, 7.3, -8.6, -5, S.red);
    for (const z of [-6, -7.6]) kit.panel(s * 19.75, 0.45, z, 0.95, 3.1, S.arch, s * 90);
    const [c, d] = [Math.min(s * 9.3, s * 21.25), Math.max(s * 9.3, s * 21.25)];
    kit.block(c, d, -4, 4.7, -20.6, -8.6, S.red);
    kit.block(c - 0.15, d + 0.15, 4.7, 4.95, -20.75, -8.45, S.trim);
    kit.block(s * 9.6, s * 18.8, 4.95, 7.6, -18.2, -9, S.red);
    arcade(c + 0.2, d - 0.2, -20.6, 4, 180, true);
    for (let i = 0; i < 4; i++) {
      const z = -10.1 - i * 3;
      kit.panel(s * 21.3, 0.45, z, 2.1, 3.5, S.arch, s * 90);
      kit.panel(s * 18.85, 5, z, 1.1, 2.3, S.arch, s * 90);
      kit.block(s * 21.02, s * 21.25, 4.95, 7.6, z + 1.4, z + 1.62, S.wood);
    }
    kit.panel(s * 21.2, 5, -14.6, 12, 0.95, S.rail, s * 90);
    kit.hip(c, d, -20.6, -8.6, 7.7, 11, 0.7);
  }

  // The middle: a bay with slanted sides, two weathered balconies, and the octagonal tower room on top.
  const bay = (o: number): P2[] => [[-6.85 - o, -1.2 + o * 0.4], [-4.9 - o * 0.5, 1.4 + o], [4.9 + o * 0.5, 1.4 + o], [6.85 + o, -1.2 + o * 0.4], [6.85 + o, -9.5], [-6.85 - o, -9.5]];
  kit.ring(bay(0), -4, 9.1, S.red);
  kit.ring(bay(0.2), -4, 0.45, S.red);
  for (const [low, high, out] of [[5.55, 5.85, 0.3], [5.85, 6.15, 0.6], [8.6, 8.85, 0.35], [8.85, 9.15, 0.7]]) kit.ring(bay(out), low, high, S.trim);
  for (const [up, tall, out] of [[6.15, 1, 0.5], [9.15, 0.9, 0.6]]) {
    const p = bay(out);
    for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) {
      const [dx, dz] = [p[j][0] - p[i][0], p[j][1] - p[i][1]];
      kit.panel((p[i][0] + p[j][0]) / 2, up, (p[i][1] + p[j][1]) / 2, Math.hypot(dx, dz), tall, S.rail, (Math.atan2(-dz, dx) * 180) / Math.PI);
    }
    for (const [x, z] of [...p.slice(0, 4), [-1.9, 1.4 + out], [1.9, 1.4 + out]]) kit.block(x - 0.3, x + 0.3, up, up + tall + 0.12, z - 0.25, z + 0.25, S.trim);
  }
  kit.panel(0, 0.45, 1.45, 3.1, 4.15, S.arch);
  kit.awning(0, 3.3, 1.42, 4.3, 1.2);
  kit.panel(0, 6.15, 1.45, 3, 2.3, S.arch);
  kit.awning(0, 8.35, 1.42, 6.2, 0.9);
  for (const s of [-1, 1]) {
    kit.panel(s * 3.1, 0.45, 1.45, 0.8, 2.7, S.window);
    kit.panel(s * 3.1, 3.75, 1.45, 0.8, 1.2, S.window);
    kit.panel(s * 3.4, 6.2, 1.45, 1.1, 2, S.dark);
    kit.panel(s * 5.92, 0.45, 0.14, 0.9, 2.9, S.window, s * 53);
  }
  arcade(-6.6, 6.6, -9.5, 5, 180, false);
  const tower = octagon(4.8, 2.3, -3.6);
  kit.ring(tower, 9, 11.85, S.red);
  for (let k = 0; k < 8; k++) {
    const far = k % 2 ? 5.17 : 4.84;
    const turn = k * 45;
    kit.panel(Math.sin(rad(turn)) * far, 10, -3.6 + Math.cos(rad(turn)) * far, k % 2 ? 1.6 : 2.9, 1.6, S.window, turn);
  }
  kit.within(0, 0, -3.6, 0, () => kit.cone(octagon(4.8, 2.3), 11.85, 13.95, 0.75));

  // Verandahs and the bridge that join the two blocks on either side of the courtyard.
  for (const [x0, x1, back] of [[-13.4, -9.6, -34.5], [6, 9.8, -31]]) {
    kit.block(x0, x1, -4, 7, back, -20.6, S.red);
    kit.block(x0 - 0.15, x1 + 0.15, 4.7, 4.95, back, -20.6, S.trim);
    for (const side of [-1, 1]) for (let z = -22.4; z > back + 1; z -= 2.6) {
      kit.panel(side < 0 ? x0 - 0.04 : x1 + 0.04, 0.45, z, 1.9, 3.3, S.arch, side * 90);
      kit.panel(side < 0 ? x0 - 0.04 : x1 + 0.04, 5.1, z, 2.6, 1.85, S.glazed, side * 90);
    }
    kit.hip(x0, x1, back - 1.5, -19, 7.05, 8.7, 0.5);
  }

  // The bedroom block: two ranges at a right angle.
  for (const [x, z, turn, porch] of [[-1463, 5683, -128.5, 1], [-1464, 5698.9, -43.5, 0]]) {
    kit.place(x, y, z, rad(turn));
    kit.block(-10.8, 10.8, -4, 7.3, -9, 0, S.red);
    kit.block(-10.95, 10.95, 4.7, 4.95, -9.15, 0.15, S.trim);
    arcade(-10.5, 10.5, 0, 8, 0, false);
    arcade(-10.5, 10.5, -9, 8, 180, false);
    for (const side of [-1, 1]) for (const d of [-2.2, -6.8]) kit.panel(side * 10.84, 0.45, d, 2, 3.35, S.arch, side * 90);
    kit.hip(-10.8, 10.8, -9, 0, 7.35, 10.6, 0.7);
    if (!porch) continue;
    // The carriage porch: an arch on each side and a balustrade on top.
    kit.block(-3.4, 3.4, 3.9, 4.6, 0, 5.4, S.red);
    kit.block(-3.6, 3.6, 4.6, 4.85, 0, 5.6, S.trim);
    for (const px of [-3, 3]) for (const pz of [0.8, 4.6]) kit.block(px - 0.6, px + 0.6, -4, 3.9, pz - 0.7, pz + 0.7, S.red);
    kit.panel(0, 4.85, 5.45, 7, 0.9, S.rail);
    for (const px of [-3.45, 3.45]) kit.panel(px, 4.85, 2.7, 5.4, 0.9, S.rail, 90);
  }
}

/** Ratnagiri light, 1965: a round tower 15 m tall in black and white bands with a red dome, two flashes every ten seconds. */
function lighthouse(kit: Kit, ground: Ground) {
  const y = ground(-5648.5, 5182);
  kit.place(-5648.5, y, 5182);
  const r = (h: number) => 1.85 - h * 0.018;
  for (const [low, high, skin] of [[-3, 4.6, S.black], [4.6, 8.4, S.white], [8.4, 11.3, S.black], [11.3, 11.6, S.white]] as const) kit.ring(circle(r(low), 28), low, high, skin, { top: circle(r(high), 28), round: true, lid: null });
  kit.ring(circle(r(11.6), 28), 11.6, 12, S.white, { top: circle(2.25, 28), round: true });
  for (const h of [12.45, 12.95]) for (const [a, b] of [[2.17, 2.22]]) kit.ring(circle(b, 28), h, h + 0.05, S.white, { top: circle(a, 28), round: true, lid: null });
  for (const [x, z] of circle(2.18, 14)) kit.ring(circle(0.03, 4, x, z), 12, 12.98, S.white, { lid: null });
  kit.ring(circle(1.12, 16), 12, 12.6, S.white, { round: true, lid: null });
  kit.ring(circle(0.35, 10), 12.6, 13.75, S.lamp, { round: true });
  for (const [x, z] of circle(1.08, 10)) kit.ring(circle(0.035, 4, x, z), 12.6, 13.95, S.black, { lid: null });
  for (const [a, b, h, k] of [[1.25, 1.1, 13.9, 14.15], [1.1, 0.7, 14.15, 14.65], [0.7, 0.2, 14.65, 14.95], [0.2, 0.22, 14.95, 15.1], [0.22, 0.02, 15.1, 15.45]]) kit.ring(circle(a, 20), h, k, S.crimson, { top: circle(b, 20), round: true });
  for (const [h, dir] of [[2.2, 0], [6.6, 0], [9.4, 0], [6.6, 180], [9.4, 180]]) kit.panel(0, h, (dir ? -1 : 1) * (r(h) + 0.02), 0.5, 0.85, S.dark, dir);
  kit.panel(0, 0, -1.92, 1, 2.1, S.dark, 180);

  // The keepers' block in front, flat-roofed and white.
  kit.place(-5648, ground(-5648, 5161), 5162.8, rad(1.7));
  for (const [x0, x1, z0, z1] of [[-8.6, 8.7, -2.6, 2.5], [0.5, 7.4, 2.5, 7.4]]) {
    kit.block(x0, x1, -3, 3.3, z0, z1, S.white, S.concrete);
    kit.block(x0 - 0.35, x1 + 0.35, 3.05, 3.2, z0 - 0.35, z1 + 0.35, S.white);
  }
  for (let i = 0; i < 6; i++) kit.panel(-7 + i * 2.8, i === 2 ? 0.1 : 1, -2.64, 1.2, i === 2 ? 2.1 : 1.2, S.window, 180);
  for (let i = 0; i < 3; i++) kit.panel(-7 + i * 2.6, 1, 2.54, 1.2, 1.2, S.window);

  for (const x of [-5661, -5618.5]) {
    kit.place(x, ground(x, 5182), 5182);
    const [a, b] = [1.1, 0.55];
    for (let k = 0; k < 4; k++) kit.within(0, 0, 0, rad(k * 90), () => kit.quad([[-a, -1, a], [a, -1, a], [b, 27, b], [-b, 27, b]], S.mast, [[-1, -1], [1, -1], [1, 27], [-1, 27]], 2, 28));
    kit.ring(circle(0.04, 4), 27, 30, S.black);
  }
}

/** A wall along a line, following the ground. The fort's has a walk behind its parapet. */
function wall(kit: Kit, ground: Ground, line: P2[], fort: boolean, closed: boolean, tops?: (P3 & { 3?: number })[]) {
  const path: P2[] = [];
  const count = closed ? line.length : line.length - 1;
  for (let i = 0; i < count; i++) {
    const [a, b] = [line[i], line[(i + 1) % line.length]];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
    for (let k = 0; k < steps; k++) path.push([a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  if (!closed) path.push(line[line.length - 1]);
  const n = path.length;
  const pick = (i: number) => (closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i)));
  let area = 0;
  path.forEach(([x, z], i) => (area += x * path[(i + 1) % n][1] - path[(i + 1) % n][0] * z));
  const sign = closed ? Math.sign(area) : 1;
  const out = path.map((_, i): P2 => {
    const [a, b] = [path[pick(i - 1)], path[pick(i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [((b[1] - a[1]) / long) * sign, (-(b[0] - a[0]) / long) * sign];
  });
  const at = (i: number, d: number): P2 => [path[i][0] + out[i][0] * d, path[i][1] + out[i][1] * d];
  const raw = path.map((p, i) => (fort ? Math.max(ground(...p), ground(...at(i, -4))) + 2.6 : Math.max(ground(...at(i, 0.6)), ground(...at(i, -0.6))) + 2.4));
  const smooth = raw.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((sum, k) => sum + raw[pick(i + k)], 0) / 7);
  const top = raw.map((v, i) => Math.max(smooth[i], v - (fort ? 1.2 : 0.4)));
  // Sideways distance and height of each corner of the wall's cross-section, from the outer foot to the inner one.
  const section = path.map((_, i): P2[] =>
    fort
      ? [[1.3, Math.min(ground(...at(i, 1.3)), ground(...at(i, 3))) - 1.5], [0.7, top[i] - 0.15], [0.45, top[i]], [0, top[i]], [-0.2, top[i] - 0.12], [-0.2, top[i] - 1.15], [-2.6, top[i] - 1.15], [-2.7, ground(...at(i, -2.7)) - 1.5]]
      : [[0.6, ground(...at(i, 0.6)) - 1], [0.5, top[i] - 0.12], [0.2, top[i]], [-0.2, top[i]], [-0.5, top[i] - 0.12], [-0.6, ground(...at(i, -0.6)) - 1]],
  );
  kit.place(0, 0, 0);
  let along = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = pick(i + 1);
    const wide = Math.hypot(path[j][0] - path[i][0], path[j][1] - path[i][1]);
    let across = 0;
    for (let k = 0; k + 1 < section[i].length; k++) {
      const p = (m: number, q: number): P3 => {
        const [d, h] = section[m][q];
        const [x, z] = at(m, d);
        return [x, h, z];
      };
      const flat = Math.abs(section[i][k][0] - section[i][k + 1][0]) > 1;
      const upright = Math.abs(section[i][k][1] - section[i][k + 1][1]) > 0.5;
      const skin = !fort ? S.laterite : flat ? S.laterite : S.basalt;
      const uv = (m: number, q: number, u: number): P2 => [u, upright ? section[m][q][1] : across + Math.abs(section[m][q][0])];
      kit.quad([p(i, k), p(j, k), p(j, k + 1), p(i, k + 1)], skin, [uv(i, k, along), uv(j, k, along + wide), uv(j, k + 1, along + wide), uv(i, k + 1, along)]);
      across += upright ? 0 : 0.01;
    }
    along += wide;
  }
  if (!closed) for (const i of [0, n - 1]) kit.quad(section[i].map(([d, h]): P3 => [at(i, d)[0], h, at(i, d)[1]]), fort ? S.basalt : S.laterite, section[i]);
  tops?.push(...path.map(([x, z], i): P3 => [x, top[i], z]));
}

/** Ratnadurg's citadel: its wall, bastions and gate, with the outer wall on the hills to the south-east. */
function fort(kit: Kit, ground: Ground) {
  const tops: P3[] = [];
  for (const line of sites.fortWall) wall(kit, ground, line as P2[], true, false, tops);
  for (const line of sites.outerWall) wall(kit, ground, line as P2[], false, false);
  for (const [x, z, r] of sites.bastions) {
    const near = tops.reduce((a, b) => (Math.hypot(a[0] - x, a[2] - z) < Math.hypot(b[0] - x, b[2] - z) ? a : b));
    const high = near[1] + 0.5;
    const low = Math.min(...circle(r + 2, 12, x, z).map(([px, pz]) => ground(px, pz))) - 1.5;
    kit.place(x, high, z);
    kit.ring(circle(r * 1.07, 28), low - high, -0.2, S.basalt, { top: circle(r, 28), round: true, lid: null });
    kit.ring(circle(r, 28), -0.2, 0, S.concrete, { top: circle(r - 0.3, 28), round: true, lid: null });
    kit.ring(circle(r - 0.85, 28), -1.2, 0, S.basalt, { round: true, lid: null });
    const edge = circle(r - 0.3, 28);
    const inner = circle(r - 0.85, 28);
    edge.forEach((p, i) => {
      const j = (i + 1) % 28;
      kit.quad([[p[0], 0, p[1]], [edge[j][0], 0, edge[j][1]], [inner[j][0], 0, inner[j][1]], [inner[i][0], 0, inner[i][1]]], S.concrete, [[i, 0], [i + 1, 0], [i + 1, 0.5], [i, 0.5]]);
    });
    kit.ring(circle(r - 0.8, 28), -1.4, -1.2, S.laterite);
    for (let k = 0; k < 12; k++) kit.panel(Math.sin(rad(k * 30)) * (r + 0.05), -1.35, Math.cos(rad(k * 30)) * (r + 0.05), 0.28, 0.55, S.dark, k * 30);
  }
  // Rede Buruj, the bastion over the sea, has a pillar on it.
  const [px, pz] = sites.pillar;
  kit.place(px, tops.reduce((a, b) => (Math.hypot(a[0] - px, a[2] - pz) < Math.hypot(b[0] - px, b[2] - pz) ? a : b))[1] - 0.7, pz);
  for (const [a, h, k] of [[1.1, 0, 0.5], [0.8, 0.5, 1], [0.4, 1, 6.2], [0.6, 6.2, 6.5]]) kit.ring(circle(a, 8), h, k, S.white);

  // The gate where the road goes in: dark piers, a white coping and a cream gable, with a saffron flag.
  const [gx, gz, turn, half] = sites.gate;
  kit.place(gx, ground(gx, gz), gz, rad(turn));
  for (const s of [-1, 1]) {
    kit.block(s * half, s * 9.6, -3, 6, -2.2, 2.2, S.basalt);
    kit.block(s * half, s * 9.8, 6, 6.25, -2.4, 2.4, S.white);
  }
  kit.block(-half, half, 4.6, 6.4, -1.8, 1.8, S.basalt);
  kit.block(-half - 0.1, half + 0.1, 6.4, 6.65, -2, 2, S.white);
  for (const z of [1.7, -1.7]) kit.quad([[-half, 6.65, z], [half, 6.65, z], [0, 9, z]], S.white, [[-half, 6.65], [half, 6.65], [0, 9]]);
  for (const s of [-1, 1]) kit.quad([[s * (half + 0.5), 6.5, 2.1], [s * (half + 0.5), 6.5, -2.1], [0, 9.2, -2.1], [0, 9.2, 2.1]], S.tile, [[0, 4], [4.2, 4], [4.2, 0], [0, 0]]);
  flag(kit, 0, 9.1, 0, 3.4);

  // Bhagwati temple: a long pillared hall facing east, and a cream spire with red lines over the shrine.
  kit.place(-5825.6, ground(-5834, 4213), 4212.4, rad(-95.2));
  kit.block(-6.6, 6.6, -4, 0.5, -33.6, 0.3, S.concrete);
  kit.block(-5.9, 5.9, 0.5, 3.5, -33, -9, S.white);
  for (const x of [-5.9, -2, 2, 5.9]) for (const z of [-0.6, -4.5]) kit.block(x - 0.3, x + 0.3, 0.5, 3.5, z - 0.3, z + 0.3, S.crimson);
  for (const x of [-4, 0, 4]) kit.panel(x, 0.5, -8.95, 1.8, 2.6, S.dark);
  for (const s of [-1, 1]) for (let z = -11; z > -32; z -= 3.4) kit.panel(s * 5.94, 1.2, z, 1.4, 1.5, S.window, s * 90);
  kit.block(-6.6, 6.6, 3.5, 5, -33.4, 0.2, S.white, S.concrete);
  kit.block(-6.7, 6.7, 3.45, 3.6, -33.5, 0.3, S.crimson, S.crimson);
  for (let i = 0; i < 10; i++) kit.panel(-5.6 + i * 1.245, 3.9, 0.24, 0.62, 0.8, i % 2 ? S.dark : S.arch);
  kit.block(-5, 5, 5, 6.1, -30.5, -10, S.white, S.concrete);
  kit.block(-5.1, 5.1, 6, 6.2, -30.6, -9.9, S.crimson, S.concrete);
  kit.within(0, 6.2, -23, 0, () => spire(kit, 2.5, 10.2, true));
  for (const s of [-1, 1]) kit.within(s * 4.2, 6.2, -11, 0, () => (kit.ring(octagon(0.5, 0.2), 0, 1.1, S.white, { top: octagon(0.4, 0.15) }), kit.ring(circle(0.55, 10), 1.1, 1.7, S.crimson, { top: circle(0.05, 10), round: true })));
  kit.within(-3.6, 0, 6, 0, () => flag(kit, 0, 0, 0, 9.5));
  // The tulsi stand in front.
  for (const [r, h, k] of [[1, 0, 0.7], [0.75, 0.7, 1.3], [0.5, 1.3, 2.2], [0.7, 2.2, 2.4]]) kit.within(1.5, 0, 6, 0, () => kit.ring(octagon(r, r * 0.4), h, k, S.white));
}

/** A curved temple tower of `r` metres half-width. */
function spire(kit: Kit, r: number, tall: number, lines: boolean) {
  kit.block(-r, r, 0, tall * 0.14, -r, r, S.white);
  kit.block(-r - 0.15, r + 0.15, tall * 0.13, tall * 0.155, -r - 0.15, r + 0.15, S.crimson);
  kit.panel(0, 0, r + 0.03, r * 0.5, tall * 0.11, S.dark);
  const shape: P2[] = [[0.155, 1], [0.3, 0.97], [0.45, 0.88], [0.6, 0.74], [0.72, 0.57], [0.82, 0.39], [0.86, 0.3]];
  for (let i = 0; i + 1 < shape.length; i++) kit.ring(stepped(r * 1.02 * shape[i][1]), tall * shape[i][0], tall * shape[i + 1][0], S.spire, { top: stepped(r * 1.02 * shape[i + 1][1]) });
  if (lines) for (let i = 0; i + 1 < shape.length; i++) for (let k = 0; k < 4; k++) for (const u of [-0.38, 0.38]) kit.within(0, 0, 0, rad(k * 90), () => {
    const [a, b] = [r * 1.02 * shape[i][1], r * 1.02 * shape[i + 1][1]];
    kit.quad([[u * a - 0.12, tall * shape[i][0], a + 0.03], [u * a + 0.12, tall * shape[i][0], a + 0.03], [u * b + 0.1, tall * shape[i + 1][0], b + 0.03], [u * b - 0.1, tall * shape[i + 1][0], b + 0.03]], S.crimson, [[0, 0], [0.2, 0], [0.2, 1], [0, 1]]);
  });
  // Small copies of the spire leaning on each face.
  for (let k = 0; k < 4; k++) kit.within(0, 0, 0, rad(k * 90), () => {
    for (const [low, high, a, b] of [[0.155, 0.32, 0.4, 0.34], [0.32, 0.45, 0.34, 0.18], [0.45, 0.5, 0.18, 0.02]]) kit.within(0, 0, r * 0.82, 0, () => kit.ring(octagon(r * a, r * a * 0.4), tall * low, tall * high, lines ? S.crimson : S.spire, { top: octagon(r * b, r * b * 0.4) }));
  });
  kit.ring(circle(r * 0.42, 16), tall * 0.86, tall * 0.9, S.white, { top: circle(r * 0.44, 16), round: true });
  kit.ring(circle(r * 0.44, 16), tall * 0.9, tall * 0.93, S.white, { top: circle(r * 0.25, 16), round: true });
  kit.kalash(0, tall * 0.93, 0, r * 0.17);
}

function flag(kit: Kit, x: number, y: number, z: number, tall: number) {
  kit.ring(circle(0.05, 6, x, z), y, y + tall, S.wood);
  for (let i = 0; i < 5; i++) {
    const [a, b] = [i / 5, (i + 1) / 5];
    const h = (t: number, up: boolean) => y + tall - (up ? t * 0.35 : 1.5 - t * 0.55);
    kit.quad([[x + a * 1.9, h(a, false), z], [x + b * 1.9, h(b, false), z], [x + b * 1.9, h(b, true), z], [x + a * 1.9, h(a, true), z]], S.flag, [[a, 0], [b, 0], [b, 1], [a, 1]]);
  }
}

/** The Ganpati temple on the beach at Ganpatipule: a red pillared hall under a stepped roof, facing the sea, and its spire. */
function ganpati(kit: Kit, ground: Ground) {
  // A paved terrace, cut into the foot of the hill and held up by a wall towards the beach.
  const y = ground(-6142, -12165) + 0.9;
  kit.place(-6142.2, y, -12164.8, rad(76.8));
  kit.block(-15, 15, -6, 0, -21, 11, S.laterite, S.concrete);
  kit.block(-7, 7, -5, 0.9, -7, 7, S.crimson);
  kit.block(-1.6, 1.6, -5, 0.45, 7, 8.4, S.crimson);
  kit.block(-4.7, 4.7, 0.9, 6, -14, 4.7, S.crimson);
  for (let k = 0; k < 4; k++) kit.within(0, 0, 0, rad(k * 90), () => {
    for (let i = 0; i < 6; i++) {
      const x = -6.4 + i * 2.56;
      kit.block(x - 0.3, x + 0.3, 0.9, 3.6, 6.1, 6.7, S.crimson);
      kit.block(x - 0.5, x + 0.5, 3.2, 3.6, 5.9, 6.9, S.crimson);
    }
    for (const x of [-2.6, 2.6]) kit.panel(x, 1.6, 4.74, 1.1, 1.3, S.window);
    kit.panel(0, 0.9, 4.74, 1.5, 2.3, S.dark);
    for (const x of [-3.4, 0, 3.4]) kit.panel(x, 4.7, 5.24, 1.3, 0.8, S.window);
    // Sloping eaves, lower and upper.
    kit.quad([[-8, 3.55, 8], [8, 3.55, 8], [5.4, 4.25, 5.4], [-5.4, 4.25, 5.4]], S.crimson, [[0, 0], [16, 0], [13.4, 2.6], [2.6, 2.6]]);
    kit.quad([[-6.7, 5.75, 6.7], [6.7, 5.75, 6.7], [5, 6.3, 5], [-5, 6.3, 5]], S.crimson, [[0, 0], [13.4, 0], [11.7, 1.8], [1.7, 1.8]]);
  });
  kit.block(-5.2, 5.2, 4, 6, -5.2, 5.2, S.crimson);
  for (let i = 0; i < 7; i++) {
    const r = 6 - i * 0.8;
    const h = 6.2 + i * 0.6;
    kit.ring(octagon(r, 0.35), h, h + 0.3, S.spire);
    kit.ring(octagon(r - 0.25, 0.3), h + 0.3, h + 0.6, S.white);
  }
  kit.kalash(0, 10.35, 0, 0.42);

  kit.place(-6128.9, y, -12167.9, rad(76.8));
  kit.block(-5.2, 5.2, -5, 0.9, -5.4, 5.4, S.crimson);
  kit.block(-4.7, 4.7, 0.9, 5.4, -4.9, 4.9, S.crimson);
  kit.block(-5.1, 5.1, 5.3, 5.6, -5.3, 5.3, S.crimson);
  for (const s of [-1, 1]) kit.panel(s * 4.74, 2, 0, 1.6, 2.2, S.window, s * 90);
  kit.within(0, 5.6, 0, 0, () => spire(kit, 3.7, 12.4, false));
  // Lamp pillars, stacked red and white.
  for (const [x, z] of [[-9.5, 4], [-9.5, 7], [-9.5, 10]]) kit.within(x, 0, z + 13, 0, () => {
    kit.block(-1, 1, -4, 0.8, -1, 1, S.white);
    for (let i = 0; i < 6; i++) {
      kit.ring(octagon(0.55 - i * 0.03, 0.2), 0.8 + i * 0.75, 1.35 + i * 0.75, S.white);
      kit.ring(octagon(0.75 - i * 0.04, 0.25), 1.35 + i * 0.75, 1.55 + i * 0.75, S.crimson);
    }
  });
}

/** Mandavi jetty, on its real outline. */
function jetty(kit: Kit) {
  kit.place(0, 0, 0);
  const plan = sites.jetty as P2[];
  kit.ring(plan, -3, 2.5, S.basalt, { lid: null });
  kit.ring(plan, 2.5, 2.9, S.concrete);
}

const VERT = /* glsl */ `
in vec2 aOn, aSize;
in float aSkin;
uniform float uTime;
uniform vec3 uEye;
out vec3 vPos, vNormal;
out vec2 vOn;
flat out vec2 vSize;
flat out float vSkin;
void main() {
  vec3 p = position;
  if (aSkin == ${S.flag}.0) p.xz += vec2(0.35, 0.9) * sin(uTime * 7.0 - aOn.x * 6.0) * 0.28 * aOn.x;
  vPos = p - cameraPosition;
  vNormal = normal;
  vOn = aOn;
  vSize = aSize;
  vSkin = aSkin;
  vec2 d = p.xz - uEye.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(p - vec3(0.0, dot(d, d) / 12742000.0, 0.0), 1.0);
}
`;

/** Balusters and lattice masts let light through. */
const GAPS = /* glsl */ `
bool isGap(int skin, vec2 on, vec2 size) {
  if (skin == ${S.rail}) {
    if (on.y < 0.12 || on.y > size.y - 0.14) return false;
    float up = (on.y - 0.12) / (size.y - 0.26);
    return abs(fract(on.x / 0.27) - 0.5) > 0.2 + 0.13 * sin(up * 6.28 - 0.6);
  }
  if (skin == ${S.mast}) {
    float up = fract(on.y / 1.9), side = abs(on.x);
    return side < 0.9 && up > 0.05 && abs(abs(up - 0.5) * 2.0 - side) > 0.075;
  }
  return false;
}
`;

const FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
${CLOUD_GLSL}
uniform sampler2D uHills;
uniform float uNearSize;
precision highp sampler2DArray;
uniform sampler2DArray uScan;
${LIGHT_GLSL}
${PHOTO_GLSL}
${GAPS}
in vec3 vPos, vNormal;
in vec2 vOn;
flat in vec2 vSize;
flat in float vSkin;
out vec4 outColor;
#define gl_FragColor outColor
float line(float v, float at, float half_, float px) { return 1.0 - smoothstep(half_ - px * 0.5, half_ + px * 0.5 + 1e-4, abs(v - at)); }
/** Four months of rain a year leave everything streaked. */
float streaks(vec2 p) { return noise(vec2(p.x * 2.6, p.y * 0.35)) * 0.6 + noise(p * vec2(6.0, 1.4)) * 0.4; }
vec3 bricks(vec2 on) { return texture(uScan, vec3(on / 1.68, LATERITE)).rgb; }
vec3 plaster(vec2 on) { return texture(uScan, vec3(on / 4.6, PLASTER)).rgb / vec3(0.34, 0.325, 0.305); }
vec3 redWall(vec2 on, inout vec3 n, float carve) {
  vec3 raw = bricks(on);
  float grey = dot(raw, vec3(0.3, 0.6, 0.1));
  n = carved(n, vPos, grey, 0.07 * carve);
  vec3 c = mix(vec3(0.4, 0.082, 0.045) * (0.45 + 4.2 * grey), raw, 0.22);
  return mix(c, vec3(0.05, 0.035, 0.028), smoothstep(0.5, 0.85, streaks(on)) * 0.55);
}

void main() {
  int skin = int(vSkin + 0.5);
  if (isGap(skin, vOn, vSize)) discard;
  float dist = length(vPos);
  vec3 view = -vPos / dist, at = vPos + cameraPosition;
  vec3 n = normalize(vNormal);
  if (dot(n, view) < 0.0) n = -n;
  vec2 on = vOn, px = fwidth(vOn) + 1e-4;
  float near = clamp(1.5 - max(px.x, px.y) / 0.05, 0.0, 1.0), shine = 0.0, glow = 0.0, old = streaks(on + at.xz * 0.013);
  vec3 color;
  if (skin == ${S.red}) color = redWall(on, n, near);
  else if (skin == ${S.basalt}) {
    // Courses of dark stone, 40 cm tall, with pale mortar between.
    float row = floor(on.y / 0.42);
    vec2 stone = vec2(on.x / 0.66 + row * 0.5 + hash(vec2(row, 3.0)) * 0.3, on.y / 0.42), q = fract(stone);
    float own = hash(floor(stone));
    color = mix(vec3(0.05, 0.036, 0.03), vec3(0.135, 0.07, 0.047), own * own) * (0.35 + 3.4 * dot(bricks(on * 1.7), vec3(0.33)));
    float joint = max(line(abs(q.x - 0.5), 0.5, 0.032, px.x / 0.66), line(abs(q.y - 0.5), 0.5, 0.05, px.y / 0.42));
    // Lime mortar, washed out in places.
    color = mix(color, vec3(0.24, 0.2, 0.155), joint * mix(0.75, 0.2, smoothstep(0.3, 0.7, noise(on * 0.55))));
    n = carved(n, vPos, -joint, 0.02 * near);
    color = mix(color, vec3(0.045, 0.05, 0.03), smoothstep(0.52, 0.85, old) * 0.5);
  } else if (skin == ${S.laterite}) {
    color = bricks(on);
    n = carved(n, vPos, dot(color, vec3(0.3, 0.6, 0.1)), 0.09 * near);
    color = mix(color, vec3(0.05, 0.043, 0.036), smoothstep(0.5, 0.85, old) * 0.6);
  } else if (skin == ${S.trim}) color = mix(vec3(0.36, 0.32, 0.26), vec3(0.05, 0.045, 0.038), smoothstep(0.2, 0.62, old)) * plaster(on);
  else if (skin == ${S.tile}) {
    // Mangalore tiles.
    float moss = noise(at.xz * 0.8) * 0.55 + noise(at.xz * 2.9) * 0.45;
    color = mix(vec3(0.36, 0.13, 0.062), vec3(0.12, 0.075, 0.05), smoothstep(0.42, 0.85, moss) * 0.6);
    float r = fract(on.y / 0.34), t = fract(on.x / 0.24);
    color *= mix(1.0, 0.62 + 0.55 * (1.0 - r), clamp(1.4 - px.y / 0.17, 0.0, 1.0));
    color *= mix(1.0, 0.8 + 0.35 * sin(t * 3.14159), clamp(1.4 - px.x / 0.12, 0.0, 1.0));
    color *= mix(1.0, 0.8 + 0.4 * hash(floor(on / vec2(0.24, 0.34))), clamp(1.4 - px.y / 0.17, 0.0, 1.0));
  } else if (skin == ${S.wood}) { color = vec3(0.105, 0.042, 0.024) * (0.7 + 0.6 * old); shine = 0.1; }
  else if (skin == ${S.white}) color = mix(vec3(0.68, 0.64, 0.55), vec3(0.24, 0.21, 0.17), smoothstep(0.5, 0.95, old) * 0.6) * plaster(on);
  else if (skin == ${S.crimson}) color = vec3(0.4, 0.075, 0.042) * (0.75 + 0.4 * old) * plaster(on);
  else if (skin == ${S.black}) { color = vec3(0.022, 0.023, 0.028) * (0.8 + 0.8 * old); shine = 0.12; }
  else if (skin == ${S.gold}) { color = vec3(0.75, 0.42, 0.09); shine = 1.0; }
  else if (skin == ${S.tin}) {
    color = vec3(0.26, 0.1, 0.045) * (0.8 + 0.4 * old);
    color *= 1.0 - 0.4 * line(fract(on.y / 0.2), 0.5, 0.08, px.y / 0.2) * clamp(1.5 - px.y / 0.1, 0.0, 1.0);
    shine = 0.12;
  } else if (skin == ${S.arch}) {
    // The arch springs as high up as it is wide, with a fan of panes above and doors of small panes below.
    float r = vSize.x * 0.5 - 0.16, spring = vSize.y - vSize.x * 0.5;
    float reach = on.y > spring ? length(vec2(on.x, on.y - spring)) : abs(on.x);
    float inside = 1.0 - smoothstep(r - px.x * 0.5, r + px.x * 0.5, reach);
    vec3 wall = redWall(on + at.xz * 0.2, n, near);
    float key = line(on.x, 0.0, 0.13, px.x) * line(on.y, vSize.y - 0.02, 0.26, px.y);
    wall = mix(wall, vec3(0.6, 0.57, 0.5), key);
    wall = mix(wall, vec3(0.42, 0.27, 0.19), line(reach, r + 0.07, 0.07, px.x) * 0.7);
    vec3 glass = vec3(0.075, 0.085, 0.085) * (0.6 + 0.8 * hash(floor(on / 0.31)));
    float bars = max(line(fract(on.x / 0.31 + 0.5), 0.5, 0.09, px.x / 0.31), line(fract(on.y / 0.36), 0.5, 0.075, px.y / 0.36));
    float frame = max(max(line(reach, r - 0.05, 0.06, px.x), line(on.y, spring, 0.07, px.y)), on.y < spring ? max(line(on.x, 0.0, 0.07, px.x), step(on.y, 0.5)) : 0.0);
    vec3 pane = mix(glass, vec3(0.2, 0.078, 0.045), max(bars * clamp(1.6 - px.x / 0.12, 0.35, 1.0), frame));
    // The wall is half a metre thick, so the top of the opening is in its own shade.
    pane *= mix(0.45, 1.0, smoothstep(0.0, 0.5, r - reach));
    color = mix(wall, pane, inside);
    shine = inside * (1.0 - max(bars, frame)) * 0.7;
    if (inside > 0.5) n = normalize(vNormal) * sign(dot(normalize(vNormal), view));
  } else if (skin == ${S.glazed}) {
    // Weathered planks below, a row of small panes above.
    float cut = vSize.y * 0.52, post = line(fract(on.x / 1.15), 0.5, 0.05, px.x / 1.15);
    vec3 plank = vec3(0.26, 0.17, 0.115) * (0.65 + 0.6 * hash(vec2(floor(on.x / 0.19), 2.0))) * (0.75 + 0.4 * old);
    float pane = step(cut, on.y) * (1.0 - max(line(fract(on.x / 0.38), 0.5, 0.1, px.x / 0.38), line(on.y, vSize.y - 0.06, 0.07, px.y)));
    color = mix(plank, vec3(0.07, 0.075, 0.075), pane * 0.9);
    color = mix(color, vec3(0.13, 0.055, 0.034), max(post, line(on.y, cut, 0.05, px.y)));
    shine = pane * 0.6;
  } else if (skin == ${S.rail}) color = mix(vec3(0.42, 0.37, 0.3), vec3(0.09, 0.055, 0.042), smoothstep(0.25, 0.7, old));
  else if (skin == ${S.concrete}) color = vec3(0.3, 0.285, 0.255) * (0.7 + 0.5 * old) * plaster(on);
  else if (skin == ${S.flag}) color = vec3(0.72, 0.16, 0.012);
  else if (skin == ${S.mast}) color = mod(floor(on.y / 3.9), 2.0) < 0.5 ? vec3(0.42, 0.035, 0.025) : vec3(0.6);
  else if (skin == ${S.spire}) {
    // Carved bands: each one throws a small shadow on the next.
    float band = fract(on.y / 0.34);
    color = vec3(0.72, 0.62, 0.54) * plaster(on) * mix(1.0, 0.68 + 0.45 * smoothstep(0.0, 0.7, band), clamp(1.5 - px.y / 0.17, 0.0, 1.0));
    color *= 1.0 - 0.35 * smoothstep(0.6, 0.95, old);
  } else if (skin == ${S.window}) {
    vec2 rim = vec2(vSize.x * 0.5 - abs(on.x), min(on.y, vSize.y - on.y));
    float frame = 1.0 - smoothstep(0.08, 0.08 + px.x, min(rim.x, rim.y));
    float bars = max(line(fract(on.x / 0.36 + 0.5), 0.5, 0.07, px.x / 0.36), line(fract(on.y / 0.42), 0.5, 0.06, px.y / 0.42));
    float solid = max(frame, bars * clamp(1.6 - px.x / 0.12, 0.3, 1.0));
    color = mix(vec3(0.08, 0.09, 0.092), vec3(0.42, 0.37, 0.3), solid);
    shine = (1.0 - solid) * 0.7;
  } else if (skin == ${S.lamp}) {
    // Two white flashes every ten seconds, as the light list gives it.
    float t = mod(uTime, 10.0), flash = exp(-pow((t - 1.0) * 4.0, 2.0)) + exp(-pow((t - 3.2) * 4.0, 2.0));
    color = vec3(0.35, 0.4, 0.38);
    shine = 1.0;
    glow = 0.4 + flash * 26.0;
  } else color = vec3(0.012, 0.011, 0.01);
  color = lightOn(color, n, view, at, shine) + vec3(1.0, 0.93, 0.78) * glow;
  outColor = vec4(throughAir(color, vPos), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const CAST_FRAG = /* glsl */ `
precision highp float;
${GAPS}
in vec2 vOn;
flat in vec2 vSize;
flat in float vSkin;
out vec4 outColor;
void main() {
  if (isGap(int(vSkin + 0.5), vOn, vSize)) discard;
  outColor = vec4(1.0);
}
`;

export function createLandmarks(ground: Ground, shared: Record<string, IUniform>, reach: number) {
  const look = { glslVersion: GLSL3, side: DoubleSide, uniforms: shared, vertexShader: VERT } as const;
  const material = new ShaderMaterial({ ...look, fragmentShader: FRAG });
  const outline = new ShaderMaterial({ ...look, fragmentShader: CAST_FRAG });
  const group = new Group();
  const shapes = [palace, lighthouse, fort, ganpati, jetty].map((build) => {
    const kit = createKit();
    build(kit, ground);
    return kit.finish();
  });
  const meshes = shapes.map((shape) => new Mesh(shape, material));
  group.add(...meshes);
  const casters = () => shapes.map((shape) => new Mesh(shape, outline));
  return {
    group,
    casters: { near: casters(), wide: casters() },
    update(eye: Vector3) {
      for (const mesh of meshes) mesh.visible = mesh.geometry.boundingSphere!.distanceToPoint(eye) < reach;
    },
    dispose() {
      for (const shape of shapes) shape.dispose();
      material.dispose();
      outline.dispose();
    },
  };
}
