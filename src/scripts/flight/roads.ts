/**
 * What stands and moves on the real roads: bridges over the creeks and traffic keeping left — cars, autos, scooters,
 * trucks and red ST buses. Where the bridges are is real; their height and the traffic are made up. roadside.ts adds
 * what stands beside the road, vehicles.ts the shapes.
 */

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GLSL3,
  Group,
  Mesh,
  ShaderMaterial,
  type IUniform,
  type Vector3,
} from "three";
import { AIR_GLSL, CLOUD_GLSL, LIGHT_GLSL } from "./land-shader.ts";
import { EDGE_BLEND } from "./map-data.ts";
import { createRoadside } from "./roadside.ts";
import { ROAD_HALF, type Town } from "./town-data.ts";
import { AUTO, BUS, CAR, JEEP, RIDER, TRUCK, createVehicles } from "./vehicles.ts";

/** Metres between vehicles on a trunk, primary, secondary or tertiary, and small road. */
const GAP = [75, 90, 150, 420];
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

export interface RoadQuality {
  /** How far vehicles are drawn, and what stands beside the road, in metres. */
  traffic: number;
  beside: number;
  /** Most vehicles of one kind at once. */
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
          outColor = vec4(throughAir(lightOn(color, n, view, at, 0.0), vPos), 1.0);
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
      const kind = small ? (pick < 0.25 ? CAR : pick < 0.5 ? AUTO : RIDER) : pick < 0.28 ? CAR : pick < 0.38 ? JEEP : pick < 0.55 ? AUTO : pick < 0.82 ? RIDER : pick < 0.93 ? TRUCK : BUS;
      list.push(s, (small ? 6 : 11) * (0.75 + 0.5 * random()) * (kind === AUTO ? 0.7 : 1), kind, random());
    }
    return list;
  });

  const vehicles = createVehicles(shared, quality.most, defines);
  const roadside = createRoadside(ways, town, ground, shared, quality.beside, defines);
  const group = new Group();
  group.add(bridges, vehicles.group, roadside.group);
  const spot = new Float32Array(4);
  return {
    group,
    casters: roadside.casters,
    /** True when the walls and poles around the camera have just been laid out anew. */
    update(elapsed: number, eye: Vector3): boolean {
      const moved = roadside.update(eye);
      vehicles.group.visible = eye.y < 1600;
      if (!vehicles.group.visible) return moved;
      vehicles.begin();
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
          if (near(quality.traffic, x, z)) vehicles.put(x, z, nx, nz, list[i + 2], list[i + 3], way.deck ? deckAt(way, on) : -1000);
        }
      });
      const still = roadside.parked();
      for (let i = 0; i < still.length; i += 6) vehicles.put(still[i], still[i + 1], still[i + 2], still[i + 3], still[i + 4], still[i + 5], -1000);
      vehicles.end();
      return moved;
    },
    dispose() {
      bridges.geometry.dispose();
      bridges.material.dispose();
      vehicles.dispose();
      roadside.dispose();
    },
  };
}
