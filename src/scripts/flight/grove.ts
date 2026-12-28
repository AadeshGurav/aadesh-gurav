/**
 * The trees and grass right around the camera, built leaf by leaf instead of from one flat picture. Every twig and palm
 * frond is a photo of real leaves on a small card (tools/ratnagiri-map/trees.html), so a whole tree is a few hundred
 * triangles. The graphics card works out where trees stand, as it does for the far ones in trees.ts, and the answer is
 * read back so only the trees in view are drawn.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  DynamicDrawUsage,
  Frustum,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Sphere,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Camera,
  type IUniform,
  type WebGLRenderer,
} from "three";
import { photoTexture } from "./land.ts";
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL, TREE_GLSL } from "./land-shader.ts";
import { EDGE_BLEND, type MapData } from "./map-data.ts";
import { gustAt, swing, type Wash } from "./physics.ts";
import { SHADE_GLSL } from "./shade.ts";
import shapes from "./tree-shapes.json" with { type: "json" };

export interface GroveQuality {
  /** How far full trees reach, in metres; within the first half of it they carry all their twigs. */
  reach: number;
  spacing: number;
  /** Grass tufts across, and metres between them. */
  tufts: number;
  tuftGap: number;
  anisotropy: number;
}

interface Crown {
  twigs: string;
  limbs: string;
}
interface Palm {
  lean: number;
  height: number;
  fronds: number[][];
  scale: number;
  at: number[];
}

/** Wood, twig or frond. */
const WOOD = 0;
const TWIG = 1;
const FROND = 2;

type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Undoes the packing in trees.html: three bytes a point, for a tree 1 tall standing on 0. */
export function unpackPoints(text: string): V3[] {
  const raw = atob(text);
  return Array.from({ length: raw.length / 3 }, (_, i) => [(raw.charCodeAt(i * 3) - 128) / 127, raw.charCodeAt(i * 3 + 1) / 255, (raw.charCodeAt(i * 3 + 2) - 128) / 127]);
}

function sculptor() {
  const at: number[] = [];
  const face: number[] = [];
  const skin: number[] = [];
  const index: number[] = [];
  const add = (p: V3, n: V3, u: number, v: number, part: number, share: number) => {
    at.push(...p);
    face.push(...n);
    skin.push(u, v, part, share);
    return at.length / 3 - 1;
  };
  return {
    /** A tapering limb through a few points. */
    limb(points: V3[], thick: number[], sides: number, share = 0) {
      const first = at.length / 3;
      let along = 0;
      points.forEach((p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];
        const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        const right = new Vector3(d.y, -d.x, 0.001).cross(d).normalize();
        const fore = new Vector3().crossVectors(d, right);
        if (i) along += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1], p[2] - points[i - 1][2]);
        for (let s = 0; s <= sides; s++) {
          const t = (s / sides) * Math.PI * 2;
          const n: V3 = [0, 1, 2].map((k) => right.getComponent(k) * Math.cos(t) + fore.getComponent(k) * Math.sin(t)) as V3;
          add([p[0] + n[0] * thick[i], p[1] + n[1] * thick[i], p[2] + n[2] * thick[i]], n, s / sides, along, WOOD, share);
          if (i && s) {
            const here = first + i * (sides + 1) + s;
            index.push(here, here - 1, here - sides - 1, here - 1, here - sides - 2, here - sides - 1);
          }
        }
      });
    },
    /** A leafy card that the shader turns; `n` points out of the crown. */
    twig(p: V3, n: V3, share: number) {
      const [a, b, c, d] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(p, n, u, v, TWIG, share));
      index.push(a, b, c, a, c, d);
    },
    /** One palm leaf: a strip folded along its rib, `rows` of [left, rib, right]. */
    frond(rows: V3[][], normals: V3[][], share: number) {
      rows.forEach((row, i) => {
        const here = row.map((p, k) => add(p, normals[i][k], k - 1, i / (rows.length - 1), FROND, share));
        if (i) for (const k of [0, 1]) index.push(here[k], here[k + 1], here[k] - 3, here[k + 1], here[k + 1] - 3, here[k] - 3);
      });
    },
    finish(): BufferGeometry {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(Float32Array.from(at), 3));
      geometry.setAttribute("aFace", new BufferAttribute(Float32Array.from(face), 3));
      geometry.setAttribute("aSkin", new BufferAttribute(Float32Array.from(skin), 4));
      geometry.setIndex(new BufferAttribute(Uint16Array.from(index), 1));
      return geometry;
    },
  };
}

/** Mango (kind 0) or badam (kind 1). `share` of the twigs are kept, for trees further off. */
function broadTree(crown: Crown, badam: boolean, share: number): BufferGeometry {
  const make = sculptor();
  const twigs = unpackPoints(crown.twigs);
  const limbs = unpackPoints(crown.limbs);
  const middle: V3 = [0, 1, 2].map((k) => (Math.min(...twigs.map((p) => p[k])) + Math.max(...twigs.map((p) => p[k]))) / 2) as V3;
  const fork = badam ? 0.9 : 0.27;
  make.limb([[0, -0.04, 0], [0.004, 0.05, 0], [0.012, fork * 0.6, 0.004], [0.006, fork, 0]], badam ? [0.028, 0.02, 0.014, 0.004] : [0.062, 0.042, 0.034, 0.03], share < 1 ? 5 : 7);
  for (const p of limbs) {
    const from: V3 = badam ? [0.008, Math.max(0.16, p[1] - 0.09), 0.002] : [0.006, fork - 0.02, 0];
    const bend: V3 = badam ? [mix(from[0], p[0], 0.5), mix(from[1], p[1], 0.75), mix(from[2], p[2], 0.5)] : [p[0] * 0.42, mix(fork, p[1], 0.55), p[2] * 0.42];
    make.limb([from, bend, p], badam ? [0.008, 0.006, 0.003] : [0.022, 0.014, 0.006], share < 1 ? 3 : 5);
  }
  // Steps through the list so that any share of it still covers the whole crown.
  const keep = Math.round(twigs.length * share);
  for (let i = 0; i < keep; i++) {
    const p = twigs[(i * 97) % twigs.length];
    const out = p.map((v, k) => (v - middle[k]) * (k === 1 ? 1.15 : 1)) as V3;
    make.twig(p, out, (i * 0.61803) % 1);
  }
  return make.finish();
}

/** A coconut palm with the same trunk and fronds as its far picture. */
function palmTree({ lean, height, fronds, scale, at }: Palm, share: number): BufferGeometry {
  const make = sculptor();
  const put = (x: number, y: number, z: number): V3 => [x * scale + at[0], y * scale + at[1], z * scale + at[2]];
  const trunk = (t: number): V3 => [lean * t * t * height, t * height, lean * 0.09 * t * height];
  const steps = share < 1 ? 5 : 9;
  const stops = Array.from({ length: steps + 1 }, (_, i) => (i / steps) ** 1.3);
  make.limb(stops.map((t) => put(...trunk(t))), stops.map((t) => (0.2 - 0.08 * t + 0.16 * Math.exp(-t * 22)) * scale), share < 1 ? 5 : 8, 1);
  const [tx, ty, tz] = trunk(1);
  const rows = share < 1 ? 5 : 8;
  fronds.forEach(([around, rise, long, age], f) => {
    if (share < 1 && f % 3 === 2) return;
    const [ox, oz] = [Math.cos(around), Math.sin(around)];
    let [reach, y, tilt] = [0, 0, rise];
    const cards: V3[][] = [];
    const normals: V3[][] = [];
    for (let s = 0; s <= 46; s++) {
      if (Math.floor((s * rows) / 46) !== Math.floor(((s - 1) * rows) / 46)) {
        const wide = share < 1 ? 1.05 : 0.86;
        const drop = wide * (0.2 + age * 0.4);
        const [nx, ny] = [-Math.sin(tilt), Math.cos(tilt)];
        const side = (k: number) => put(tx + ox * reach - oz * wide * k, ty + y - (k ? drop : 0), tz + oz * reach + ox * wide * k);
        cards.push([side(-1), side(0), side(1)]);
        normals.push([-1, 0, 1].map((k) => [ox * nx - oz * k * 0.55, ny, oz * nx + ox * k * 0.55] as V3));
      }
      const step = long / 46;
      reach += Math.cos(tilt) * step;
      y += Math.sin(tilt) * step;
      tilt -= ((0.8 + age * 0.5) * (0.35 + (1.4 * s) / 46)) / 46;
    }
    make.frond(cards, normals, age);
  });
  if (share === 1) {
    for (let i = 0; i < 8; i++) {
      const [x, y, z] = [tx + Math.cos(i * 2.4) * 0.34, ty - 0.35 - (i % 3) * 0.13, tz + Math.sin(i * 2.4) * 0.34];
      make.limb([put(x, y - 0.17, z), put(x, y - 0.02, z), put(x, y + 0.14, z)], [0.03, 0.15, 0.03].map((r) => r * scale), 5, 2);
    }
  }
  return make.finish();
}

/** Three suru (casuarina) stems together: bare straight trunks, then short rising branches hung with wisps of needles. */
function suruClump(share: number): BufferGeometry {
  const make = sculptor();
  const wisps = share < 1 ? 30 : 74;
  [[0, 0, 1], [0.17, 0.1, 0.86], [-0.12, 0.18, 0.74]].forEach(([x, z, tall], s) => {
    const lean = (y: number): V3 => [x + 0.03 * y * y * (s - 1), y * tall, z + 0.02 * y * y];
    make.limb([lean(-0.03), lean(0.3), lean(0.65), lean(0.98)], [0.013, 0.01, 0.006, 0.001], share < 1 ? 4 : 6);
    for (let i = 0; i < wisps; i++) {
      const up = (i + 0.5) / wisps;
      const y = mix(0.26, 0.98, up) + 0.02 * Math.sin(i * 5.1 + s);
      const around = i * 2.4 + s + Math.sin(i * 1.7);
      // Widest a third of the way up the crown, coming to a loose point.
      const wide = 0.19 * Math.min(1, 0.5 + up * 2) * (1.04 - up) ** 0.75 * (0.3 + 0.7 * ((i * 0.618) % 1));
      const [ox, oz] = [Math.cos(around), Math.sin(around)];
      const stem = lean(y);
      const tip: V3 = [stem[0] + ox * wide, stem[1] + wide * 0.5, stem[2] + oz * wide];
      if (share === 1 && i % 3 === 0) make.limb([lean(y - 0.02), tip], [0.003, 0.0008], 3);
      make.twig(tip, [ox * (0.2 + wide * 2), up * 0.3 - 0.05, oz * (0.2 + wide * 2)], (i * 0.61803 + s * 0.37) % 1);
    }
  });
  return make.finish();
}

/** A wisp of suru needles, drawn here instead of downloaded: they are only fine hanging lines. */
function needles(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext("2d")!;
  for (let i = 0; i < 58; i++) {
    const [a, b, c] = [0.618, 0.755, 0.57].map((step) => (i * step) % 1);
    const from = 128 + (a - 0.5) * 90;
    const top = 14 + b * 90;
    const out = (a - 0.5) * 210;
    pen.strokeStyle = `hsl(${74 + c * 22} ${15 + b * 13}% ${23 + c * 20}%)`;
    pen.lineWidth = 1.3 + c * 1.5;
    pen.beginPath();
    pen.moveTo(from, top);
    pen.quadraticCurveTo(from + out * 0.55, top + 20, from + out * 0.75, Math.min(250, top + 70 + c * 100));
    pen.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const TREE_VERT = /* glsl */ `
in vec3 aFace;
in vec4 aSkin;  // corner or place on the skin, wood / twig / frond, a share of its own
in vec4 aTree;  // foot of the tree, and its height
in vec2 aOwn;   // which way it is turned, a share of its own
in vec4 aLean;  // how far the jet's air has bent the trunk (xy) and the leaves (zw), from physics.ts
uniform float uWaves10; // the day's wind
${GROUND_GLSL}
${AIR_GLSL}
${CLOUD_GLSL}
${SHADE_GLSL}
uniform float uClose;
uniform sampler2D uHills;
out vec2 vUv;
out vec3 vNormal, vTint, vSun, vSky, vPos;
flat out float vPart;
vec3 turned(vec3 v, vec2 t) { return vec3(v.x * t.x + v.z * t.y, v.y, v.z * t.x - v.x * t.y); }
void main() {
  vec2 turn = vec2(cos(aOwn.x), sin(aOwn.x));
  float tall = aTree.w, part = aSkin.z, own = aSkin.w;
  vec3 local = turned(position, turn) * tall;
  vec3 foot = aTree.xyz - vec3(0.0, 0.15, 0.0);
  vec3 out_ = turned(aFace, turn);
  float sway = sin(uTime * 1.3 + aTree.x * 0.11 + aTree.z * 0.07) + 0.5 * sin(uTime * 2.9 + own * 40.0);
  sway *= 0.4 + uWaves10 * 0.6;
  local.xz += vec2(0.012, 0.007) * sway * local.y;
  #ifndef OUTLINE
  // Bends more the higher up, and the leaves stream further than the wood that holds them.
  vec2 bend = aLean.xy * position.y * position.y * tall;
  if (part > 0.5) {
    float loose = max(length(position.xz) - 0.07, 0.0) * tall; // nothing where the leaves join the wood
    float buffet = length(aLean.zw) * sin(uTime * (24.0 + own * 14.0) + own * 60.0 + position.x * 9.0);
    bend += (aLean.zw + vec2(-aLean.w, aLean.z) * buffet * 0.5) * loose;
    local.y += buffet * loose * 0.16;
  }
  local.xz += bend;
  local.y -= dot(bend, bend) / (tall * 1.6);
  #endif
  vec3 world = foot + local;
  vec3 back = normalize(cameraPosition - world);
  vTint = vec3(1.0);
  vPart = part;
  float shade = cloudShade(aTree.xz) * textureLod(uHills, aTree.xz / uNearSize + 0.5, 0.0).r;
  float deep = 1.0;
  if (part < 0.5) {
    vUv = vec2(aSkin.x, aSkin.y * tall);
    vNormal = out_;
    // Bark is grey and mossy; a palm's trunk is paler and ringed; coconuts are green.
    vTint = own < 0.5 ? vec3(0.9, 0.86, 0.78) : own < 1.5 ? vec3(1.25, 1.18, 1.06) * (0.72 + 0.4 * fract(vUv.y * 3.2)) : vec3(1.1, 1.25, 0.35);
    deep = own < 0.5 ? mix(1.0, 0.45, smoothstep(0.2, 0.5, position.y)) : 1.0;
  } else if (part < 1.5) {
    float far = length(aFace) * 2.1;
    vec3 rim = out_ / max(length(out_), 1e-3);
    #ifdef SURU
    vec3 lie = vec3(0.0, -back.y, 0.0); // its needles hang
    #elif defined(BADAM)
    vec3 lie = vec3(0.0, 0.9, 0.0); // its leaves lie in flat tiers
    #else
    vec3 lie = rim * 0.55 + vec3(0.0, 0.25, 0.0);
    #endif
    vec3 wild = vec3(fract(own * 17.3), fract(own * 31.7), fract(own * 53.1)) - 0.5;
    vec3 facing = normalize(back + lie + wild * 0.9);
    vec3 side = normalize(vec3(facing.z, 0.0, -facing.x) + vec3(1e-4, 0.0, 0.0));
    vec3 up = cross(facing, side);
    #ifdef SURU
    float spin = (own - 0.5) * 0.9 + sway * 0.12;
    #else
    float spin = own * 6.2832 * 7.0 + sway * 0.05;
    #endif
    side = side * cos(spin) + up * sin(spin);
    up = cross(facing, side);
    float size = TWIG_SIZE * tall * (0.8 + 0.5 * fract(own * 7.7));
    #ifdef SURU
    size *= mix(1.3, 0.5, position.y);
    #endif
    world += (side * aSkin.x + up * aSkin.y) * size;
    float tile = step(0.5, fract(own * 3.7));
    #ifdef SURU
    vUv = aSkin.xy * 0.5 + 0.5;
    #elif defined(BADAM)
    vUv = (vec2(tile, 1.0) * 256.0 + (aSkin.xy * vec2(1.0, -1.0) * 0.5 + 0.5) * 252.0 + 2.0) / vec2(1024.0, 512.0);
    #else
    vUv = (vec2(tile, 0.0) * 256.0 + (aSkin.xy * vec2(1.0, -1.0) * 0.5 + 0.5) * 252.0 + 2.0) / vec2(1024.0, 512.0);
    #endif
    vNormal = normalize(rim * 0.8 + facing * 0.45 + vec3(0.0, 0.2, 0.0));
    // Twigs deep in the crown, low down, or on the side away from the sun get less light.
    deep = mix(0.4, 1.0, smoothstep(0.35, 0.95, far)) * mix(0.62, 1.0, smoothstep(-0.7, 0.4, rim.y * min(far, 1.0)));
    shade *= mix(0.25, 1.0, smoothstep(-0.55, 0.45, dot(rim, uSunDir) * min(far, 1.0)));
    vTint = mix(vec3(0.8, 0.95, 0.75), vec3(1.35, 1.3, 1.0), fract(own * 11.3)) * mix(0.85, 1.2, aOwn.y);
    #ifdef SURU
    vTint *= vec3(0.86, 0.8, 0.95);
    #endif
  } else {
    vUv = (vec2(512.0 + step(0.5, fract(own * 9.1)) * 128.0, 0.0) + vec2(aSkin.x * 0.5 + 0.5, 1.0 - aSkin.y) * vec2(126.0, 508.0) + vec2(1.0, 2.0)) / vec2(1024.0, 512.0);
    vNormal = normalize(out_);
    deep = mix(1.0, 0.6, own);
    vTint = own > 0.9 ? vec3(1.5, 0.85, 0.5) : mix(vec3(1.0, 1.1, 0.9), vec3(1.15, 1.0, 0.7), own) * mix(0.85, 1.25, aOwn.y);
    world.y -= sway * 0.02 * length(position.xz) * tall;
  }
  vPos = world - cameraPosition;
  #ifndef OUTLINE
  shade *= castOn(world, part < 0.5 ? 0.35 : 0.9).sun;
  #endif
  vSun = uSunColor * shade * 0.6;
  vSky = skyLight(vNormal * vec3(0.6, 0.5, 0.6) + vec3(0.0, 0.7, 0.0), 5.0) * deep;
  vSun *= mix(0.55, 1.0, deep);
  gl_Position = projectionMatrix * viewMatrix * vec4(world - vec3(0.0, earthDrop(world.xz), 0.0), 1.0);
  // The last trees before the far pictures take over shrink their leaves away one by one.
  #ifndef OUTLINE
  if (part > 0.5 && length(aTree.xz - uEye.xz) > uClose * (0.86 + 0.14 * own)) gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
  #endif
}
`;

const TREE_FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
uniform sampler2D uTwigs, uNeedles;
in vec2 vUv;
in vec3 vNormal, vTint, vSun, vSky, vPos;
flat in float vPart;
out vec4 outColor;
#define gl_FragColor outColor
void main() {
  vec3 view = -normalize(vPos);
  vec3 n = normalize(vNormal), color;
  float solid = 1.0;
  if (vPart < 0.5) {
    // The bark picture is mirrored back and forth so it never shows a seam.
    vec2 q = abs(fract(vUv * vec2(1.0, 0.35)) * 2.0 - 1.0);
    color = texture(uTwigs, (vec2(770.0, 258.0) + q * 252.0) / vec2(1024.0, 512.0)).rgb * vTint;
    color *= vSun * max(dot(n, uSunDir), 0.0) + vSky * (0.65 + 0.35 * n.y);
  } else {
    #ifdef SURU
    vec4 leaf = texture(uNeedles, vUv);
    leaf.rgb /= max(leaf.a, 0.05);
    vec2 px = fwidth(vUv) * 256.0;
    #else
    vec4 leaf = texture(uTwigs, vUv);
    vec2 px = fwidth(vUv) * vec2(1024.0, 512.0);
    #endif
    float edge = 0.5 / (1.0 + 0.45 * max(log2(max(px.x, px.y)), 0.0));
    solid = (leaf.a - edge) / max(fwidth(leaf.a), 0.08) + 0.5;
    if (solid < 0.05) discard;
    if (vPart > 1.5 && dot(n, view) < 0.0) n = -n;
    color = mix(vec3(dot(leaf.rgb, vec3(0.3, 0.6, 0.1))), leaf.rgb, 0.8) * vTint * vec3(0.92, 0.94, 1.0);
    float sun = dot(n, uSunDir);
    // Leaves glow yellow-green when the sun is behind them, and shine a little on their waxy side.
    float through = pow(max(-dot(view, uSunDir) * 0.5 + 0.5, 0.0), 3.0) * (0.35 + 0.65 * max(-sun, 0.0));
    float wax = pow(max(dot(n, normalize(view + uSunDir)), 0.0), 24.0) * 0.05;
    color = color * (vSun * (max(sun * 0.85 + 0.15, 0.0) + vec3(0.5, 0.6, 0.16) * through) + vSky * (0.62 + 0.38 * n.y)) + vSun * wax;
  }
  outColor = vec4(throughAir(color, vPos), clamp(solid, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const GRASS_VERT = /* glsl */ `
in vec2 aCell;
${GROUND_GLSL}
${AIR_GLSL}
${CLOUD_GLSL}
${TREE_GLSL}
${SHADE_GLSL}
uniform sampler2D uPlan, uHills;
uniform vec3 uPlanFrame;
uniform float uTuftGap, uTuftReach;
uniform vec3 uJet;
uniform vec2 uJetNose;
uniform float uWash;
out vec2 vUv;
out vec3 vLight, vPos;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
  vec2 cell = floor(uEye.xz / uTuftGap) + aCell;
  float r1 = hash(cell + 3.1), r2 = hash(cell - 11.9), r3 = hash(cell + 57.3);
  vec2 p = (cell + vec2(r1, r2)) * uTuftGap;
  float dist = length(p - uEye.xz);
  if (dist > uTuftReach || max(abs(p.x), abs(p.y)) > uNearSize * 0.5 - 800.0) return;
  vec2 uv = p / uNearSize + 0.5;
  vec2 d = p - uRunway.xy;
  float along = dot(d, uRunway.zw), across = abs(dot(d, vec2(-uRunway.w, uRunway.z)));
  if (along > -60.0 && along < uRunwaySize.x + 60.0 && across < uRunwaySize.y * 0.5 + 9.0) return;
  vec4 coast = textureLod(uShore, uv, 0.0);
  if ((coast.r - 0.5) * 2.0 * uShoreRange < 14.0 || coast.b > 0.2 || textureLod(uPlanAll, uv, 0.0).r > 0.3) return;
  vec4 plan = textureLod(uPlan, (p - uPlanFrame.xy) / uPlanFrame.z + 0.5, 0.0);
  float edge = (0.5 - plan.g) * 12.0;
  if (edge < 1.3) return;
  float verge = smoothstep(1.2, 2.6, edge) * (1.0 - smoothstep(4.6, 5.9, edge));
  float clump = noise(p * 0.21) * 0.65 + noise(p * 0.7 + 9.0) * 0.35;
  float green = greenness(textureLod(uNearPhoto, uv, 0.0).rgb);
  float lived = textureLod(uPlanAll, uv, 3.0).r;
  float grows = max(verge * 0.85, mix(0.5, 0.75, green) * (1.0 - 0.7 * smoothstep(0.06, 0.3, lived)));
  if (clump * 0.8 + r3 * 0.2 > grows) return;
  float tall = mix(0.3, 0.6, r1) * mix(0.7, 1.9, verge * smoothstep(0.2, 0.6, grows - clump + 0.3)) * (1.0 - smoothstep(uTuftReach * 0.7, uTuftReach, dist));
  float wide = tall * mix(1.1, 1.9, r2);
  vec3 foot = vec3(p.x, groundAt(p), p.y);
  vec3 back = cameraPosition - foot;
  vec3 side = normalize(vec3(back.z, 0.0, -back.x) + vec3(1e-4, 0.0, 0.0));
  vec3 world = foot + side * position.x * wide + vec3(0.0, (position.y + 0.94) * tall, 0.0);
  world.xz += vec2(0.09, 0.05) * (sin(uTime * 2.1 + p.x * 0.3 + p.y * 0.2) + 0.6) * (position.y + 1.0) * tall;
  if (uWash > 0.0) {
    // Grass lies down under the jet and stands up again behind it.
    vec2 q = p - uJet.xz;
    float along = dot(q, uJetNose);
    vec2 off = q - uJetNose * min(along, 18.0);
    float blow = uWash * exp(-(dot(off, off) + pow(uJet.y - foot.y, 2.0)) / 420.0) * exp(min(along - 18.0, 0.0) / 45.0);
    float down = min(blow / 16.0, 1.0) * (0.85 + 0.15 * sin(uTime * 30.0 + r1 * 40.0)) * (position.y + 1.0) * tall;
    world.xz += (off / (length(off) + 1.0) * 0.8 + uJetNose * 0.6) * down;
    world.y -= down * 0.7;
  }
  vUv = (vec2(770.0, 2.0) + (vec2(position.x * (r3 > 0.5 ? 1.0 : -1.0), -position.y) * 0.5 + 0.5) * 252.0) / vec2(1024.0, 512.0);
  vPos = world - cameraPosition;
  Cast near = castOn(foot + vec3(0.0, tall * 0.5, 0.0), 0.1);
  float shade = cloudShade(p) * textureLod(uHills, uv, 0.0).r * near.sun * (1.0 - 0.8 * plan.r * (1.0 - near.houses));
  vec3 tint = mix(vec3(1.0, 0.96, 0.9), vec3(0.42, 0.72, 0.38), green * 0.8) * mix(0.75, 1.2, r3);
  vLight = tint * (uSunColor * shade * 0.6 * (0.35 + 0.5 * uSunDir.y) + skyLight(vec3(0.0, 1.0, 0.0), 6.0)) * mix(0.45, 1.0, position.y * 0.5 + 0.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(world - vec3(0.0, earthDrop(p), 0.0), 1.0);
}
`;

const GRASS_FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
uniform sampler2D uTwigs;
in vec2 vUv;
in vec3 vLight, vPos;
out vec4 outColor;
#define gl_FragColor outColor
void main() {
  vec4 leaf = texture(uTwigs, vUv);
  vec2 px = fwidth(vUv) * vec2(1024.0, 512.0);
  float edge = 0.45 / (1.0 + 0.6 * max(log2(max(px.x, px.y)), 0.0));
  float solid = (leaf.a - edge) / max(fwidth(leaf.a), 0.1) + 0.5;
  if (solid < 0.05) discard;
  outColor = vec4(throughAir(leaf.rgb * vLight, vPos), clamp(solid, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const isPalm = (kind: number) => kind === 2 || kind === 3;

/** Most trees of one kind drawn at once, in either ring. */
const MOST = 420;

export function createGrove(renderer: WebGLRenderer, map: MapData, shared: Record<string, IUniform>, ground: (x: number, z: number) => number, quality: GroveQuality) {
  const { reach, spacing } = quality;
  const twigs = photoTexture(map.twigs, quality.anisotropy);
  const edges = { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1) };
  const wisp = needles();
  const uniforms = { ...shared, uTwigs: { value: twigs }, uNeedles: { value: wisp } };
  const leafKind = (kind: number) => (kind === 1 ? { BADAM: 1 } : kind === 4 ? { SURU: 1 } : {});
  const skin = (kind: number, size: number) =>
    new ShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      alphaToCoverage: true,
      uniforms,
      defines: { ...edges, TWIG_SIZE: size.toFixed(3), ...leafKind(kind) },
      vertexShader: TREE_VERT,
      fragmentShader: TREE_FRAG,
    });

  const [mango, badam, palmA, palmB] = shapes as unknown as [Crown, Crown, Palm, Palm];
  const group = new Group();
  /** Per kind: the ring close by, then the ring behind it with fewer, larger twigs. */
  const stands = [
    [broadTree(mango, false, 1), broadTree(mango, false, 0.42), skin(0, 0.105), skin(0, 0.16)],
    [broadTree(badam, true, 1), broadTree(badam, true, 0.42), skin(1, 0.095), skin(1, 0.145)],
    [palmTree(palmA, 1), palmTree(palmA, 0.5), skin(2, 0.1)],
    [palmTree(palmB, 1), palmTree(palmB, 0.5), skin(3, 0.1)],
    [suruClump(1), suruClump(0.4), skin(4, 0.062), skin(4, 0.095)],
  ].map((parts) => {
    const skins = parts.slice(2) as ShaderMaterial[];
    return (parts.slice(0, 2) as BufferGeometry[]).map((stock, ring) => {
      const geometry = new InstancedBufferGeometry();
      geometry.setIndex(stock.getIndex());
      for (const name of ["position", "aFace", "aSkin"]) geometry.setAttribute(name, stock.getAttribute(name));
      const tree = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage);
      const own = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2).setUsage(DynamicDrawUsage);
      const lean = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage);
      geometry.setAttribute("aTree", tree);
      geometry.setAttribute("aOwn", own);
      geometry.setAttribute("aLean", lean);
      geometry.instanceCount = 0;
      const mesh = new Mesh(geometry, skins[Math.min(ring, skins.length - 1)]);
      mesh.frustumCulled = false;
      group.add(mesh);
      return { mesh, tree, own, lean };
    });
  });

  // The lookup: a small picture whose every pixel is one planting spot. The top half holds each tree's place in its
  // spot, height and kind; the bottom half its turn and shade of green.
  const across = 2 * Math.ceil((reach + 240) / spacing);
  const target = new WebGLRenderTarget(across, across * 2, { depthBuffer: false });
  const from = new Vector2();
  const survey = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    uniforms: { ...shared, uFrom: { value: from }, uAcross: { value: across } },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uNearSize;
      uniform float uAcross, uTime, uCloud;
      uniform vec2 uFrom;
      ${CLOUD_GLSL.replace("uniform float uTime;", "")}
      ${TREE_GLSL}
      out vec4 c;
      void main() {
        vec2 at = floor(gl_FragCoord.xy);
        bool own = at.y >= uAcross;
        vec2 cell = uFrom + at - vec2(0.0, own ? uAcross : 0.0);
        if (own) { c = vec4(hash(cell + 5.7), hash(cell + 27.1), 0.0, 1.0); return; }
        vec4 tree = treeAt(cell);
        c = vec4(tree.xy / uSpacing - cell, tree.z / 20.0, (tree.w + 1.0) / 8.0);
      }`,
  });
  const sheet = new PlaneGeometry(2, 2);
  const desk = new Scene().add(new Mesh(sheet, survey));
  desk.children[0].frustumCulled = false;
  const easel = new OrthographicCamera();
  const pixels = new Uint8Array(across * across * 2 * 4);
  let busy = false;
  let gone = false;
  const middle = new Vector2(Infinity, Infinity);
  /** Seven numbers a tree: foot, height, kind, turn, share. */
  let trees = new Float32Array(0);
  /** How each of them is swinging: lean and speed of the trunk, then of the leaves. `spots` says which tree is which. */
  let swings = new Float32Array(0);
  let spots: string[] = [];
  const awake = new Set<number>();
  const look = (cx: number, cz: number) => {
    busy = true;
    from.set(cx - across / 2, cz - across / 2);
    const [fx, fz] = [from.x, from.y];
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(desk, easel);
    renderer.setRenderTarget(before);
    void renderer.readRenderTargetPixelsAsync(target, 0, 0, across, across * 2, pixels).then(() => {
      if (gone) return;
      const list: number[] = [];
      const names: string[] = [];
      for (let i = 0; i < across * across; i++) {
        const tall = (pixels[i * 4 + 2] / 255) * 20;
        if (tall < 1) continue;
        const x = (fx + (i % across) + pixels[i * 4] / 255) * spacing;
        const z = (fz + Math.floor(i / across) + pixels[i * 4 + 1] / 255) * spacing;
        const own = (i + across * across) * 4;
        list.push(x, ground(x, z), z, tall, Math.round((pixels[i * 4 + 3] / 255) * 8) - 1, (pixels[own] / 255) * Math.PI * 2, pixels[own + 1] / 255);
        names.push(`${fx + (i % across)} ${fz + Math.floor(i / across)}`);
      }
      // Trees that are still swinging carry on in the new list.
      const moving = new Map([...awake].map((j) => [spots[j], swings.slice(j * 8, j * 8 + 8)]));
      awake.clear();
      swings = new Float32Array(names.length * 8);
      names.forEach((name, j) => {
        const was = moving.get(name);
        if (!was) return;
        swings.set(was, j * 8);
        awake.add(j);
      });
      spots = names;
      trees = Float32Array.from(list);
      middle.set(cx, cz);
      busy = false;
    }, () => (busy = false));
  };

  // The same trees as the sun sees them, for shade.ts: every one around the camera, in view or not.
  const leafy = (kind: number, size: number) =>
    new ShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      uniforms,
      defines: { ...edges, OUTLINE: 1, TWIG_SIZE: size.toFixed(3), ...leafKind(kind) },
      vertexShader: TREE_VERT,
      fragmentShader: /* glsl */ `
        precision mediump float;
        #ifdef SURU
        #define uTwigs uNeedles
        #endif
        uniform sampler2D uTwigs;
        in highp vec2 vUv;
        flat in float vPart;
        out vec4 outColor;
        void main() { if (vPart > 0.5 && textureLod(uTwigs, vUv, 1.0).a < 0.4) discard; outColor = vec4(1.0); }`,
    });
  const shadows = stands.map((rings, kind) => {
    const from = rings[1].mesh.geometry;
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(from.getIndex());
    for (const name of ["position", "aFace", "aSkin"]) geometry.setAttribute(name, from.getAttribute(name));
    const tree = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(DynamicDrawUsage);
    const own = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2).setUsage(DynamicDrawUsage);
    geometry.setAttribute("aTree", tree);
    geometry.setAttribute("aOwn", own);
    geometry.instanceCount = 0;
    const mesh = new Mesh(geometry, leafy(kind, kind === 4 ? 0.095 : kind === 1 ? 0.145 : 0.16));
    mesh.frustumCulled = false;
    return { mesh, tree, own };
  });
  const castFrom = new Vector2(Infinity, Infinity);
  let castList = trees;
  /** Lists the trees that throw shadows here. Returns true if the list is new. */
  const cast = (eye: Vector3): boolean => {
    if (castList === trees && Math.hypot(eye.x - castFrom.x, eye.z - castFrom.y) < 24) return false;
    castList = trees;
    castFrom.set(eye.x, eye.z);
    const counts = shadows.map(() => 0);
    for (let i = 0; i < trees.length; i += 7) {
      const kind = trees[i + 4];
      if (counts[kind] >= MOST || Math.hypot(trees[i] - eye.x, trees[i + 2] - eye.z) > reach * 1.25) continue;
      shadows[kind].tree.setXYZW(counts[kind], trees[i], trees[i + 1], trees[i + 2], trees[i + 3]);
      shadows[kind].own.setXY(counts[kind]++, trees[i + 5], trees[i + 6]);
    }
    shadows.forEach(({ mesh, tree, own }, kind) => {
      mesh.geometry.instanceCount = counts[kind];
      mesh.visible = counts[kind] > 0;
      tree.needsUpdate = own.needsUpdate = true;
    });
    return true;
  };

  const card = new PlaneGeometry(2, 2);
  const lawn = new InstancedBufferGeometry();
  lawn.setIndex(card.getIndex());
  lawn.setAttribute("position", card.getAttribute("position"));
  const cells = new Float32Array(quality.tufts ** 2 * 2);
  for (let i = 0; i < quality.tufts ** 2; i++) cells.set([(i % quality.tufts) - quality.tufts / 2, Math.floor(i / quality.tufts) - quality.tufts / 2], i * 2);
  lawn.setAttribute("aCell", new InstancedBufferAttribute(cells, 2));
  lawn.instanceCount = quality.tufts ** 2;
  const grass = new Mesh(
    lawn,
    new ShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      alphaToCoverage: true,
      defines: edges,
      uniforms: { ...uniforms, uTuftGap: { value: quality.tuftGap }, uTuftReach: { value: (quality.tufts / 2 - 1) * quality.tuftGap } },
      vertexShader: GRASS_VERT,
      fragmentShader: GRASS_FRAG,
    }),
  );
  grass.frustumCulled = false;
  group.add(grass);

  const gust = { x: 0, z: 0 };
  const frustum = new Frustum();
  const seen = new Matrix4();
  const ball = new Sphere();
  return {
    group,
    casters: { near: shadows.map(({ mesh }) => mesh) },
    /** Bends the trees in the jet's air. `shed` is called where leaves are torn off. */
    blow(wash: Wash, dt: number, shed: (x: number, y: number, z: number, windX: number, windZ: number, palm: boolean) => void) {
      if (dt <= 0) return;
      const near = wash.push > 0 ? wash.wide * 2.6 + wash.lead + 20 : 0;
      for (let i = 0, j = 0; i < trees.length; i += 7, j++) {
        const close = Math.abs(trees[i] - wash.x) < near && Math.abs(trees[i + 2] - wash.z) < near;
        if (!close && !awake.has(j)) continue;
        const tall = trees[i + 3];
        const palm = isPalm(trees[i + 4]);
        const wind = close ? gustAt(wash, trees[i], trees[i + 1] + tall * 0.75, trees[i + 2], gust) : ((gust.x = gust.z = 0), 0);
        // Tall trees swing slowly, small ones fast; a palm gives far more than a mango. Leaves answer at once.
        swing(swings, j * 8, gust.x, gust.z, (palm ? 1.9 : 2.7) / Math.sqrt(tall), palm ? 0.5 : 0.2, 0.09, palm ? 0.5 : 0.24, dt);
        swing(swings, j * 8 + 4, gust.x, gust.z, palm ? 1.9 : 2.6, palm ? 1.5 : 0.7, 0.13, palm ? 0.9 : 0.42, dt);
        let stir = 0;
        for (let k = 0; k < 8; k++) stir += Math.abs(swings[j * 8 + k]);
        if (stir > 0.004) awake.add(j);
        else {
          awake.delete(j);
          swings.fill(0, j * 8, j * 8 + 8);
        }
        if (wind > 14 && Math.random() < dt * (wind - 10) * 0.9) shed(trees[i], trees[i + 1] + tall * (palm ? 0.9 : 0.4 + Math.random() * 0.5), trees[i + 2], gust.x, gust.z, palm);
      }
    },
    /** What the jet itself has run into: a trunk, or the crown or trunk of a tree with one wing. */
    struck({ x, y, z }: Vector3, rightX: number, rightZ: number): { trunk: boolean; side: number; x: number; y: number; z: number } | null {
      for (let i = 0, j = 0; i < trees.length; i += 7, j++) {
        const dx = trees[i] - x;
        const dz = trees[i + 2] - z;
        const tall = trees[i + 3];
        const palm = isPalm(trees[i + 4]);
        const high = (y - trees[i + 1]) / tall;
        if (Math.abs(dx) > 8 || Math.abs(dz) > 8 || high > (palm ? 1.02 : 0.95)) continue;
        const gap = Math.hypot(dx, dz);
        const trunk = gap < 1.2 && high < (palm ? 0.95 : 0.6);
        const crown = !palm && high > 0.3 ? tall * 0.26 : palm && high > 0.85 ? tall * 0.16 : 0.2;
        if (!trunk && gap > 3.6 + crown) continue;
        const side = Math.sign(dx * rightX + dz * rightZ) || 1;
        for (const at of [2, 6]) {
          swings[j * 8 + at] += rightX * side * 2.5 - rightZ * 2;
          swings[j * 8 + at + 1] += rightZ * side * 2.5 + rightX * 2;
        }
        awake.add(j);
        return { trunk, side, x: trees[i], y, z: trees[i + 2] };
      }
      return null;
    },
    /** True when a new set of trees now throws shadows. */
    update(eye: Vector3, camera: Camera): boolean {
      const high = eye.y - ground(eye.x, eye.z);
      group.visible = high < reach;
      grass.visible = high < quality.tufts * quality.tuftGap * 0.5;
      const cx = Math.round(eye.x / spacing);
      const cz = Math.round(eye.z / spacing);
      const off = Math.max(Math.abs(cx - middle.x), Math.abs(cz - middle.y)) * spacing;
      if (group.visible && !busy && off > 60) look(cx, cz);
      // Until the list for this spot is in, the far pictures stand in for these trees.
      shared.uClose.value = group.visible && off < 240 ? reach : 0;
      shared.uShadeTrees.value = shared.uClose.value ? 1 : 0;
      const counts = stands.map(() => [0, 0]);
      if (shared.uClose.value) {
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
        for (let i = 0; i < trees.length; i += 7) {
          const [x, y, z, tall, kind, turn, own] = trees.subarray(i, i + 7);
          const gap = Math.hypot(x - eye.x, z - eye.z);
          if (gap > reach) continue;
          ball.center.set(x, y + tall * 0.5, z);
          ball.radius = tall * 0.8;
          if (!frustum.intersectsSphere(ball)) continue;
          const ring = gap > reach * 0.45 ? 1 : 0;
          const slot = counts[kind][ring];
          if (slot >= MOST) continue;
          counts[kind][ring]++;
          stands[kind][ring].tree.setXYZW(slot, x, y, z, tall);
          stands[kind][ring].own.setXY(slot, turn, own);
          const j = (i / 7) * 8;
          stands[kind][ring].lean.setXYZW(slot, swings[j], swings[j + 1], swings[j + 4], swings[j + 5]);
        }
      }
      stands.forEach((rings, kind) =>
        rings.forEach(({ mesh, tree, own, lean }, ring) => {
          const count = counts[kind][ring];
          mesh.visible = count > 0;
          mesh.geometry.instanceCount = count;
          if (!count) return;
          for (const slot of [tree, own, lean]) {
            slot.clearUpdateRanges();
            slot.addUpdateRange(0, count * slot.itemSize);
            slot.needsUpdate = true;
          }
        }),
      );
      return shared.uClose.value ? cast(eye) : false;
    },
    dispose() {
      gone = true;
      wisp.dispose();
      for (const { mesh } of shadows) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      for (const { mesh } of stands.flat()) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      lawn.dispose();
      grass.material.dispose();
      card.dispose();
      sheet.dispose();
      survey.dispose();
      target.dispose();
      twigs.dispose();
    },
  };
}
