/**
 * What stands and moves on the real roads: bridges over the creeks, electric poles, and traffic keeping left — cars,
 * autos, scooters, trucks and red ST buses. Where the bridges are is real; their height, the poles and the traffic
 * are made up.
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
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL } from "./land-shader.ts";
import { EDGE_BLEND } from "./map-data.ts";
import { ROAD_HALF, type Town } from "./town-data.ts";

/** Metres between vehicles on a trunk, primary, secondary or tertiary, and small road. */
const GAP = [75, 90, 150, 420];
const POLE_GAP = 42;
const POLE = 5;
/** Bridges shorter than this are culverts, which the ground already covers. */
const SHORT = 24;

export interface Way {
  kind: number;
  points: Float32Array;
  /** Metres from the start to each point. */
  along: Float32Array;
  length: number;
  /** x, z and radius of a circle round the whole road. */
  round: [number, number, number];
  /** Height of the deck at its two ends and how far its middle rises above them, for a bridge. */
  deck?: [number, number, number];
}

export function measureWays(town: Pick<Town, "roads">, ground: (x: number, z: number) => number): Way[] {
  return town.roads.map(({ kind, bridge, points }) => {
    const n = points.length / 2;
    const along = new Float32Array(n);
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = points[i * 2];
      const z = points[i * 2 + 1];
      if (i) along[i] = along[i - 1] + Math.hypot(x - points[i * 2 - 2], z - points[i * 2 - 1]);
      [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)];
    }
    const way: Way = { kind, points, along, length: along[n - 1], round: [(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2] };
    if (bridge && way.length > SHORT) {
      const a = ground(points[0], points[1]) + 0.25;
      const b = ground(points[n * 2 - 2], points[n * 2 - 1]) + 0.25;
      way.deck = [a, b, Math.min(way.length * 0.05, Math.max(0, 6.5 - (a + b) / 2))];
    }
    return way;
  });
}

/** Writes x, z and the direction (as x and z) of the point `s` metres along a road. */
export function placeOn(way: Way, s: number, out: Float32Array): void {
  let low = 0;
  let high = way.along.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (way.along[mid] <= s) low = mid;
    else high = mid;
  }
  const [x, z, x2, z2] = [way.points[low * 2], way.points[low * 2 + 1], way.points[high * 2], way.points[high * 2 + 1]];
  const span = way.along[high] - way.along[low] || 1;
  const t = (s - way.along[low]) / span;
  out[0] = x + (x2 - x) * t;
  out[1] = z + (z2 - z) * t;
  out[2] = (x2 - x) / span;
  out[3] = (z2 - z) / span;
}

/** Deck height `s` metres along a bridge: level with the road at both ends, highest in the middle. */
export function deckAt(way: Way, s: number): number {
  const [a, b, rise] = way.deck!;
  const t = Math.min(1, Math.max(0, s / way.length));
  const hump = Math.min(1, Math.min(t, 1 - t) * 4);
  return a + (b - a) * t + rise * hump * hump * (3 - 2 * hump);
}

/** Decks, side walls and piers of every bridge, as plain boxes. */
function bridgeGeometry(ways: Way[]): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  const from = new Float32Array(4);
  const to = new Float32Array(4);
  for (const way of ways) {
    if (!way.deck) continue;
    const half = ROAD_HALF[way.kind] + 0.8;
    const steps = Math.ceil(way.length / 12);
    for (let k = 0; k < steps; k++) {
      const [s0, s1] = [(k / steps) * way.length, ((k + 1) / steps) * way.length];
      placeOn(way, s0, from);
      placeOn(way, s1, to);
      const [y0, y1] = [deckAt(way, s0), deckAt(way, s1)];
      /** A bar along this stretch, between two distances from the middle, from `low` to `top` metres above the deck. */
      const bar = (left: number, right: number, low: number, top: number) => {
        const base = position.length / 3;
        for (const [p, y] of [[from, y0], [to, y1]] as const) {
          for (const [side, up] of [[left, low], [right, low], [right, top], [left, top]]) position.push(p[0] - p[3] * side, y + up, p[1] + p[2] * side);
        }
        for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) index.push(base + a, base + b, base + b + 4, base + a, base + b + 4, base + a + 4);
      };
      bar(-half, half, -1.3, 0);
      bar(-half - 0.15, -half + 0.15, -0.4, 0.95);
      bar(half - 0.15, half + 0.15, -0.4, 0.95);
      if (k && k % 2 === 0) {
        const base = position.length / 3;
        for (const y of [-6, y0 - 1.2]) for (const [u, v] of [[-0.7, -0.8], [0.7, -0.8], [0.7, 0.8], [-0.7, 0.8]]) {
          const side = v * half;
          position.push(from[0] + from[2] * u - from[3] * side, y, from[1] + from[3] * u + from[2] * side);
        }
        for (let a = 0; a < 4; a++) index.push(base + a, base + ((a + 1) % 4), base + 4 + ((a + 1) % 4), base + a, base + 4 + ((a + 1) % 4), base + 4 + a);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
  return geometry;
}

const LIGHT_GLSL = /* glsl */ `
vec3 lightOn(vec3 color, vec3 n, vec3 view, vec2 p, float shine) {
  float shade = cloudShade(p) * textureLod(uHills, p / uNearSize + 0.5, 0.0).r;
  vec3 ambient = skyAt(vec3(n.x * 0.7, max(n.y, 0.0) * 0.8 + 0.25, n.z * 0.7), 5.0) * (0.65 + 0.35 * n.y);
  vec3 up = reflect(-view, n);
  up.y = abs(up.y) + 0.03;
  float fresnel = 0.05 + 0.95 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
  float glint = pow(max(dot(normalize(up), uSunDir), 0.0), 220.0);
  return color * (uSunColor * max(dot(n, uSunDir), 0.0) * shade * 0.6 + ambient) + (skyAt(normalize(up), 2.0) * fresnel + uSunColor * glint * shade * 3.0) * shine;
}
`;

/** Unit boxes, five of them: body, cabin, wheels, the shadow of the body and the shadow of the cabin. */
function stockVehicle(): BufferGeometry {
  const position: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  for (let p = 0; p < 5; p++) {
    const base = part.length;
    for (let i = 0; i < 8; i++) {
      position.push(i & 1 ? 0.5 : -0.5, i & 2 ? 1 : 0, i & 4 ? 0.5 : -0.5);
      part.push(p);
    }
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6]]) index.push(base + a, base + b, base + c, base + a, base + c, base + d);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute("aPart", new BufferAttribute(Float32Array.from(part), 1));
  geometry.setIndex(index);
  return geometry;
}

const VEHICLE_VERT = /* glsl */ `
in float aPart;
in vec4 aAt;    // x, z, and which way it points (as x and z)
in vec3 aWhat;  // kind, a random share, deck height (or -1000 on the ground)
${GROUND_GLSL}
uniform vec3 uSunDir;
out vec3 vPos, vLocal;
flat out vec3 vWhat;
flat out vec2 vNose;
void main() {
  int kind = int(aWhat.x + 0.5);
  // Length, height and width of the body and the cabin, and how far back the cabin sits: car, auto, scooter, truck, bus, pole.
  vec3 body = vec3[6](vec3(3.9, 0.72, 1.65), vec3(2.6, 0.7, 1.3), vec3(1.8, 0.5, 0.34), vec3(5.2, 2.3, 2.3), vec3(10.4, 2.75, 2.5), vec3(0.26, 8.6, 0.26))[kind];
  vec3 cabin = vec3[6](vec3(2.2, 0.62, 1.45), vec3(1.75, 1.0, 1.25), vec3(0.5, 0.95, 0.46), vec3(1.7, 2.1, 2.2), vec3(9.6, 0.12, 1.9), vec3(0.12, 0.14, 1.7))[kind];
  float back = float[6](0.15, 0.2, 0.15, -3.5, 0.3, 0.0)[kind];
  float clear = kind == 5 ? 0.0 : kind > 2 ? 0.75 : 0.32;
  bool shadow = aPart > 2.5;
  float part = shadow ? aPart - 3.0 : aPart;
  vec3 p = position * (part < 0.5 ? body : cabin);
  if (part > 0.5 && part < 1.5) {
    if (kind < 2) p.xz *= mix(1.0, 0.8, position.y); // windscreens lean
    p.x -= back;
    p.y += kind == 3 ? 0.0 : body.y - (kind == 5 ? 0.9 : 0.0);
  }
  p.y += clear;
  if (part > 1.5) {
    p = position * vec3(body.x * 0.84, clear + 0.1, body.z * 0.94);
    if (kind == 3) p.x += 0.9;
  }
  vec2 nose = aAt.zw;
  vec2 xz = aAt.xy + nose * p.x + vec2(-nose.y, nose.x) * p.z;
  if (shadow) xz -= uSunDir.xz / max(uSunDir.y, 0.2) * p.y;
  float floor_ = aWhat.z > -900.0 ? aWhat.z : kind == 5 && !shadow ? groundAt(aAt.xy) - 0.3 : groundAt(xz);
  vec3 world = vec3(xz.x, floor_ + (shadow ? 0.03 + p.y * 0.002 : p.y), xz.y);
  vPos = world - cameraPosition;
  vLocal = p;
  vWhat = vec3(aWhat.xy, aPart);
  vNose = nose;
  // Drawn a touch nearer than it is, so wheels do not sink where the ground mesh is coarse.
  vec3 lifted = cameraPosition + vPos * (1.0 - min(0.012, 1.5 / length(vPos)));
  gl_Position = projectionMatrix * viewMatrix * vec4(lifted - vec3(0.0, earthDrop(xz), 0.0), 1.0);
}
`;

const VEHICLE_FRAG = /* glsl */ `
precision highp float;
${AIR_GLSL}
${CLOUD_GLSL}
uniform sampler2D uHills;
uniform float uNearSize;
${LIGHT_GLSL}
in vec3 vPos, vLocal;
flat in vec3 vWhat;
flat in vec2 vNose;
out vec4 outColor;
#define gl_FragColor outColor
void main() {
  vec3 view = -normalize(vPos);
  vec2 p = vPos.xz + cameraPosition.xz;
  int kind = int(vWhat.x + 0.5);
  float r = vWhat.y, part = vWhat.z;
  vec3 color;
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (dot(n, view) < 0.0) n = -n;
  float shine = 0.0;
  if (part > 2.5) {
    // The shadow: the road with the sun taken away.
    color = vec3(0.12, 0.11, 0.1) * skyAt(vec3(0.0, 1.0, 0.0), 6.0) * 0.8;
  } else {
    bool top = n.y > 0.7;
    if (part > 1.5) color = vec3(0.018);
    else if (kind == 0) {
      vec3 paint[6] = vec3[6](vec3(0.72), vec3(0.72), vec3(0.42, 0.43, 0.45), vec3(0.3, 0.02, 0.015), vec3(0.05, 0.055, 0.06), vec3(0.04, 0.1, 0.24));
      color = paint[int(r * 5.99)];
      shine = 0.8;
      if (part > 0.5 && !top) { color = vec3(0.02, 0.025, 0.03); shine = 1.0; }
    } else if (kind == 1) {
      color = part > 0.5 ? (top || vLocal.y > 1.5 ? vec3(0.62, 0.4, 0.02) : vec3(0.02)) : vec3(0.022, 0.03, 0.02);
      shine = 0.25;
    } else if (kind == 2) {
      color = part > 0.5 ? (vLocal.y > 1.45 ? vec3(0.03) : vec3(0.15 + 0.5 * r, 0.2, 0.55 - 0.45 * r)) : vec3(0.06, 0.02, 0.02);
    } else if (kind == 3) {
      vec3 load = r < 0.4 ? vec3(0.3, 0.13, 0.03) : r < 0.7 ? vec3(0.05, 0.12, 0.2) : vec3(0.24, 0.22, 0.17);
      color = part > 0.5 ? mix(vec3(0.6, 0.27, 0.02), vec3(0.6), step(0.5, fract(r * 7.0))) : load * (0.75 + 0.35 * step(0.5, fract(vLocal.x * 1.6)));
      if (part > 0.5 && !top && vLocal.y > 1.75 && vLocal.y < 2.5) { color = vec3(0.02, 0.025, 0.03); shine = 0.9; }
    } else if (kind == 4) {
      // The red state transport bus, with its cream band and a row of open windows.
      color = vec3(0.4, 0.028, 0.02);
      shine = 0.35;
      if (vLocal.y > 1.5 && vLocal.y < 1.72) color = vec3(0.65, 0.58, 0.42);
      if (!top && vLocal.y > 1.95 && vLocal.y < 2.85) color = mix(color, vec3(0.02), step(0.14, fract(vLocal.x / 1.15)));
      if (top) color = vec3(0.5, 0.45, 0.38);
    } else color = vec3(0.33, 0.32, 0.3);
    if (kind < 5) color = mix(color, vec3(0.27, 0.135, 0.075), 0.3 * (1.0 - smoothstep(0.2, 1.1, vLocal.y))); // road dust
    color = lightOn(color, n, view, p, shine);
    // Lamps at sunset and in heavy cloud.
    float dusk = clamp(max(1.0 - uSunDir.y * 4.0, uCloud * uCloud * 0.8), 0.0, 1.0);
    float ahead = dot(n.xz, vNose);
    if (kind < 5 && part < 0.5 && abs(ahead) > 0.8 && abs(vLocal.z) > (kind == 2 ? -1.0 : 0.42) && vLocal.y < 1.2 && vLocal.y > 0.6) color += (ahead > 0.0 ? vec3(5.0, 4.4, 3.2) : vec3(1.6, 0.05, 0.03)) * dusk;
  }
  outColor = vec4(throughAir(color, vPos), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export interface RoadQuality {
  /** How far vehicles and poles are drawn, in metres. */
  traffic: number;
  poles: number;
  most: number;
}

export function createRoads(town: Town, ground: (x: number, z: number) => number, shared: Record<string, IUniform>, quality: RoadQuality) {
  const ways = measureWays(town, ground);
  const defines = { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1) };

  const bridges = new Mesh(
    bridgeGeometry(ways),
    new ShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      uniforms: shared,
      vertexShader: "out vec3 vPos; void main() { vPos = position - cameraPosition; vec2 d = vPos.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position - vec3(0.0, dot(d, d) / 12742000.0, 0.0), 1.0); }",
      fragmentShader: /* glsl */ `
        precision highp float;
        ${AIR_GLSL}
        ${CLOUD_GLSL}
        uniform sampler2D uHills;
        uniform float uNearSize;
        ${LIGHT_GLSL}
        in vec3 vPos;
        out vec4 outColor;
        #define gl_FragColor outColor
        void main() {
          vec3 view = -normalize(vPos), at = vPos + cameraPosition;
          vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
          if (dot(n, view) < 0.0) n = -n;
          float stain = noise(vec2(at.x + at.z, at.y * 0.35) * 0.9);
          vec3 color = n.y > 0.8 ? vec3(0.13, 0.122, 0.112) * (0.8 + 0.4 * noise(at.xz * 0.5)) : vec3(0.33, 0.31, 0.27) * (0.6 + 0.6 * stain);
          color *= mix(0.5, 1.0, smoothstep(-0.5, 1.6, at.y)); // the tide's dark mark on the piers
          outColor = vec4(throughAir(lightOn(color, n, view, at.xz, 0.0), vPos), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  bridges.frustumCulled = false;

  // Every vehicle drives one road up and down for ever, keeping left. Numbers: road, start, speed, kind, random share.
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cars: number[][] = ways.map((way) => {
    const list: number[] = [];
    for (let s = random() * GAP[way.kind]; s < way.length * 2; s += GAP[way.kind] * (0.4 + 1.2 * random())) {
      const pick = random();
      const small = way.kind === 3;
      const kind = small ? (pick < 0.3 ? 0 : pick < 0.6 ? 1 : 2) : pick < 0.4 ? 0 : pick < 0.58 ? 1 : pick < 0.8 ? 2 : pick < 0.93 ? 3 : 4;
      list.push(s, (small ? 6 : 11) * (0.75 + 0.5 * random()) * (kind === 1 ? 0.7 : 1), kind, random());
    }
    return list;
  });

  const stock = stockVehicle();
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(stock.getIndex());
  geometry.setAttribute("position", stock.getAttribute("position"));
  geometry.setAttribute("aPart", stock.getAttribute("aPart"));
  const at = new InstancedBufferAttribute(new Float32Array(quality.most * 4), 4).setUsage(DynamicDrawUsage);
  const what = new InstancedBufferAttribute(new Float32Array(quality.most * 3), 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("aAt", at);
  geometry.setAttribute("aWhat", what);
  const traffic = new Mesh(geometry, new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, uniforms: shared, defines, vertexShader: VEHICLE_VERT, fragmentShader: VEHICLE_FRAG }));
  traffic.frustumCulled = false;

  const group = new Group();
  group.add(bridges, traffic);
  const spot = new Float32Array(4);
  let count = 0;
  const put = (x: number, z: number, nx: number, nz: number, kind: number, share: number, deck: number) => {
    if (count >= quality.most) return;
    at.setXYZW(count, x, z, nx, nz);
    what.setXYZ(count++, kind, share, deck);
  };
  return {
    group,
    update(elapsed: number, eye: Vector3) {
      count = 0;
      traffic.visible = eye.y < 1600;
      if (!traffic.visible) return;
      const near = (reach: number, x: number, z: number, extra = 0) => (x - eye.x) ** 2 + (z - eye.z) ** 2 < (reach + extra) ** 2;
      ways.forEach((way, w) => {
        const [mx, mz, radius] = way.round;
        if (!near(quality.traffic, mx, mz, radius)) return;
        const half = ROAD_HALF[way.kind];
        const list = cars[w];
        for (let i = 0; i < list.length; i += 4) {
          const s = (list[i] + elapsed * list[i + 1]) % (way.length * 2);
          const away = s < way.length;
          const on = away ? s : way.length * 2 - s;
          placeOn(way, on, spot);
          const turn = away ? 1 : -1;
          const nx = spot[2] * turn;
          const nz = spot[3] * turn;
          // Left of the way it is heading.
          const x = spot[0] + nz * half * 0.48;
          const z = spot[1] - nx * half * 0.48;
          if (near(quality.traffic, x, z)) put(x, z, nx, nz, list[i + 2], list[i + 3], way.deck ? deckAt(way, on) : -1000);
        }
        if (way.deck || !near(quality.poles, mx, mz, radius)) return;
        for (let s = POLE_GAP / 2; s < way.length; s += POLE_GAP) {
          placeOn(way, s, spot);
          const x = spot[0] - spot[3] * (half + 1.7);
          const z = spot[1] + spot[2] * (half + 1.7);
          if (near(quality.poles, x, z)) put(x, z, spot[2], spot[3], POLE, 0.5, -1000);
        }
      });
      geometry.instanceCount = count;
      for (const slot of [at, what]) {
        slot.clearUpdateRanges();
        slot.addUpdateRange(0, count * slot.itemSize);
        slot.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of [bridges, traffic]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      stock.dispose();
    },
  };
}
