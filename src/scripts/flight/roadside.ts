/**
 * What stands beside the real roads, as seen in photos of Ratnagiri: concrete electric poles with sagging wires,
 * transformers, curved street lights, laterite and plastered compound walls, and parked vehicles. Where they stand is
 * made up, but never on another road or inside a house. Worked out a short stretch at a time as you come near.
 */

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  type IUniform,
  type Vector3,
} from "three";
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL, LIGHT_GLSL } from "./land-shader.ts";
import { DEPTH_FRAG, SHADE_GLSL } from "./shade.ts";
import { placeOn, type Way } from "./roads.ts";
import { ROAD_HALF, forBuildingsNear, gapTo, type Town } from "./town-data.ts";
import { AUTO, BIKE, CAR, JEEP, SHADE_BLEND } from "./vehicles.ts";

/** Longest piece of road worked out at once. */
const STRETCH = 240;
const POLE_GAP = 40;
const LAMP_GAP = 30;
const WALL_STEP = 4;
const PLOT = 52;

const POLE = 0;
const FRAME = 1;
const LAMP = 2;

const CONCRETE = 0;
const ZINC = 1;
const BLUE = 2;
const RUST = 3;
const BULB = 4;
const STAY = 5;
const WALL = 6;
const CAP = 7;

export interface Stretch {
  way: number;
  from: number;
  to: number;
  round: [number, number, number];
  made?: Kit;
}

/** Everything on one stretch. */
export interface Kit {
  /** Kind, x, y, z, direction (as x and z), share. */
  posts: number[];
  /** Two ends (x, y, z each) and a share, for walls and for wires. */
  walls: number[];
  wires: number[];
  /** x, z, direction, kind, share. */
  parked: number[];
}

const fold = (a: number, b: number, c = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Metres from a point to a road's middle line. */
export function gapToWay(way: Way, x: number, z: number): number {
  const p = way.points;
  let least = Infinity;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [ax, az] = [p[i], p[i + 1]];
    const [dx, dz] = [p[i + 2] - ax, p[i + 3] - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    least = Math.min(least, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2);
  }
  return Math.sqrt(least);
}

export function cutWays(ways: Way[]): Stretch[] {
  const spot = new Float32Array(4);
  return ways.flatMap((way, w) => {
    if (way.deck) return [];
    const parts = Math.ceil(way.length / STRETCH);
    return Array.from({ length: parts }, (_, i) => {
      const [from, to] = [(way.length * i) / parts, (way.length * (i + 1)) / parts];
      placeOn(way, (from + to) / 2, spot);
      return { way: w, from, to, round: [spot[0], spot[1], (to - from) / 2 + 12] as [number, number, number] };
    });
  });
}

export function furnish(stretch: Stretch, ways: Way[], town: Town, ground: (x: number, z: number) => number): Kit {
  const way = ways[stretch.way];
  const half = ROAD_HALF[way.kind];
  const [mx, mz, radius] = stretch.round;
  const others = ways.filter((w) => w !== way && Math.hypot(w.round[0] - mx, w.round[1] - mz) < w.round[2] + radius + 20);
  const houses: number[] = [];
  forBuildingsNear(town, mx, mz, radius + 60, (i) => houses.push(i));
  const clear = (x: number, z: number, room: number) =>
    ground(x, z) > 1.2 && others.every((w) => gapToWay(w, x, z) > ROAD_HALF[w.kind] + room) && houses.every((i) => gapTo(town, i, x, z) > room);
  const lived = (x: number, z: number, reach: number) => houses.reduce((n, i) => n + +(Math.hypot(town.boxes[i * 5] - x, town.boxes[i * 5 + 1] - z) < reach), 0);

  const kit: Kit = { posts: [], walls: [], wires: [], parked: [] };
  const spot = new Float32Array(4);
  /** The point `out` metres right of the road's middle, `s` metres along it. */
  const beside = (s: number, out: number) => {
    placeOn(way, Math.min(way.length, Math.max(0, s)), spot);
    return [spot[0] - spot[3] * out, spot[1] + spot[2] * out] as const;
  };
  const steps = (gap: number) => {
    const list: number[] = [];
    for (let k = Math.ceil(stretch.from / gap); k * gap < stretch.to; k++) list.push(k);
    return list;
  };

  for (const k of steps(POLE_GAP)) {
    const s = k * POLE_GAP + 9;
    const [x, z] = beside(s, half + 1.9);
    const [dx, dz] = [spot[2], spot[3]];
    if (s > way.length || !clear(x, z, 0.5)) continue;
    const share = fold(k, stretch.way);
    const y = ground(x, z);
    kit.posts.push(way.kind < 3 && share < 0.12 ? FRAME : POLE, x, y, z, dx, dz, share);
    const [x2, z2] = beside(s + POLE_GAP, half + 1.9);
    if (s + POLE_GAP <= way.length && clear(x2, z2, 0.5)) kit.wires.push(x, y, z, x2, ground(x2, z2), z2, share);
  }
  if (way.kind < 3) for (const k of steps(LAMP_GAP)) {
    const s = k * LAMP_GAP + 4;
    const [x, z] = beside(s, -half - 1.5);
    const [dx, dz] = [spot[2], spot[3]];
    if (s <= way.length && lived(x, z, 80) > 5 && clear(x, z, 0.4)) kit.posts.push(LAMP, x, ground(x, z), z, dx, dz, fold(k, stretch.way, 3));
  }
  for (const side of [-1, 1]) {
    for (const k of steps(WALL_STEP)) {
      const s = k * WALL_STEP;
      const plot = Math.floor(s / PLOT);
      const share = fold(plot, stretch.way, side);
      const into = s - plot * PLOT;
      // Six in ten plots with a house behind have a wall, each with a gate left open.
      if (share > 0.6 || (into > 20 && into < 27) || s + WALL_STEP > way.length) continue;
      const out = side * (half + (way.kind < 3 ? 4.4 : 2.1) + fold(plot, 9, side) * 1.2);
      const [bx, bz] = beside(plot * PLOT + PLOT / 2, out + side * 14);
      if (!lived(bx, bz, 34)) continue;
      const [ax, az] = beside(s, out);
      const [cx, cz] = beside(s + WALL_STEP, out);
      if (Math.hypot(cx - ax, cz - az) > WALL_STEP * 1.6 || !clear(ax, az, 0.7) || !clear(cx, cz, 0.7)) continue;
      kit.walls.push(ax, ground(ax, az), az, cx, ground(cx, cz), cz, share / 0.6);
    }
    for (const k of steps(17)) {
      const share = fold(k, stretch.way, side * 5);
      if (share > 0.4) continue;
      const pick = share / 0.4;
      const kind = pick < 0.55 ? BIKE : pick < 0.75 ? AUTO : pick < 0.9 ? CAR : JEEP;
      const [x, z] = beside(k * 17 + 6, side * (half + (kind === BIKE ? 0.9 : 1.3)));
      const [dx, dz] = [spot[2] * -side, spot[3] * -side];
      if (lived(x, z, 45) > 2 && clear(x, z, 1.2)) kit.parked.push(x, z, dx, dz, kind, fold(k, side, 8));
    }
  }
  return kit;
}

/** Bars and tubes. x runs along the road, y up, z towards its right (for a lamp: towards the road). */
function smith() {
  const at: number[] = [];
  const skin: number[] = [];
  const index: number[] = [];
  const it = {
    /** A straight bar between two points, thinning from `a` to `b` half a side. */
    bar(from: number[], to: number[], a: number, b: number, what: number) {
      const d = from.map((v, i) => to[i] - v);
      const size = Math.hypot(...d);
      const u = Math.abs(d[1]) > size * 0.9 ? [1, 0, 0] : [0, 1, 0];
      const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const unit = (p: number[]) => p.map((v) => v / Math.hypot(...p));
      const right = unit(cross(d, u));
      const up = unit(cross(right, d));
      const base = skin.length;
      for (const [end, r] of [[from, a], [to, b]] as const) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        at.push(...end.map((v, k) => v + (right[k] * i + up[k] * j) * r));
        skin.push(what);
      }
      for (let k = 0; k < 4; k++) index.push(base + k, base + ((k + 1) % 4), base + 4 + ((k + 1) % 4), base + k, base + 4 + ((k + 1) % 4), base + 4 + k);
      index.push(base + 4, base + 5, base + 6, base + 4, base + 6, base + 7);
      return it;
    },
    box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, what: number) {
      const base = skin.length;
      for (let i = 0; i < 8; i++) {
        at.push(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0);
        skin.push(what);
      }
      for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6]]) index.push(base + a, base + b, base + c, base + a, base + c, base + d);
      return it;
    },
    finish(): BufferGeometry {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(Float32Array.from(at), 3));
      geometry.setAttribute("aSkin", new BufferAttribute(Float32Array.from(skin), 1));
      geometry.setIndex(index);
      return geometry;
    },
  };
  return it;
}

/** Where wires hang on a pole: metres to its right, and height. */
const WIRES = [[-0.72, 7.95], [0, 8.35], [0.72, 7.95], [-0.42, 7.2], [0.42, 7.2]];

function electricPole(): BufferGeometry {
  const make = smith()
    .bar([0, -0.6, 0], [0, 8.2, 0], 0.17, 0.095, CONCRETE)
    .bar([0, 7.8, -0.85], [0, 7.8, 0.85], 0.045, 0.045, RUST)
    .bar([0, 7.06, -0.5], [0, 7.06, 0.5], 0.04, 0.04, RUST)
    .bar([0, -0.4, -2.9], [0, 6.4, -0.1], 0.13, 0.09, STAY);
  for (const [z, y] of WIRES) make.box(-0.04, y - 0.16, z - 0.04, 0.04, y + 0.02, z + 0.04, CONCRETE);
  return make.finish();
}

function transformer(): BufferGeometry {
  const make = smith();
  for (const x of [-1.15, 1.15]) make.bar([x, -0.6, 0], [x, 9.2, 0], 0.09, 0.07, RUST);
  for (const y of [2.9, 5.6, 7.3, 8.7]) make.bar([-1.5, y, 0.1], [1.5, y, 0.1], 0.06, 0.06, RUST).bar([-1.5, y, -0.1], [1.5, y, -0.1], 0.06, 0.06, RUST);
  make.box(-0.7, 2.98, -0.42, 0.7, 4.3, 0.42, BLUE).box(-0.5, 4.4, -0.16, 0.7, 4.72, 0.16, BLUE);
  for (let k = 0; k < 7; k++) for (const z of [-0.62, 0.44]) make.box(-0.6 + k * 0.19, 3.15, z, -0.55 + k * 0.19, 4.15, z + 0.18, BLUE);
  for (const x of [-0.4, 0, 0.4]) make.box(x - 0.05, 4.3, 0.2, x + 0.05, 4.75, 0.3, CONCRETE).box(x - 0.05 + x * 1.3, 5.7, -0.05, x + 0.05 + x * 1.3, 6.1, 0.05, CONCRETE);
  make.box(-0.85, 0.35, 0.2, 0.15, 1.75, 0.75, ZINC).box(0.3, 0.5, 0.2, 0.85, 1.6, 0.6, ZINC);
  for (const [z, y] of WIRES) make.box(-0.04, y - 0.16, z - 0.04, 0.04, y + 0.02, z + 0.04, CONCRETE);
  return make.bar([0, 7.75, -0.85], [0, 7.75, 0.85], 0.045, 0.045, RUST).finish();
}

function streetLight(): BufferGeometry {
  const make = smith().bar([0, -0.4, 0], [0, 8.1, 0], 0.085, 0.05, ZINC);
  const arc = [[0, 6.2, 0.06], [0, 7.0, 0.3], [0, 7.7, 0.8], [0, 8.2, 1.5], [0, 8.42, 2.2]];
  for (let i = 1; i < arc.length; i++) make.bar(arc[i - 1], arc[i], 0.04, 0.035, ZINC);
  return make.box(-0.12, 8.36, 2.1, 0.12, 8.47, 2.8, ZINC).box(-0.09, 8.33, 2.2, 0.09, 8.36, 2.75, BULB).finish();
}

const wallPiece = () => smith().box(0, -0.7, -0.17, 1, 1.45, 0.17, WALL).box(0, 1.45, -0.21, 1, 1.56, 0.21, CAP).finish();

function wirePiece(): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  for (const [z, y] of WIRES) for (let k = 0; k <= 8; k++) {
    const base = position.length / 3;
    for (const edge of [-1, 1]) position.push(k / 8 + edge * 2, y, z); // which edge is folded into x: see the shader
    if (k) index.push(base, base + 1, base - 1, base, base - 1, base - 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setIndex(index);
  return geometry;
}

const SOLID_VERT = /* glsl */ `
in float aSkin;
in vec3 aFrom;
in vec3 aTo; // a wall's other end, or which way a post faces (as x and z)
in float aShare;
${GROUND_GLSL}
out vec3 vPos, vLocal;
flat out float vSkin, vShare;
void main() {
  #ifdef BETWEEN
  vec2 d = normalize(aTo.xz - aFrom.xz), side = vec2(-d.y, d.x);
  vec3 world = mix(aFrom, aTo, position.x) + vec3(side.x * position.z, position.y, side.y * position.z);
  vLocal = vec3(position.x * distance(aFrom.xz, aTo.xz), position.yz);
  #else
  vec2 d = aTo.xz, side = vec2(-d.y, d.x);
  vec3 p = position;
  if (aSkin > 4.5 && fract(aShare * 13.0) > 0.22) p = vec3(0.0); // only some poles have a leaning stay
  // Poles lean a little, each its own way.
  p.xz += (vec2(fract(aShare * 31.0), fract(aShare * 57.0)) - 0.5) * 0.03 * p.y;
  vec3 world = aFrom + vec3(d.x * p.x + side.x * p.z, p.y, d.y * p.x + side.y * p.z);
  vLocal = p;
  #endif
  vPos = world - cameraPosition;
  vSkin = aSkin;
  vShare = aShare;
  gl_Position = projectionMatrix * viewMatrix * vec4(world - vec3(0.0, earthDrop(world.xz), 0.0), 1.0);
}
`;

const SOLID_FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
${CLOUD_GLSL}
uniform sampler2D uHills;
uniform float uNearSize;
${LIGHT_GLSL}
in vec3 vPos, vLocal;
flat in float vSkin, vShare;
out vec4 outColor;
#define gl_FragColor outColor
void main() {
  vec3 view = -normalize(vPos), at = vPos + cameraPosition;
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (dot(n, view) < 0.0) n = -n;
  int skin = int(vSkin + 0.5);
  float shine = 0.0, px = fwidth(vLocal.x) + fwidth(vLocal.y) + 1e-3;
  vec2 face = vec2(at.x + at.z, at.y);
  float stain = noise(face * vec2(2.3, 0.5)) * 0.6 + noise(face * 5.0) * 0.4;
  vec3 color = vec3(0.32, 0.3, 0.27) * (0.65 + 0.55 * stain);
  if (skin == ${ZINC}) { color = vec3(0.36, 0.38, 0.4) * (0.85 + 0.25 * stain); shine = 0.35; }
  else if (skin == ${BLUE}) { color = vec3(0.02, 0.105, 0.36) * (0.8 + 0.3 * stain); shine = 0.3; }
  else if (skin == ${RUST}) color = mix(vec3(0.1, 0.075, 0.06), vec3(0.2, 0.08, 0.035), stain);
  else if (skin == ${BULB}) color = vec3(0.6);
  else if (skin >= ${WALL}) {
    if (vShare < 0.72) {
      // Cut laterite blocks, black with moss where the rain runs down them.
      vec2 brick = vec2((at.x + at.z) * 0.72 / 0.36, vLocal.y / 0.2);
      brick.x += mod(floor(brick.y), 2.0) * 0.5;
      float joint = max(1.0 - smoothstep(0.03, 0.08, abs(fract(brick.x) - 0.5) < 0.5 ? min(fract(brick.x), 1.0 - fract(brick.x)) : 1.0), 1.0 - smoothstep(0.05, 0.13, min(fract(brick.y), 1.0 - fract(brick.y))));
      float close = clamp(1.5 - px / 0.1, 0.0, 1.0);
      color = vec3(0.225, 0.092, 0.062) * mix(1.0, 0.65 + 0.7 * hash(floor(brick) + floor(vShare * 90.0)), close) * (0.75 + 0.5 * noise(face * 19.0));
      color = mix(color, vec3(0.055, 0.04, 0.034), joint * close * 0.85);
      color = mix(color, vec3(0.05, 0.043, 0.036), smoothstep(0.4, 0.8, stain * 0.7 + 0.45 * smoothstep(0.7, 1.5, vLocal.y)) * 0.75);
    } else {
      color = vShare < 0.86 ? vec3(0.55, 0.52, 0.46) : vShare < 0.94 ? vec3(0.56, 0.42, 0.38) : vec3(0.5, 0.45, 0.26);
      if (skin == ${CAP}) color = vec3(0.22, 0.22, 0.23);
      color *= 1.0 - 0.6 * smoothstep(0.45, 0.85, stain);
      color = mix(color, vec3(0.2, 0.095, 0.055), (1.0 - smoothstep(0.05, 0.6, vLocal.y)) * 0.6);
    }
  }
  color = lightOn(color, n, view, at, shine) * (skin >= ${WALL} ? mix(0.5, 1.0, smoothstep(-0.1, 0.7, vLocal.y)) : 1.0);
  if (skin == ${BULB}) color += vec3(9.0, 6.6, 3.6) * clamp(max(1.0 - uSunDir.y * 4.0, uCloud * uCloud * 0.8), 0.0, 1.0);
  outColor = vec4(throughAir(color, vPos), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const WIRE_VERT = /* glsl */ `
in vec3 aFrom, aTo;
in float aShare;
${GROUND_GLSL}
out vec3 vPos;
out float vThick;
void main() {
  float edge = position.x > 1.5 ? 1.0 : -1.0, t = position.x - edge * 2.0;
  vec2 d = normalize(aTo.xz - aFrom.xz), side = vec2(-d.y, d.x);
  vec3 world = mix(aFrom, aTo, t) + vec3(side.x * position.z, position.y - (0.5 + 0.5 * fract(aShare * 7.0 + position.z)) * 4.0 * t * (1.0 - t), side.y * position.z);
  vec3 to = world - cameraPosition;
  float dist = length(to), wide = max(0.011, dist * 0.00055);
  vThick = 0.014 / wide;
  world += normalize(cross(vec3(d.x, 0.0, d.y), to)) * edge * wide;
  vPos = to;
  gl_Position = projectionMatrix * viewMatrix * vec4(world - vec3(0.0, earthDrop(world.xz), 0.0), 1.0);
}
`;

const WIRE_FRAG = /* glsl */ `
precision highp float;
uniform float uTime;
in vec3 vPos;
in float vThick;
out vec4 outColor;
void main() { outColor = vec4(0.02, 0.021, 0.024, clamp(vThick, 0.0, 1.0) * 0.85); }
`;

const SHADE_VERT = /* glsl */ `
in vec3 aFrom, aTo;
in float aShare; // how tall the thing is
${GROUND_GLSL}
uniform vec3 uSunDir;
out vec3 vPos;
out vec2 vAt;
void main() {
  vAt = position.xy;
  vec2 xz = mix(aFrom.xz, aTo.xz, position.x) - uSunDir.xz / max(uSunDir.y, 0.25) * aShare * position.y;
  vPos = vec3(xz.x, groundAt(xz) + 0.03, xz.y) - cameraPosition;
  vec3 at = cameraPosition + vPos * (1.0 - min(0.012, 1.5 / length(vPos)));
  gl_Position = projectionMatrix * viewMatrix * vec4(at - vec3(0.0, earthDrop(xz), 0.0), 1.0);
}
`;

const SHADE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uSunDir;
uniform float uCloud;
${SHADE_GLSL}
in vec3 vPos;
in vec2 vAt;
out vec4 outColor;
void main() { outColor = vec4(0.012, 0.014, 0.02, 0.66 * (1.0 - castOn(vPos + cameraPosition, 0.1).near) * (1.0 - uCloud * 0.8) * (1.0 - smoothstep(0.9, 1.0, vAt.y)) * exp(-length(vPos) / 1500.0)); }
`;

export function createRoadside(ways: Way[], town: Town, ground: (x: number, z: number) => number, shared: Record<string, IUniform>, reach: number, defines: Record<string, string>) {
  const stretches = cutWays(ways);
  const group = new Group();
  const layer = (shape: BufferGeometry, most: number, look: ConstructorParameters<typeof ShaderMaterial>[0]) => {
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(shape.getIndex());
    for (const name of Object.keys(shape.attributes)) geometry.setAttribute(name, shape.getAttribute(name));
    const slots = [3, 3, 1].map((size) => new InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(DynamicDrawUsage));
    ["aFrom", "aTo", "aShare"].forEach((name, i) => geometry.setAttribute(name, slots[i]));
    const mesh = new Mesh(geometry, new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, uniforms: shared, ...look, defines: { ...defines, ...look?.defines } }));
    mesh.frustumCulled = false;
    group.add(mesh);
    const [from, to, share] = slots;
    let count = 0;
    return {
      mesh,
      clear: () => (count = 0),
      add(x: number, y: number, z: number, x2: number, y2: number, z2: number, own: number) {
        if (count >= most) return;
        from.setXYZ(count, x, y, z);
        to.setXYZ(count, x2, y2, z2);
        share.setX(count++, own);
      },
      send() {
        geometry.instanceCount = count;
        mesh.visible = count > 0;
        for (const slot of slots) {
          slot.clearUpdateRanges();
          slot.addUpdateRange(0, count * slot.itemSize);
          slot.needsUpdate = true;
        }
      },
    };
  };
  const solid = { vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG };
  const patch = new BufferGeometry();
  patch.setAttribute("position", new BufferAttribute(Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  patch.setIndex([0, 1, 2, 0, 2, 3]);
  const posts = [electricPole(), transformer(), streetLight()].map((shape) => layer(shape, 700, solid));
  const walls = layer(wallPiece(), 3600, { ...solid, defines: { BETWEEN: 1 } });
  const wires = layer(wirePiece(), 700, { vertexShader: WIRE_VERT, fragmentShader: WIRE_FRAG, ...SHADE_BLEND });
  const shades = layer(patch, 5200, { vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, ...SHADE_BLEND });
  const layers = [...posts, walls, wires, shades];

  let parked: number[] = [];
  let [atX, atZ, sunX] = [Infinity, Infinity, 0];
  let waiting = true;
  // Poles and walls as the sun sees them, for shade.ts.
  const casters = [...posts, walls].map(({ mesh }) => {
    const { defines, uniforms } = mesh.material;
    const caster = new Mesh(mesh.geometry, new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, defines, uniforms, vertexShader: SOLID_VERT, fragmentShader: DEPTH_FRAG }));
    caster.frustumCulled = false;
    return caster;
  });
  return {
    group,
    casters: { near: casters },
    /** x, z, direction, kind and share of every parked vehicle around the camera. */
    parked: () => parked,
    /** True when things have been laid out anew. */
    update(eye: Vector3): boolean {
      group.visible = eye.y - ground(eye.x, eye.z) < reach * 0.8;
      const sun: Vector3 = shared.uSunDir.value;
      if (!group.visible || (!waiting && Math.hypot(eye.x - atX, eye.z - atZ) < 35 && sun.x === sunX)) return false;
      [atX, atZ, sunX, waiting] = [eye.x, eye.z, sun.x, false];
      for (const it of layers) it.clear();
      parked = [];
      let left = 10; // stretches worked out per frame
      const low = Math.hypot(sun.x, sun.z) || 1;
      const [wx, wz] = [(-sun.z / low) * 0.11, (sun.x / low) * 0.11];
      for (const stretch of stretches) {
        const [x, z, radius] = stretch.round;
        const gap = Math.hypot(x - eye.x, z - eye.z) - radius;
        if (gap > reach) continue;
        if (!stretch.made) {
          if (!left) {
            waiting = true;
            continue;
          }
          left--;
          stretch.made = furnish(stretch, ways, town, ground);
        }
        const kit = stretch.made;
        for (let i = 0; i < kit.posts.length; i += 7) {
          const [kind, px, py, pz, dx, dz, share] = kit.posts.slice(i, i + 7);
          posts[kind].add(px, py, pz, dx, 0, dz, share);
          if (gap < reach * 0.6) shades.add(px - wx, py, pz - wz, px + wx, py, pz + wz, 8);
        }
        for (let i = 0; i < kit.wires.length; i += 7) wires.add(...(kit.wires.slice(i, i + 7) as [number, number, number, number, number, number, number]));
        for (let i = 0; i < kit.walls.length; i += 7) {
          const wall = kit.walls.slice(i, i + 7) as [number, number, number, number, number, number, number];
          walls.add(...wall);
          if (gap < reach * 0.6) shades.add(wall[0], wall[1], wall[2], wall[3], wall[4], wall[5], 1.5);
        }
        parked.push(...kit.parked);
      }
      for (const it of layers) it.send();
      return true;
    },
    dispose() {
      for (const { mesh } of layers) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      for (const caster of casters) caster.material.dispose();
    },
  };
}
