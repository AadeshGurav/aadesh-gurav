/**
 * The game's own light fighter: cranked delta wing, one fin, one engine, 13.2 m long and 8.2 m wide.
 * An original shape in the class of the Tejas, with its own markings. Nose points to -z, like three's cameras.
 */

import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { createFlame } from "./flame.ts";
import type { FlightState } from "./flight.ts";

/** One slice through the body: distance from the nose, centre height, half width, half height, squareness. */
type Slice = [z: number, y: number, w: number, h: number, square?: number];

/** Skins a row of slices into a smooth closed shape. */
function loft(slices: Slice[], round = 24, x = 0): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  slices.forEach(([z, y, w, h, square = 2], s) => {
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * Math.PI * 2;
      const c = Math.cos(a);
      const n = Math.sin(a);
      pos.push(x + Math.sign(c) * Math.abs(c) ** (2 / square) * w, y + Math.sign(n) * Math.abs(n) ** (2 / square) * h, z);
      uv.push(i / round, z / 13.2);
      if (s && i < round) {
        const b = s * (round + 1) + i;
        const t = b - round - 1;
        index.push(t, b, t + 1, b, b + 1, t + 1);
      }
    }
  });
  return finish(pos, uv, index);
}

/** A thin flying surface from its outline corners (root to tip and back), with thickness fading to the edges. */
function plate(front: [number, number][], back: [number, number][], thick: number, place: (span: number, chord: number, up: number) => number[]): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const steps = 8;
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    front.forEach(([span, lead], s) => {
      const trail = back[s][1];
      const fade = 1 - (0.75 * s) / (front.length - 1);
      for (let c = 0; c <= steps; c++) {
        const t = c / steps;
        const profile = 2.6 * Math.sqrt(t) * (1 - t) * thick * fade;
        pos.push(...place(span, lead + (trail - lead) * t, side * profile));
        uv.push(span / 8.2 + 0.5, (lead + (trail - lead) * t) / 13.2);
        if (s && c < steps) {
          const b = base + s * (steps + 1) + c;
          const p = b - steps - 1;
          if (side > 0) index.push(p, p + 1, b, b, p + 1, b + 1);
          else index.push(p, b, p + 1, b, b + 1, p + 1);
        }
      }
    });
  }
  return finish(pos, uv, index);
}

function finish(pos: number[], uv: number[], index: number[]): BufferGeometry {
  const raw = new BufferGeometry();
  raw.setAttribute("position", new Float32BufferAttribute(pos, 3));
  raw.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  raw.setIndex(index);
  const geometry = mergeVertices(raw, 1e-4);
  // Mirrored parts come out inside out. A shape that faces outwards has a positive volume; turn the others.
  const at = geometry.getAttribute("position");
  const order = geometry.getIndex()!;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const middle = geometry.boundingBox ?? (geometry.computeBoundingBox(), geometry.boundingBox!);
  const inside = middle.getCenter(new Vector3());
  let volume = 0;
  for (let i = 0; i < order.count; i += 3) {
    a.fromBufferAttribute(at, order.getX(i)).sub(inside);
    b.fromBufferAttribute(at, order.getX(i + 1)).sub(inside);
    c.fromBufferAttribute(at, order.getX(i + 2)).sub(inside);
    volume += a.dot(b.cross(c));
  }
  if (volume < 0) {
    for (let i = 0; i < order.count; i += 3) {
      const first = order.getX(i);
      order.setX(i, order.getX(i + 1));
      order.setX(i + 1, first);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Two-tone grey paint, worn and streaked, with sunken panel lines and rivets. Drawn here so nothing has to download. */
function paint(): { map: CanvasTexture; normalMap: DataTexture; roughnessMap: DataTexture } {
  const size = 1024;
  const sheet = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    return canvas.getContext("2d", { willReadFrequently: true })!;
  };
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const color = sheet();
  const height = sheet();
  color.fillStyle = "#838d94";
  color.fillRect(0, 0, size, size);
  color.filter = "blur(10px)";
  color.fillStyle = "#66727b";
  for (let i = 0; i < 24; i++) {
    color.beginPath();
    color.ellipse(random() * size, random() * size, 50 + random() * 110, 24 + random() * 50, random() * 3, 0, 7);
    color.fill();
  }
  // Panels fade and get repainted at different times, so no two match exactly.
  color.filter = "none";
  height.fillStyle = "#808080";
  height.fillRect(0, 0, size, size);
  const rows = [0, 58, 131, 190, 262, 318, 401, 466, 520, 604, 668, 731, 803, 858, 921, 978, size];
  for (let r = 0; r + 1 < rows.length; r++) {
    const [top, tall] = [rows[r], rows[r + 1] - rows[r]];
    for (let x = random() * 60 - 60; x < size; ) {
      const wide = 62 + random() * 120;
      color.fillStyle = random() < 0.5 ? `rgba(20,26,32,${random() * 0.13})` : `rgba(214,222,228,${random() * 0.12})`;
      color.fillRect(x, top, wide, tall);
      color.fillStyle = "rgba(24,29,34,0.6)";
      height.fillStyle = "#000";
      for (const pen of [color, height]) {
        pen.fillRect(x, top, 1.5, tall);
        pen.fillRect(x, top, wide, 1.5);
      }
      height.fillStyle = "#b4b4b4";
      color.fillStyle = "rgba(24,29,34,0.28)";
      for (let k = 7; k < wide - 4; k += 8) for (const y of [top + 6, top + tall - 6]) for (const pen of [color, height]) pen.fillRect(x + k, y, 1.6, 1.6);
      for (let k = 14; k < tall - 10; k += 8) for (const pen of [color, height]) pen.fillRect(x + 6, top + k, 1.6, 1.6);
      if (random() < 0.3) {
        // Oil and dirt pulled back by the air from a hatch or a joint.
        const long = 30 + random() * 110;
        const dirt = color.createLinearGradient(0, top, 0, top + long);
        dirt.addColorStop(0, `rgba(22,20,16,${0.12 + random() * 0.25})`);
        dirt.addColorStop(1, "rgba(22,20,16,0)");
        color.fillStyle = dirt;
        color.fillRect(x + random() * wide * 0.8, top, 2 + random() * 9, long);
      }
      x += wide;
    }
  }
  const bumps = height.getImageData(0, 0, size, size).data;
  const seen = color.getImageData(0, 0, size, size).data;
  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => bumps[(((y + size) % size) * size + ((x + size) % size)) * 4];
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      normal[i] = 127.5 + (at(x - 1, y) - at(x + 1, y)) * 0.3;
      normal[i + 1] = 127.5 + (at(x, y - 1) - at(x, y + 1)) * 0.3;
      normal[i + 2] = normal[i + 3] = rough[i + 3] = 255;
      rough[i + 1] = 150 + (140 - seen[i]) * 0.5 + (random() - 0.5) * 26; // dirtier is duller
      rough[i + 2] = 255;
    }
  }
  const map = new CanvasTexture(color.canvas);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  const normalMap = new DataTexture(normal, size, size);
  const roughnessMap = new DataTexture(rough, size, size);
  for (const tex of [map, normalMap, roughnessMap]) {
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }
  return { map, normalMap, roughnessMap };
}

/** The ring of mist that flashes around a jet close to the speed of sound, where the air suddenly thins and cools. */
function vapourMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vFace;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vFace; uniform float uTime, uAmount;
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float mist = noise(vec2(vUv.x * 26.0, vUv.y * 3.0 - uTime * 19.0)) * 0.6 + noise(vec2(vUv.x * 70.0, vUv.y * 7.0 - uTime * 33.0)) * 0.4;
        float edge = smoothstep(0.0, 0.12, vUv.y) * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.3);
        gl_FragColor = vec4(vec3(1.1, 1.13, 1.18), clamp(edge * (0.25 + mist) * mix(1.0, 0.35, vFace) * uAmount, 0.0, 0.8));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export interface Jet {
  group: Group;
  update(elapsed: number, dt: number, state: FlightState): void;
  dispose(): void;
}

export function createJet(lite: boolean): Jet {
  const group = new Group();
  const body = new Group();
  body.position.set(0, 0, -6.9); // slices count from the nose; this puts the balance point at the origin
  group.add(body);

  const skin = new MeshStandardMaterial({ ...paint(), normalScale: new Vector2(0.8, 0.8), metalness: 0.12 });
  const dark = new MeshStandardMaterial({ color: 0x1b1d1f, metalness: 0.35, roughness: 0.6, side: DoubleSide });
  const radome = new MeshStandardMaterial({ color: 0x3c444a, metalness: 0.05, roughness: 0.62 });
  const accent = new MeshStandardMaterial({ color: 0xd9622b, roughness: 0.5 });
  const glass = new MeshPhysicalMaterial({ color: 0x0f1a20, metalness: 0.35, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  let part = "nose"; // which piece of the wreck a mesh goes with (wreck.ts)
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial | ShaderMaterial | MeshBasicMaterial, parent: Group = body) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = material instanceof MeshStandardMaterial;
    mesh.userData.part = part;
    parent.add(mesh);
    return mesh;
  };

  add(loft([[0, -0.1, 0.01, 0.01], [0.25, -0.1, 0.1, 0.1], [0.8, -0.08, 0.25, 0.25], [1.7, -0.04, 0.42, 0.42]]), radome);
  add(new CylinderGeometry(0.02, 0.035, 1.3, 8).rotateX(Math.PI / 2).translate(0, -0.1, -0.6), dark);
  part = "front";
  add(loft([[1.7, -0.04, 0.42, 0.42], [2.6, 0, 0.54, 0.55], [3.6, 0.02, 0.62, 0.66, 2.2], [4.8, 0.02, 0.72, 0.72, 2.5], [6.2, 0, 0.88, 0.74, 2.8], [7.1, 0, 0.905, 0.742, 2.75]], 36), skin);
  part = "rear";
  add(loft([[7.1, 0, 0.905, 0.742, 2.75], [8, 0, 0.92, 0.74, 2.7], [9.8, 0.02, 0.84, 0.72, 2.4], [11.4, 0.05, 0.68, 0.66], [12.4, 0.06, 0.56, 0.56]], 36), skin);
  part = "front";

  // Side intakes, tucked under the wing's leading edge.
  for (const x of [-1, 1]) {
    add(loft([[4.55, -0.08, 0.02, 0.3], [4.6, -0.08, 0.27, 0.46, 3.4], [5.6, -0.08, 0.32, 0.48, 3.2], [7.4, -0.06, 0.22, 0.42, 2.6], [8.8, -0.02, 0.05, 0.2]], 20, x * 0.8), skin);
    add(loft([[4.54, -0.08, 0.0, 0.0], [4.55, -0.08, 0.22, 0.4, 3.4]], 20, x * 0.8), dark);
  }

  add(loft([[2.35, 0.36, 0.02, 0.02], [2.8, 0.44, 0.27, 0.2], [3.5, 0.52, 0.4, 0.42], [4.3, 0.56, 0.42, 0.47], [5.1, 0.55, 0.36, 0.36], [5.9, 0.56, 0.2, 0.2], [6.5, 0.58, 0.03, 0.06]], 24), glass);
  add(loft([[5.0, 0.5, 0.34, 0.3], [6.4, 0.56, 0.34, 0.28], [8.5, 0.55, 0.26, 0.24], [11, 0.45, 0.14, 0.2]], 18), skin);

  // Cranked delta: gentler sweep inboard, steep outboard.
  const lead: [number, number][] = [[0.6, 5.0], [1.6, 6.5], [2.5, 7.7], [4.0, 10.5]];
  const trail: [number, number][] = [[0.6, 11.2], [1.6, 11.25], [2.5, 11.3], [4.0, 11.45]];
  const flaps: Mesh[] = [];
  for (const x of [-1, 1]) {
    part = x < 0 ? "left" : "right";
    const flip = (span: number, chord: number, up: number) => [x * span, -0.08 + up - span * 0.02, chord];
    const wing = plate(lead, trail, 0.13, flip);
    add(wing, skin);
    const hinge = new Group();
    hinge.position.set(0, -0.1, 11.22);
    hinge.rotation.y = -x * 0.055;
    body.add(hinge);
    const flap = add(plate([[0.85, 0], [2.4, 0], [3.7, 0]], [[0.85, 0.75], [2.4, 0.66], [3.7, 0.5]], 0.05, (s, c, u) => [x * s, u, c]), skin, hinge);
    flaps.push(flap);
    // Wingtip rail with a slim training missile.
    add(new CylinderGeometry(0.05, 0.05, 2.7, 10).rotateX(Math.PI / 2).translate(x * 4.08, -0.17, 10.6), skin);
    add(new ConeGeometry(0.05, 0.3, 10).rotateX(-Math.PI / 2).translate(x * 4.08, -0.17, 9.1), accent);
  }

  part = "fin";
  const upright = (span: number, chord: number, up: number) => [up, 0.45 + span, chord];
  add(plate([[0, 8.3], [0.45, 9.0], [2.3, 11.1]], [[0, 11.9], [0.45, 12.0], [2.3, 12.75]], 0.1, upright), skin);
  add(plate([[1.95, 10.72], [2.3, 11.1]], [[1.95, 12.62], [2.3, 12.75]], 0.115, upright), accent);

  part = "rear";
  // Nozzle: a ring of overlapping heat-stained petals around a deep, sooty pipe.
  const steel = new MeshStandardMaterial({ color: 0x3a3632, metalness: 0.85, roughness: 0.42, side: DoubleSide });
  const petals = 18;
  for (let i = 0; i < petals; i++) {
    const petal = new CylinderGeometry(0.57, 0.43, 0.9, 3, 1, true, 0, ((Math.PI * 2) / petals) * 1.08);
    petal.rotateX(-Math.PI / 2).rotateZ((i / petals) * Math.PI * 2).scale(1 + (i % 2) * 0.025, 1 + (i % 2) * 0.025, 1).translate(0, 0.06, 12.86);
    add(petal, steel);
  }
  add(new CylinderGeometry(0.585, 0.575, 0.16, 36, 1, true).rotateX(-Math.PI / 2).translate(0, 0.06, 12.44), dark);
  const pipe = new MeshStandardMaterial({ color: 0x15110f, metalness: 0.2, roughness: 0.95, envMapIntensity: 0.12, side: BackSide });
  add(new CylinderGeometry(0.5, 0.42, 2.6, 36, 6, true).rotateX(-Math.PI / 2).translate(0, 0.06, 12.0), pipe);
  const holder = new MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.9, envMapIntensity: 0.1 });
  for (const r of [0.16, 0.3]) add(new TorusGeometry(r, 0.016, 6, 30).translate(0, 0.06, 11.7), holder);
  for (let i = 0; i < 6; i++) add(new CylinderGeometry(0.012, 0.012, 0.46, 5).translate(0, 0.23, 0).rotateZ((i / 6) * Math.PI * 2).translate(0, 0.06, 11.7), holder);
  const glowMaterial = new MeshBasicMaterial({ color: 0x000000 });
  add(new CylinderGeometry(0.44, 0.44, 0.02, 24).rotateX(Math.PI / 2).translate(0, 0.06, 11.1), glowMaterial);

  const flame = createFlame(lite);
  flame.group.position.set(0, 0.06, 12.95);
  body.add(flame.group);

  const mist = vapourMaterial();
  const vapour = add(new CylinderGeometry(3.1, 0.9, 2.6, 48, 1, true).rotateX(Math.PI / 2), mist);
  vapour.position.set(0, 0.1, 9.4);
  vapour.scale.set(1.25, 0.72, 1);

  // Air brakes: two panels on the shoulders behind the wing root that swing up into the air.
  const brakes = [-1, 1].map((x) => {
    const hinge = new Group();
    hinge.position.set(x * 0.46, 0.56, 9.5);
    hinge.rotation.z = -x * 0.62;
    body.add(hinge);
    add(new BoxGeometry(0.46, 0.035, 1.25).translate(0, 0, 0.62), skin, hinge);
    add(new CylinderGeometry(0.025, 0.025, 0.62, 6).rotateX(-0.9).translate(0, -0.2, 0.42), dark, hinge);
    return hinge;
  });

  // Landing gear: white legs, polished pistons, ribbed tyres on bare hubs, and the doors they fold behind.
  part = "gear";
  const gear = new Group();
  body.add(gear);
  const white = new MeshStandardMaterial({ color: 0xc4c8c8, roughness: 0.45, metalness: 0.1, side: DoubleSide });
  const chrome = new MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.18, metalness: 1 });
  const rubber = new MeshStandardMaterial({ color: 0x17181a, roughness: 0.93 });
  const alloy = new MeshStandardMaterial({ color: 0x8d9295, roughness: 0.4, metalness: 0.7 });
  const wheels: Group[] = [];
  const rod = (from: Vector3, to: Vector3, thick: number, material: MeshStandardMaterial, parent: Group) => {
    const bar = add(new CylinderGeometry(thick, thick, from.distanceTo(to), 10), material, parent);
    bar.position.copy(from).lerp(to, 0.5);
    bar.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
  };
  const wheel = (x: number, y: number, z: number, r: number, wide: number, parent: Group) => {
    const turning = new Group();
    turning.position.set(x, y, z);
    const w = wide / 2;
    const tread = [[0.56, -0.8], [0.8, -1], [0.93, -0.9], [0.99, -0.55], [1, -0.3], [0.985, -0.28], [0.985, -0.22], [1, -0.2], [1, 0.2], [0.985, 0.22], [0.985, 0.28], [1, 0.3], [0.99, 0.55], [0.93, 0.9], [0.8, 1], [0.56, 0.8]];
    add(new LatheGeometry(tread.map(([a, b]) => new Vector2(a * r, b * w)), 28).rotateZ(Math.PI / 2), rubber, turning);
    const rim = [[0, 0.5], [0.16, 0.5], [0.2, 0.35], [0.44, 0.35], [0.5, 0.62], [0.58, 0.78]];
    for (const side of [-1, 1]) add(new LatheGeometry(rim.map(([a, b]) => new Vector2(a * r, b * w * side)), 20).rotateZ(Math.PI / 2), alloy, turning);
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) add(new CylinderGeometry(r * 0.06, r * 0.06, 0.012, 8).rotateZ(Math.PI / 2).translate(side * w * 0.37, Math.cos(i * 1.0472) * r * 0.32, Math.sin(i * 1.0472) * r * 0.32), rubber, turning);
    parent.add(turning);
    wheels.push(turning);
  };
  // Each leg slides up into its casing as the weight comes on.
  const legs = [0, -1, 1].map((side) => {
    const x = side * 1.12;
    const z = side ? 8.3 : 3.6;
    const r = side ? 0.33 : 0.23;
    const y = -1.95 + r;
    const low = new Group();
    gear.add(low);
    const top = new Vector3(side ? side * 0.72 : 0, -0.45, side ? z : z + 0.12);
    const foot = new Vector3(x, y, z);
    const mid = top.clone().lerp(foot, side ? 0.58 : 0.5);
    rod(top, mid, side ? 0.085 : 0.065, white, gear);
    rod(mid.clone().lerp(top, 0.3), foot, side ? 0.052 : 0.04, chrome, low);
    // Drag brace, and the scissor link that keeps the wheel straight.
    rod(new Vector3(side * 0.35, -0.6, z - 0.95), mid, 0.035, white, gear);
    const knee = mid.clone().lerp(foot, 0.45).add(new Vector3(0, 0, 0.2));
    rod(mid, knee, 0.022, white, low);
    rod(knee, foot.clone().add(new Vector3(0, 0.09, 0.02)), 0.022, white, low);
    if (side) {
      rod(new Vector3(side * 0.25, -0.68, z), mid, 0.04, white, gear);
      wheel(x + side * 0.17, y, z, r, 0.24, low);
      rod(foot, new Vector3(x + side * 0.17, y, z), 0.045, white, low);
      const door = add(new BoxGeometry(0.03, 0.78, 0.95), skin, gear);
      door.position.set(side * 1.0, -0.86, z + 0.02);
      door.rotation.z = side * 0.42;
    } else {
      for (const s of [-1, 1]) wheel(s * 0.12, y, z, r, 0.13, low);
      rod(new Vector3(-0.12, y, z), new Vector3(0.12, y, z), 0.032, white, low);
      for (const s of [-1, 1]) add(new BoxGeometry(0.02, 0.42, 1.15), skin, gear).position.set(s * 0.27, -0.78, z + 0.15);
      add(new CylinderGeometry(0.075, 0.05, 0.08, 14).rotateX(-Math.PI / 2).translate(0, -1.0, z - 0.1), chrome, gear);
    }
    return low;
  });
  // The body rides on its legs: a spring for the weight, oil to stop it bouncing.
  let sink = 0;
  let sinking = 0;
  let falling = 0;
  let rolling = 0;
  let lastY = 0;
  let wasDown = false;

  const hot = new Color(1.6, 0.55, 0.2);
  return {
    group,
    update(elapsed, dt, { throttle, afterburner, pitch, roll, brake, speed, g, gear: down, phase, position, flaps: droop }) {
      flame.update(elapsed, dt, afterburner);
      glowMaterial.color.copy(hot).multiplyScalar(0.01 + throttle * 0.06 + afterburner * 1.6);
      // Mist forms just under the speed of sound (about 345 m/s here), and in hard turns when fast.
      const sonic = Math.exp(-(((speed - 338) / 21) ** 2));
      const hard = Math.max(0, Math.min(1, (g - 4.5) / 3)) * Math.max(0, Math.min(1, (speed - 170) / 80));
      mist.uniforms.uTime.value = elapsed;
      mist.uniforms.uAmount.value = Math.max(sonic * 1.7, hard * 0.8);
      vapour.visible = mist.uniforms.uAmount.value > 0.02;
      for (const hinge of brakes) hinge.rotation.x = -brake * 0.95;
      flaps[0].rotation.x = droop * 0.42 - pitch * 0.3 - roll * 0.25;
      flaps[1].rotation.x = droop * 0.42 - pitch * 0.3 + roll * 0.25;
      gear.visible = down > 0.02;
      gear.scale.y = Math.max(0.02, down);
      const landed = phase === "ground";
      if (landed && !wasDown) sinking = Math.min(3.2, Math.max(0, falling)) * 0.9; // how hard it came down goes into the legs
      if (dt > 0) falling = (lastY - position.y) / dt;
      lastY = position.y;
      wasDown = landed;
      const weight = landed ? 0.05 * Math.max(0.2, 1 - (speed / 75) ** 2) : 0;
      for (let left = Math.min(dt, 0.1); left > 0; left -= 0.01) {
        sinking += ((weight - sink) * 190 - sinking * 13) * Math.min(left, 0.01);
        sink = Math.min(0.22, Math.max(-0.02, sink + sinking * Math.min(left, 0.01)));
      }
      body.position.y = -sink;
      for (const low of legs) low.position.y = sink;
      // Wheels spin with the ground and keep turning for a while after take-off.
      rolling = landed ? speed / 0.33 : rolling * Math.exp(-0.7 * dt);
      for (const wheel of wheels) wheel.rotation.x -= rolling * dt;
    },
    dispose() {
      flame.dispose();
      skin.map?.dispose();
      skin.normalMap?.dispose();
      skin.roughnessMap?.dispose();
      group.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (o.material as MeshStandardMaterial).dispose();
        }
      });
    },
  };
}
