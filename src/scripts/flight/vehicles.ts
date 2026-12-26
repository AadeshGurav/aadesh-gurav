/** The vehicles on Ratnagiri's roads, moving or parked: shaped bodies with glass, wheels and riders, one draw per kind. */

import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  ZeroFactor,
  type IUniform,
} from "three";
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL, LIGHT_GLSL } from "./land-shader.ts";

export const CAR = 0;
export const AUTO = 1;
export const RIDER = 2;
export const TRUCK = 3;
export const BUS = 4;
export const BIKE = 5;
export const JEEP = 6;

/** What a part is made of. */
const PAINT = 0;
const DARK = 1;
const GLASS = 2;
const CLOTH = 3;
const HEAD = 4;
const METAL = 5;
const FRONT = 6;
const REAR = 7;
const HOOD = 8;

/** Place along the vehicle, bottom, top, half width at the bottom, half width near the top. */
type Slice = [number, number, number, number, number];

function workshop() {
  const at: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const shop = {
    /** A body stretched through slices from tail to nose, with its top edges cut. */
    hull(slices: Slice[], what: number) {
      const first = part.length;
      slices.forEach(([x, low, top, foot, wide], i) => {
        const cut = Math.min(0.1, (top - low) * 0.35, wide * 0.4);
        for (const [y, z] of [[low, foot], [top - cut, wide], [top, wide - cut], [top, cut - wide], [top - cut, -wide], [low, -foot]]) {
          at.push(x, y, z);
          part.push(what);
        }
        if (i) for (let k = 0; k < 6; k++) {
          const [a, b] = [first + i * 6 + k, first + i * 6 + ((k + 1) % 6)];
          index.push(a, b, b - 6, a, b - 6, a - 6);
        }
      });
      for (const ring of [first, part.length - 6]) for (let k = 1; k < 5; k++) index.push(ring, ring + k, ring + k + 1);
      return shop;
    },
    box: (x: number, y: number, z: number, long: number, tall: number, wide: number, what: number) => {
      const base = part.length;
      for (let i = 0; i < 8; i++) {
        at.push(x + (i & 1 ? 0.5 : -0.5) * long, y + (i & 2 ? 0.5 : -0.5) * tall, z + (i & 4 ? 0.5 : -0.5) * wide);
        part.push(what);
      }
      for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6]]) index.push(base + a, base + b, base + c, base + a, base + c, base + d);
      return shop;
    },
    wheels(spots: [number, number][], r: number, wide: number) {
      for (const [x, z] of spots) {
        for (const [radius, half, what] of [[r, wide / 2, DARK], [r * 0.58, wide / 2 + 0.012, METAL]]) {
          const base = part.length;
          for (const side of [-half, half]) for (let k = 0; k < 10; k++) {
            at.push(x + Math.cos((k / 10) * Math.PI * 2) * radius, r + Math.sin((k / 10) * Math.PI * 2) * radius, z + side);
            part.push(what);
          }
          for (let k = 0; k < 10; k++) {
            const next = (k + 1) % 10;
            index.push(base + k, base + next, base + 10 + next, base + k, base + 10 + next, base + 10 + k);
            if (k > 1) index.push(base, base + k - 1, base + k, base + 10, base + 9 + k, base + 10 + k);
          }
        }
      }
      return shop;
    },
    /** Mirrored lamps at both corners. */
    lamps(x: number, y: number, z: number, tall: number, wide: number, what: number) {
      return shop.box(x, y, z, 0.08, tall, wide, what).box(x, y, -z, 0.08, tall, wide, what);
    },
    finish(): BufferGeometry {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(Float32Array.from(at), 3));
      geometry.setAttribute("aPart", new BufferAttribute(Float32Array.from(part), 1));
      geometry.setIndex(index);
      return geometry;
    },
  };
  return shop;
}

function bike(ridden: boolean): BufferGeometry {
  const shop = workshop()
    .wheels([[-0.64, 0], [0.64, 0]], 0.3, 0.1)
    .hull([[-0.85, 0.66, 0.8, 0.06, 0.08], [-0.4, 0.6, 0.86, 0.12, 0.13], [0, 0.6, 0.82, 0.12, 0.12]], DARK)
    .hull([[-0.05, 0.62, 0.9, 0.11, 0.13], [0.2, 0.62, 1.0, 0.13, 0.14], [0.42, 0.74, 0.96, 0.06, 0.08]], PAINT)
    .hull([[-0.3, 0.26, 0.6, 0.13, 0.12], [0.22, 0.24, 0.62, 0.13, 0.12]], METAL)
    .hull([[0.4, 0.8, 1.02, 0.05, 0.05], [0.66, 0.28, 0.44, 0.06, 0.06]], METAL)
    .box(0.4, 1.05, 0, 0.05, 0.05, 0.68, DARK)
    .box(0.56, 0.92, 0, 0.12, 0.16, 0.18, FRONT)
    .box(-0.88, 0.7, 0, 0.06, 0.08, 0.14, REAR);
  if (ridden) {
    shop
      .hull([[-0.34, 0.84, 1.36, 0.15, 0.18], [-0.14, 0.82, 1.46, 0.17, 0.21], [0.02, 0.86, 1.38, 0.14, 0.18]], CLOTH)
      .hull([[-0.14, 1.24, 1.36, 0.23, 0.25], [0.36, 1.02, 1.1, 0.27, 0.29]], CLOTH)
      .hull([[-0.24, 0.74, 0.92, 0.17, 0.18], [0.24, 0.66, 0.84, 0.2, 0.2], [0.26, 0.28, 0.5, 0.19, 0.19]], DARK)
      .hull([[-0.24, 1.52, 1.66, 0.06, 0.07], [-0.16, 1.47, 1.73, 0.1, 0.11], [-0.02, 1.47, 1.72, 0.1, 0.11], [0.05, 1.52, 1.64, 0.06, 0.07]], HEAD);
  }
  return shop.finish();
}

const SHAPES: [() => BufferGeometry, number, number, number][] = [
  // How it is built, then its length, width and height for the shadow.
  [() => workshop()
    .hull([[-2, 0.42, 0.8, 0.68, 0.74], [-1.9, 0.3, 0.97, 0.8, 0.82], [-1.2, 0.22, 1.02, 0.84, 0.85], [0.9, 0.2, 0.98, 0.84, 0.85], [1.65, 0.24, 0.86, 0.82, 0.81], [1.93, 0.32, 0.72, 0.74, 0.72], [2, 0.4, 0.6, 0.6, 0.6]], PAINT)
    .hull([[-1.62, 0.94, 1.02, 0.72, 0.7], [-0.95, 0.94, 1.44, 0.79, 0.65], [-0.2, 0.94, 1.52, 0.8, 0.65], [0.4, 0.94, 1.47, 0.8, 0.64], [1.2, 0.9, 0.99, 0.76, 0.7]], GLASS)
    .wheels([[-1.24, 0.76], [-1.24, -0.76], [1.26, 0.76], [1.26, -0.76]], 0.31, 0.2)
    .lamps(1.92, 0.68, 0.58, 0.13, 0.26, FRONT).lamps(-1.96, 0.8, 0.62, 0.15, 0.24, REAR).finish(), 4, 1.7, 1.45],
  [() => workshop()
    .hull([[-1.32, 0.42, 0.82, 0.56, 0.6], [-1.2, 0.32, 0.88, 0.62, 0.64], [0.5, 0.3, 0.84, 0.62, 0.63], [0.92, 0.32, 0.9, 0.44, 0.44], [1.3, 0.44, 0.74, 0.18, 0.18]], PAINT)
    .hull([[-1.34, 1.3, 1.5, 0.56, 0.52], [-1.16, 1.28, 1.74, 0.63, 0.6], [0.55, 1.3, 1.78, 0.62, 0.58], [0.86, 1.32, 1.54, 0.54, 0.46]], HOOD)
    .hull([[-1.28, 0.86, 1.32, 0.6, 0.6], [-0.8, 0.86, 1.32, 0.62, 0.62]], HOOD)
    .hull([[-0.75, 0.84, 1.3, 0.46, 0.46], [0.2, 0.84, 1.24, 0.46, 0.46]], DARK)
    .hull([[0.84, 0.86, 1.4, 0.52, 0.5], [0.92, 0.86, 1.36, 0.48, 0.46]], GLASS)
    .wheels([[-0.92, 0.56], [-0.92, -0.56], [0.98, 0]], 0.23, 0.12)
    .lamps(1.12, 0.74, 0.2, 0.12, 0.12, FRONT).lamps(-1.33, 0.7, 0.5, 0.1, 0.12, REAR).finish(), 2.6, 1.3, 1.7],
  [() => bike(true), 1.9, 0.5, 1.5],
  [() => workshop()
    .hull([[-3.7, 0.62, 0.98, 0.42, 0.42], [2.5, 0.62, 0.98, 0.42, 0.42]], DARK)
    .hull([[-3.8, 0.98, 2.7, 1.18, 1.18], [0.95, 0.98, 2.7, 1.18, 1.18]], CLOTH)
    .hull([[1.1, 0.6, 2.5, 1.08, 1.1], [2.3, 0.56, 2.56, 1.1, 1.1], [2.72, 0.56, 1.78, 1.08, 1.06], [2.86, 0.6, 1.5, 1, 1]], PAINT)
    .hull([[1.2, 2.5, 2.95, 1.08, 1.12], [2.1, 2.5, 2.9, 1.08, 1.12]], HOOD)
    .hull([[2.34, 1.72, 2.4, 1.0, 0.98], [2.78, 1.7, 1.76, 1.0, 0.98]], GLASS)
    .wheels([[-2.7, 0.95], [-2.7, -0.95], [-1.6, 0.95], [-1.6, -0.95], [1.9, 0.95], [1.9, -0.95]], 0.5, 0.34)
    .lamps(2.88, 0.95, 0.8, 0.2, 0.24, FRONT).lamps(-3.82, 0.85, 0.95, 0.16, 0.22, REAR).finish(), 6.6, 2.4, 2.8],
  [() => workshop()
    .hull([[-5.1, 0.6, 2.95, 1.16, 1.2], [-4.95, 0.5, 3.08, 1.22, 1.24], [4.6, 0.5, 3.08, 1.22, 1.24], [5.05, 0.52, 2.9, 1.2, 1.2], [5.2, 0.6, 1.7, 1.14, 1.16]], PAINT)
    .hull([[-3.6, 3.08, 3.26, 0.8, 0.8], [1.5, 3.08, 3.26, 0.8, 0.8]], METAL)
    .wheels([[-2.7, 1.04], [-2.7, -1.04], [3.1, 1.04], [3.1, -1.04]], 0.5, 0.34)
    .lamps(5.18, 0.95, 0.88, 0.2, 0.26, FRONT).lamps(-5.1, 1, 0.98, 0.24, 0.16, REAR).finish(), 10.3, 2.5, 3.1],
  [() => bike(false), 1.9, 0.5, 0.9],
  [() => workshop()
    .hull([[-2.1, 0.5, 1.08, 0.78, 0.82], [-2, 0.4, 1.14, 0.82, 0.85], [0.8, 0.38, 1.12, 0.84, 0.85], [1.85, 0.42, 1.05, 0.8, 0.78], [2.05, 0.5, 0.95, 0.74, 0.74]], PAINT)
    .hull([[-2.06, 1.1, 1.76, 0.8, 0.72], [-1.9, 1.1, 1.86, 0.81, 0.72], [0.35, 1.1, 1.86, 0.81, 0.72], [0.98, 1.08, 1.16, 0.8, 0.74]], GLASS)
    .wheels([[-1.3, 0.78], [-1.3, -0.78], [1.3, 0.78], [1.3, -0.78]], 0.37, 0.24)
    .lamps(2.03, 0.84, 0.56, 0.18, 0.2, FRONT).lamps(-2.1, 0.9, 0.72, 0.26, 0.12, REAR).finish(), 4.2, 1.75, 1.85],
];

const PLACE_GLSL = /* glsl */ `
in vec4 aAt;   // x, z, and which way it points (as x and z)
in vec2 aWhat; // a random share, deck height (or -1000 on the ground)
${GROUND_GLSL}
/** Drawn a touch nearer than it is, so wheels do not sink where the ground mesh is coarse. */
vec4 lifted(vec3 toPoint, vec2 xz) {
  vec3 at = cameraPosition + toPoint * (1.0 - min(0.012, 1.5 / length(toPoint)));
  return projectionMatrix * viewMatrix * vec4(at - vec3(0.0, earthDrop(xz), 0.0), 1.0);
}
`;

const VERT = /* glsl */ `
in float aPart;
${PLACE_GLSL}
out vec3 vPos, vLocal, vNormal;
flat out float vPart, vShare;
flat out vec2 vNose;
void main() {
  vec2 nose = aAt.zw, side = vec2(-nose.y, nose.x);
  vec2 rib = aAt.xy + nose * position.x, xz = rib + side * position.z;
  vec3 world = vec3(xz.x, (aWhat.y > -900.0 ? aWhat.y : groundAt(rib)) + position.y, xz.y);
  vPos = world - cameraPosition;
  vLocal = position;
  vNormal = vec3(nose.x * normal.x + side.x * normal.z, normal.y, nose.y * normal.x + side.y * normal.z);
  vPart = aPart;
  vShare = aWhat.x;
  vNose = nose;
  gl_Position = lifted(vPos, xz);
}
`;

const FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
${CLOUD_GLSL}
uniform sampler2D uHills;
uniform float uNearSize, uKind;
${LIGHT_GLSL}
in vec3 vPos, vLocal, vNormal;
flat in float vPart, vShare;
flat in vec2 vNose;
out vec4 outColor;
#define gl_FragColor outColor
void main() {
  vec3 view = -normalize(vPos);
  int kind = int(uKind + 0.5), part = int(vPart + 0.5);
  float r = vShare;
  // Between the flat face and the smoothed one: rounded panels that still have edges.
  vec3 flat_ = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (dot(flat_, view) < 0.0) flat_ = -flat_;
  vec3 n = normalize(flat_ + 0.9 * vNormal * sign(dot(vNormal, flat_)));
  bool top = flat_.y > 0.72;
  vec3 color = vec3(0.02), glass = vec3(0.012, 0.016, 0.02);
  float shine = 0.0;
  if (kind == ${CAR}) color = vec3[6](vec3(0.66), vec3(0.62, 0.63, 0.64), vec3(0.32, 0.33, 0.35), vec3(0.27, 0.02, 0.016), vec3(0.06, 0.055, 0.065), vec3(0.03, 0.08, 0.2))[int(r * 5.99)];
  else if (kind == ${JEEP}) color = r < 0.7 ? vec3(0.68) : vec3(0.3, 0.31, 0.32);
  else if (kind == ${AUTO}) color = vLocal.y > 0.66 && vLocal.y < 0.76 ? vec3(0.62, 0.34, 0.02) : vec3(0.02);
  else if (kind == ${TRUCK}) color = r < 0.5 ? vec3(0.55, 0.2, 0.02) : vec3(0.58, 0.5, 0.33);
  else if (kind == ${BUS}) color = vec3(0.42, 0.03, 0.022);
  else color = vec3[4](vec3(0.02), vec3(0.16, 0.01, 0.01), vec3(0.02, 0.05, 0.16), vec3(0.09, 0.015, 0.03))[int(r * 3.99)];
  if (part == ${PAINT}) {
    shine = kind < 1 || kind > 5 ? 0.9 : 0.4;
    if (kind == ${CAR} || kind == ${JEEP}) {
      // Door gaps, sills and the dark mouth in front.
      float gap = min(abs(vLocal.x + 0.12), min(abs(vLocal.x - 0.82), abs(vLocal.x + 1.0)));
      if (abs(flat_.y) < 0.6 && vLocal.y > 0.36) color *= 1.0 - 0.6 * (1.0 - smoothstep(0.006, 0.02, gap));
      if (vLocal.y < 0.34 || (vLocal.x > 1.88 && vLocal.y < 0.6 && abs(vLocal.z) < 0.5)) { color = vec3(0.02); shine = 0.1; }
    }
    if (kind == ${BUS}) {
      // The state transport bus: a cream band and a row of open windows.
      if (vLocal.y > 1.42 && vLocal.y < 1.66) color = vec3(0.62, 0.55, 0.4);
      if (!top && vLocal.y > 1.86 && vLocal.y < 2.62 && (abs(vLocal.z) > 1.1 ? vLocal.x < 4.4 : true)) { float bar = abs(vLocal.z) > 1.1 ? step(0.1, fract(vLocal.x / 1.12)) : 1.0; color = mix(color, glass, bar); shine = mix(shine, 1.0, bar); }
      if (top) color = vec3(0.5, 0.45, 0.38);
    }
  } else if (part == ${GLASS}) {
    if (top && kind != ${TRUCK}) shine = 0.8;
    else {
      float post = kind == ${CAR} || kind == ${JEEP} ? min(abs(vLocal.x + 0.12), abs(vLocal.x + 1.02)) : 1.0;
      bool frame = post < 0.045 && abs(flat_.x) < 0.5;
      color = frame ? color * 0.4 : glass;
      shine = frame ? 0.3 : 1.0;
    }
  } else if (part == ${DARK}) color = vec3(0.018);
  else if (part == ${CLOTH}) {
    if (kind == ${TRUCK}) color = (r < 0.35 ? vec3(0.28, 0.1, 0.03) : r < 0.7 ? vec3(0.04, 0.1, 0.2) : vec3(0.3, 0.26, 0.17)) * (0.7 + 0.4 * step(0.12, fract(vLocal.x * 1.4)));
    else color = vec3[5](vec3(0.55), vec3(0.09, 0.14, 0.3), vec3(0.36, 0.12, 0.1), vec3(0.45, 0.32, 0.34), vec3(0.12, 0.18, 0.1))[int(fract(r * 7.3) * 4.99)];
  } else if (part == ${HEAD}) { color = fract(r * 3.7) < 0.45 ? vec3(0.02) : vec3(0.03, 0.02, 0.016); shine = fract(r * 3.7) < 0.45 ? 0.7 : 0.05; }
  else if (part == ${METAL}) { color = kind == ${BUS} ? vec3(0.3, 0.28, 0.25) : vec3(0.3, 0.3, 0.31); shine = 0.3; }
  else if (part == ${FRONT}) { color = vec3(0.6, 0.62, 0.64); shine = 1.0; }
  else if (part == ${REAR}) { color = vec3(0.35, 0.01, 0.008); shine = 0.7; }
  else if (part == ${HOOD}) { color = kind == ${AUTO} ? vec3(0.62, 0.31, 0.015) : r < 0.5 ? vec3(0.5, 0.36, 0.05) : vec3(0.1, 0.22, 0.1); shine = 0.15; }
  if (part != ${GLASS} && part != ${HEAD}) color = mix(color, vec3(0.27, 0.135, 0.075), 0.32 * (1.0 - smoothstep(0.15, 0.9, vLocal.y))); // road dust
  color = lightOn(color, n, view, vPos.xz + cameraPosition.xz, shine) * mix(0.55, 1.0, smoothstep(0.1, 0.75, vLocal.y));
  float dusk = clamp(max(1.0 - uSunDir.y * 4.0, uCloud * uCloud * 0.8), 0.0, 1.0);
  if (part == ${FRONT}) color += vec3(5.0, 4.4, 3.2) * dusk * step(0.0, dot(flat_.xz, vNose));
  if (part == ${REAR}) color += vec3(1.6, 0.05, 0.03) * dusk;
  outColor = vec4(throughAir(color, vPos), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SHADE_VERT = /* glsl */ `
${PLACE_GLSL}
uniform vec3 uSize, uSunDir;
out vec2 vAt, vAway;
out vec3 vPos;
void main() {
  vec2 nose = aAt.zw, side = vec2(-nose.y, nose.x);
  vec2 away = -uSunDir.xz / max(uSunDir.y, 0.25) * uSize.z;
  vAway = vec2(dot(away, nose), dot(away, side));
  vec2 half_ = uSize.xy * 0.5 + 0.35;
  vAt = mix(min(vec2(0.0), vAway) - half_, max(vec2(0.0), vAway) + half_, position.xy);
  vec2 xz = aAt.xy + nose * vAt.x + side * vAt.y;
  vPos = vec3(xz.x, (aWhat.y > -900.0 ? aWhat.y : groundAt(xz)) + 0.03, xz.y) - cameraPosition;
  gl_Position = lifted(vPos, xz);
}
`;

const SHADE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uSize;
uniform float uCloud;
in vec2 vAt, vAway;
in vec3 vPos;
out vec4 outColor;
void main() {
  float dark = 0.0;
  for (int i = 0; i < 5; i++) {
    float t = float(i) / 4.0;
    vec2 q = abs(vAt - vAway * t) - uSize.xy * 0.5 * mix(1.0, 0.8, t);
    dark = max(dark, 1.0 - smoothstep(-0.12, 0.05 + 0.2 * t, max(q.x, q.y)));
  }
  vec2 under = abs(vAt) - uSize.xy * 0.5;
  float a = max(dark * 0.72 * (1.0 - uCloud * 0.8), 0.6 * (1.0 - smoothstep(-0.35, 0.3, max(under.x, under.y))));
  outColor = vec4(0.012, 0.014, 0.02, a * exp(-length(vPos) / 2500.0));
}
`;

/** Darkens what is behind and leaves the picture's alpha alone, which film.ts reads. */
export const SHADE_BLEND = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const;

export function createVehicles(shared: Record<string, IUniform>, most: number, defines: Record<string, string>) {
  const group = new Group();
  const patch = new BufferGeometry();
  patch.setAttribute("position", new BufferAttribute(Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  patch.setIndex([0, 1, 2, 0, 2, 3]);
  const kinds = SHAPES.map(([build, long, wide, tall], kind) => {
    const stock = build();
    stock.computeVertexNormals();
    const at = new InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(DynamicDrawUsage);
    const what = new InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(DynamicDrawUsage);
    const meshes = [stock, patch].map((shape, i) => {
      const geometry = new InstancedBufferGeometry();
      geometry.setIndex(shape.getIndex());
      for (const name of Object.keys(shape.attributes)) geometry.setAttribute(name, shape.getAttribute(name));
      geometry.setAttribute("aAt", at);
      geometry.setAttribute("aWhat", what);
      const look = i ? { vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, ...SHADE_BLEND } : { vertexShader: VERT, fragmentShader: FRAG };
      const mesh = new Mesh(geometry, new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, defines, uniforms: { ...shared, uKind: { value: kind }, uSize: { value: [long, wide, tall] } }, ...look }));
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    });
    return { at, what, meshes, count: 0 };
  });
  return {
    group,
    begin() {
      for (const k of kinds) k.count = 0;
    },
    put(x: number, z: number, nx: number, nz: number, kind: number, share: number, deck: number) {
      const k = kinds[kind];
      if (k.count >= most) return;
      k.at.setXYZW(k.count, x, z, nx, nz);
      k.what.setXY(k.count++, share, deck);
    },
    end() {
      for (const { at, what, meshes, count } of kinds) {
        for (const mesh of meshes) {
          mesh.visible = count > 0;
          mesh.geometry.instanceCount = count;
        }
        for (const slot of [at, what]) {
          slot.clearUpdateRanges();
          slot.addUpdateRange(0, count * slot.itemSize);
          slot.needsUpdate = true;
        }
      }
    },
    dispose() {
      for (const mesh of kinds.flatMap((k) => k.meshes)) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
