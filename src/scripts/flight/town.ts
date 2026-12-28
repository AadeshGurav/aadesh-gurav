/**
 * The real towns: every building stands where it does in Ratnagiri, with its real size, direction and measured height,
 * and the real roads run between them. Also draws the two pictures the ground reads: which land is built on or paved
 * (whole map), and a sharp one around the camera with the buildings' shadows.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MaxEquation,
  Mesh,
  OneFactor,
  OrthographicCamera,
  HalfFloatType,
  NoBlending,
  RGBAFormat,
  RGFormat,
  Scene,
  ShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type IUniform,
  type WebGLRenderer,
} from "three";
import { AIR_GLSL, CLOUD_GLSL } from "./land-shader.ts";
import { DEPTH_FRAG } from "./shade.ts";
import { CELLS, ROAD_HALF, type Town } from "./town-data.ts";
import { BUILDING_GLSL, TOWN_VERT, townFrag } from "./town-shader.ts";

/** Squares of the map file per drawn block, each way. */
const BLOCK = 8;

/** A time that never comes, for windows that are still whole. */
const NEVER = 1e9;

export interface TownQuality {
  /** How far buildings are drawn, and how far they keep their roof tanks and stair rooms, in metres. */
  reach: number;
  detail: number;
  /** Pixels and metres across the sharp picture that follows the camera. */
  planPx: number;
  planSize: number;
  mapPx: number;
  lite: boolean;
}

/** One stock building; the shader stretches it. Walls and roof come first, so far blocks can stop there. */
function stockBuilding(): { geometry: BufferGeometry; plain: number } {
  const position: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const add = (p: number, points: number[][], faces: number[][]) => {
    const base = part.length;
    for (const q of points) {
      position.push(...q);
      part.push(p);
    }
    for (const [a, ...rest] of faces) for (let i = 0; i + 1 < rest.length; i++) index.push(base + a, base + rest[i], base + rest[i + 1]);
  };
  const ring = (y: number, r = 0.5) => [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, r]];
  const sides = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  add(0, [...ring(0), ...ring(1)], sides);
  add(1, [...ring(1), [-0.5, 2, 0], [0.5, 2, 0]], [[0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4]]);
  const plain = index.length;
  add(3, [...ring(0), ...ring(1)], [...sides, [4, 5, 6, 7]]);
  const round = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 0.62, Math.sin((i * Math.PI) / 4) * 0.62]);
  add(4, [...round.map(([x, z]) => [x, 0, z]), ...round.map(([x, z]) => [x, 1.35, z])], [...round.map((_, i) => [i, (i + 1) % 8, 8 + ((i + 1) % 8), 8 + i]), [8, 9, 10, 11, 12, 13, 14, 15]]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute("aPart", new BufferAttribute(Float32Array.from(part), 1));
  geometry.setIndex(index);
  return { geometry, plain };
}

/**
 * Flat ribbons along every road, mitred at the bends. aRoad is metres outside the paved edge, metres right of the
 * middle, and metres along it.
 */
function roadRibbons(town: Town): BufferGeometry {
  const VERGE = 6;
  const position: number[] = [];
  const road: number[] = [];
  const index: number[] = [];
  for (const { kind, points } of town.roads) {
    const half = ROAD_HALF[kind];
    const n = points.length / 2;
    let along = 0;
    for (let i = 0; i < n; i++) {
      const at = (k: number) => new Vector2(points[Math.min(n - 1, Math.max(0, k)) * 2], points[Math.min(n - 1, Math.max(0, k)) * 2 + 1]);
      const before = at(i).sub(at(i - 1)).normalize();
      const after = at(i + 1).sub(at(i)).normalize();
      if (!i) before.copy(after);
      if (i === n - 1) after.copy(before);
      const across = before.clone().add(after).normalize();
      const wide = (half + VERGE) / Math.max(0.5, across.dot(after));
      const base = road.length / 3;
      if (i) along += Math.hypot(points[i * 2] - points[i * 2 - 2], points[i * 2 + 1] - points[i * 2 - 1]);
      for (const side of [-1, 0, 1]) {
        position.push(points[i * 2] - across.y * wide * side, 0, points[i * 2 + 1] + across.x * wide * side);
        road.push(side ? VERGE : -half, side * (half + VERGE), along);
      }
      if (i < n - 1) for (const k of [0, 1]) index.push(base + k, base + k + 1, base + k + 3, base + k + 1, base + k + 4, base + k + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute("aRoad", new BufferAttribute(Float32Array.from(road), 3));
  geometry.setIndex(new BufferAttribute(Uint32Array.from(index), 1));
  return geometry;
}

function planTarget(px: number, fine: boolean): WebGLRenderTarget {
  const kind = fine ? { format: RGBAFormat, type: HalfFloatType, depthBuffer: true } : { format: RGFormat, depthBuffer: false };
  return new WebGLRenderTarget(px, px, { ...kind, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
}

export function createTown(renderer: WebGLRenderer, town: Town, ground: (x: number, z: number) => number, shared: Record<string, IUniform>, quality: TownQuality) {
  const { geometry: stock, plain } = stockBuilding();
  const full = stock.getIndex()!.count;
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: shared,
    vertexShader: TOWN_VERT,
    fragmentShader: townFrag(AIR_GLSL, CLOUD_GLSL),
    defines: quality.lite ? { LITE: 1 } : {},
  });

  const group = new Group();
  const blocks: Mesh<InstancedBufferGeometry, ShaderMaterial>[] = [];
  const across = CELLS / BLOCK;
  const span = (town.size / CELLS) * BLOCK;
  const home = new Uint16Array(town.count);
  const place = new Uint16Array(town.count);
  for (let b = 0; b < across * across; b++) {
    const list: number[] = [];
    for (let row = 0; row < BLOCK; row++) {
      const first = (Math.floor(b / across) * BLOCK + row) * CELLS + (b % across) * BLOCK;
      for (let i = town.start[first]; i < town.start[first + BLOCK]; i++) list.push(i);
    }
    if (!list.length) continue;
    const box = new Float32Array(list.length * 4);
    const more = new Float32Array(list.length * 4);
    let low = Infinity;
    let high = -Infinity;
    list.forEach((i, slot) => {
      const [x, z, long, deep, turn] = town.boxes.subarray(i * 5, i * 5 + 5);
      const base = ground(x, z);
      const share = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      home[i] = blocks.length;
      place[i] = slot;
      box.set([x, z, long, deep], slot * 4);
      more.set([turn, base, town.height[i], town.kind[i] + share * 0.999], slot * 4);
      low = Math.min(low, base);
      high = Math.max(high, base + town.height[i] + 4);
    });
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(stock.getIndex());
    geometry.setAttribute("position", stock.getAttribute("position"));
    geometry.setAttribute("aPart", stock.getAttribute("aPart"));
    geometry.setAttribute("aBox", new InstancedBufferAttribute(box, 4));
    geometry.setAttribute("aMore", new InstancedBufferAttribute(more, 4));
    geometry.setAttribute("aBroken", new InstancedBufferAttribute(new Float32Array(list.length).fill(NEVER), 1));
    geometry.instanceCount = list.length;
    const middle = new Vector3(((b % across) + 0.5) * span - town.size / 2, (low + high) / 2, (Math.floor(b / across) + 0.5) * span - town.size / 2);
    geometry.boundingSphere = new Sphere(middle, Math.hypot(span * 0.75, (high - low) / 2));
    const mesh = new Mesh(geometry, material);
    mesh.matrixAutoUpdate = false;
    blocks.push(mesh);
    group.add(mesh);
  }

  // Seen from straight above: red is roofs or their shadows, green is how far inside a road's edge a point is. The
  // sharp picture also has metres right of the road's middle (blue) and its dashes (alpha).
  const flat = { uFrame: { value: new Vector4() }, uAway: { value: new Vector2() }, uNearer: { value: renderer.capabilities.reversedDepthBuffer ? -1 : 1 } };
  const brush = { glslVersion: GLSL3, side: DoubleSide, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor, uniforms: flat } as const;
  const roofBrush = new ShaderMaterial({
    ...brush,
    vertexShader: /* glsl */ `
      #include <common>
      uniform vec4 uFrame;
      uniform vec2 uAway;
      ${BUILDING_GLSL}
      void main() {
        Building b = buildingVertex();
        gl_Position = vec4((b.world.xz + uAway * max(b.local.y, 0.0) - uFrame.xy) / uFrame.z, 0.0, 1.0);
      }`,
    fragmentShader: "out vec4 c; void main() { c = vec4(1.0, 0.0, 0.0, 0.0); }",
  });
  const roadBrush = new ShaderMaterial({
    ...brush,
    // Where roads cross, the one whose middle is nearest wins, by depth.
    vertexShader: /* glsl */ `
      uniform vec4 uFrame;
      uniform float uNearer;
      in vec3 aRoad;
      out vec3 vRoad;
      void main() {
        vRoad = aRoad;
        gl_Position = vec4((position.xz - uFrame.xy) / uFrame.z, 0.5 + uNearer * aRoad.x * 0.03, 1.0);
      }`,
    // White dashes are 3 m long with 6 m between them.
    fragmentShader: "in vec3 vRoad; out vec4 c; void main() { c = vec4(0.0, clamp(0.5 - vRoad.x / 12.0, 0.0, 1.0), vRoad.y + 16.0, clamp(1.25 - abs(fract(vRoad.z / 9.0) - 0.5) * 4.5, 0.0, 1.0)); }",
  });
  const desk = new Scene();
  const easel = new OrthographicCamera();
  const roads = new Mesh(roadRibbons(town), roadBrush);
  roads.frustumCulled = false;
  roads.renderOrder = -1;
  desk.add(roads);
  const stamps = blocks.map((block) => {
    const stamp = new Mesh(block.geometry, roofBrush);
    stamp.frustumCulled = false;
    desk.add(stamp);
    return stamp;
  });

  const paint = (target: WebGLRenderTarget, x: number, z: number, half: number) => {
    flat.uFrame.value.set(x, z, half, 0);
    stamps.forEach((stamp, i) => {
      const { center, radius } = blocks[i].geometry.boundingSphere!;
      stamp.visible = Math.max(Math.abs(center.x - x), Math.abs(center.z - z)) < half + radius;
    });
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(desk, easel);
    renderer.setRenderTarget(before);
  };

  // The same buildings as seen by the sun, for shade.ts.
  const outline = new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      #include <common>
      ${BUILDING_GLSL}
      void main() {
        Building b = buildingVertex();
        gl_Position = b.kind > 2.5 ? vec4(0.0) : projectionMatrix * viewMatrix * vec4(b.world, 1.0);
      }`,
    fragmentShader: DEPTH_FRAG,
  });
  const casters = [0, 1].map(() => blocks.map((block) => new Mesh(block.geometry, outline)));

  const whole = planTarget(quality.mapPx, false);
  const sharp = planTarget(quality.planPx, true);
  paint(whole, 0, 0, town.size / 2);
  Object.assign(roadBrush, { depthTest: true, depthWrite: true, blending: NoBlending });
  shared.uPlanAll.value = whole.texture;
  shared.uPlan.value = sharp.texture;
  const frame: Vector4 = shared.uPlanFrame.value;
  frame.set(1e9, 1e9, quality.planSize, 0);
  const sunUsed = new Vector3();

  const fallen = new Map<number, number>();
  const size = (i: number, tall: number) => {
    const slot = blocks[home[i]].geometry.getAttribute("aMore") as InstancedBufferAttribute;
    slot.setZ(place[i], tall);
    slot.addUpdateRange(place[i] * 4, 4);
    slot.needsUpdate = true;
  };
  const panes = (i: number) => blocks[home[i]].geometry.getAttribute("aBroken") as InstancedBufferAttribute;
  return {
    group,
    casters: { near: casters[0], wide: casters[1] },
    whole: (i: number) => panes(i).getX(place[i]) === NEVER,
    /** Breaks a building's windows from the given moment on. */
    shatter(i: number, when: number) {
      const slot = panes(i);
      slot.setX(place[i], when);
      slot.addUpdateRange(place[i], 1);
      slot.needsUpdate = true;
    },
    /** Knocks a building down to its lower half. */
    wreck(i: number) {
      if (fallen.has(i)) return;
      fallen.set(i, town.height[i]);
      // The data changes too, so wreckage lands on what is left.
      town.height[i] = Math.max(1.6, town.height[i] * 0.45);
      size(i, town.height[i]);
    },
    repair() {
      for (const [i, tall] of fallen) size(i, (town.height[i] = tall));
      fallen.clear();
      for (const { geometry } of blocks) {
        const slot = geometry.getAttribute("aBroken") as InstancedBufferAttribute;
        if (!slot.array.some((v: number) => v !== NEVER)) continue;
        slot.array.fill(NEVER);
        slot.clearUpdateRanges();
        slot.needsUpdate = true;
      }
    },
    update(eye: Vector3, look: Vector3) {
      for (const block of blocks) {
        const { center, radius } = block.geometry.boundingSphere!;
        const gap = center.distanceTo(eye) - radius;
        block.visible = gap < quality.reach;
        block.geometry.setDrawRange(0, gap < quality.detail ? full : plain);
      }
      // The sharp picture sits mostly ahead of the camera and is redrawn once the view has moved on a little.
      const size = quality.planSize;
      const level = Math.hypot(look.x, look.z) || 1;
      const x = eye.x + (look.x / level) * size * 0.36;
      const z = eye.z + (look.z / level) * size * 0.36;
      const sun: Vector3 = shared.uSunDir.value;
      if (Math.max(Math.abs(x - frame.x), Math.abs(z - frame.y)) < size * 0.05 && sunUsed.equals(sun)) return;
      sunUsed.copy(sun);
      const texel = size / quality.planPx;
      frame.x = Math.round(x / texel) * texel;
      frame.y = Math.round(z / texel) * texel;
      flat.uAway.value.set(-sun.x, -sun.z).multiplyScalar(1 / Math.max(sun.y, 0.2));
      paint(sharp, frame.x, frame.y, size / 2);
    },
    dispose() {
      for (const block of blocks) block.geometry.dispose();
      stock.dispose();
      roads.geometry.dispose();
      for (const m of [material, outline, roofBrush, roadBrush]) m.dispose();
      whole.dispose();
      sharp.dispose();
    },
  };
}
