/**
 * Konkan Coast open-world scenery: twilight sky dome, 900x900 Arabian Sea ocean,
 * sculpted laterite islands, drifting night clouds, and bioluminescent motes.
 */

import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import {
  ARCHIPELAGO_MOTE_FRAG,
  ARCHIPELAGO_MOTE_VERT,
  SEA_FRAG,
  SEA_VERT,
  SKY_FRAG,
  SKY_VERT,
} from "./scenery-shaders.ts";
import { buildSkyRingsAndStreaks } from "./sky-rings.ts";
import { ISLANDS, type IslandSpec } from "./track.ts";
import type { WorldState } from "./types.ts";

export interface SceneryRig {
  group: Group;
  update(state: WorldState, dt: number, reducedMotion: boolean): void;
}

interface CloudNode {
  mesh: Group;
  speed: number;
  baseY: number;
  phase: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function jitterCylinder(geo: CylinderGeometry, seedOffset: number, amount: number): CylinderGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 0.01) continue;
    const angle = Math.atan2(z, x);
    const n = 1 + (seededRand(seedOffset + Math.round(angle * 10) + Math.round(y * 5)) - 0.5) * amount;
    pos.setX(i, x * n);
    pos.setZ(i, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildIslandMesh(
  island: IslandSpec,
  index: number,
  basaltMat: MeshStandardMaterial,
  lateriteMat: MeshStandardMaterial,
  plateauMat: MeshStandardMaterial,
  shoreMat: MeshBasicMaterial,
): Group {
  const g = new Group();
  g.position.set(island.x, 0, island.z);

  const r = island.radius;
  const h = island.height;

  const baseMesh = new Mesh(
    jitterCylinder(new CylinderGeometry(r * 0.72, r * 1.03, h * 0.5, 13, 1), index * 31, 0.18),
    basaltMat,
  );
  baseMesh.position.y = h * 0.25;
  g.add(baseMesh);

  const upperMesh = new Mesh(
    jitterCylinder(new CylinderGeometry(r * 0.56, r * 0.75, h * 0.52, 11, 1), index * 53 + 7, 0.14),
    lateriteMat,
  );
  upperMesh.position.y = h * 0.74;
  g.add(upperMesh);

  if (island.kind === "seastack") {
    const spire = new Mesh(new DodecahedronGeometry(r * 0.42, 0), lateriteMat);
    spire.scale.set(0.9, 1.45, 0.9);
    spire.position.y = h + r * 0.22;
    g.add(spire);
  } else {
    const deck = new Mesh(new CylinderGeometry(r * 0.53, r * 0.57, 0.36, 14), plateauMat);
    deck.position.y = h - 0.14;
    g.add(deck);
  }

  const shoreRing = new Mesh(new TorusGeometry(r * 1.01, 0.14, 6, 36), shoreMat);
  shoreRing.rotation.x = Math.PI / 2;
  shoreRing.position.y = 0.08;
  g.add(shoreRing);
  return g;
}

function buildNightClouds(colors: ThreeDriveColors): { container: Group; nodes: CloudNode[] } {
  const container = new Group();
  const nodes: CloudNode[] = [];
  const puffGeo = new IcosahedronGeometry(1, 0);
  const cloudMat = new MeshStandardMaterial({
    color: colors.paper3,
    emissive: colors.horizonGlow,
    emissiveIntensity: 0.22,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.36,
  });

  for (let i = 0; i < 24; i++) {
    const cluster = new Group();
    const x = (seededRand(i * 17 + 1) - 0.5) * 340;
    const y = 32 + seededRand(i * 17 + 2) * 28;
    const z = (seededRand(i * 17 + 3) - 0.5) * 340;
    const puffs = 3 + Math.floor(seededRand(i * 17 + 4) * 3);

    for (let p = 0; p < puffs; p++) {
      const puff = new Mesh(puffGeo, cloudMat);
      puff.scale.set(
        5.5 + seededRand(i * 41 + p * 3) * 6.5,
        1.6 + seededRand(i * 41 + p * 3 + 1) * 1.4,
        4.2 + seededRand(i * 41 + p * 3 + 2) * 4.5,
      );
      puff.position.set(
        (p - puffs * 0.5) * 4.5,
        (seededRand(i + p * 9) - 0.5) * 1.3,
        (seededRand(i * 3 + p) - 0.5) * 3.2,
      );
      cluster.add(puff);
    }
    cluster.position.set(x, y, z);
    container.add(cluster);
    nodes.push({
      mesh: cluster,
      speed: 1.2 + seededRand(i * 23) * 1.8,
      baseY: y,
      phase: seededRand(i * 29) * Math.PI * 2,
    });
  }
  return { container, nodes };
}

function buildBioluminescentMotes(colors: ThreeDriveColors, pixelRatio: number): { points: Points; mat: ShaderMaterial } {
  const count = 240;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const scales = new Float32Array(count);
  const tones = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (seededRand(i * 11 + 1) - 0.5) * 330;
    positions[i * 3 + 1] = 2 + seededRand(i * 11 + 2) * 44;
    positions[i * 3 + 2] = (seededRand(i * 11 + 3) - 0.5) * 330;
    seeds[i] = seededRand(i * 11 + 4);
    scales[i] = 0.7 + seededRand(i * 11 + 5) * 1.4;
    tones[i] = seededRand(i * 11 + 6);
  }

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  geo.setAttribute("aScale", new BufferAttribute(scales, 1));
  geo.setAttribute("aTone", new BufferAttribute(tones, 1));

  const mat = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uMuted: { value: colors.muted },
      uInk: { value: colors.ink },
      uAccent: { value: colors.lateriteGlow },
    },
    vertexShader: ARCHIPELAGO_MOTE_VERT,
    fragmentShader: ARCHIPELAGO_MOTE_FRAG,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  return { points: new Points(geo, mat), mat };
}

export function buildCoastalScenery(colors: ThreeDriveColors, pixelRatio = 1): SceneryRig {
  const group = new Group();
  const uTime = { value: 0 };

  const skyMat = new ShaderMaterial({
    uniforms: {
      uTime,
      uDeepSea: { value: colors.deepSea },
      uPaper: { value: colors.paper },
      uPaper2: { value: colors.paper2 },
      uHorizonGlow: { value: colors.horizonGlow },
      uAccent: { value: colors.lateriteGlow },
      uInk: { value: colors.ink },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: BackSide,
    depthWrite: false,
  });
  group.add(new Mesh(new SphereGeometry(430, 36, 22), skyMat));

  const seaMat = new ShaderMaterial({
    uniforms: {
      uTime,
      uDeepSea: { value: colors.deepSea },
      uPaper: { value: colors.paper },
      uPaper2: { value: colors.paper2 },
      uPaper3: { value: colors.paper3 },
      uMuted: { value: colors.muted },
      uHorizonGlow: { value: colors.horizonGlow },
      uAccent: { value: colors.lateriteGlow },
      uInk: { value: colors.ink },
    },
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
  });
  const sea = new Mesh(new PlaneGeometry(900, 900), seaMat);
  sea.rotation.x = -Math.PI / 2;
  group.add(sea);

  const basaltMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.86, metalness: 0.14 });
  const lateriteMat = new MeshStandardMaterial({
    color: colors.paper3.clone().lerp(colors.accent, 0.28),
    roughness: 0.78,
    metalness: 0.12,
  });
  const plateauMat = new MeshStandardMaterial({ color: colors.paper3, roughness: 0.65, metalness: 0.2 });
  const shoreMat = new MeshBasicMaterial({
    color: colors.lateriteGlow,
    transparent: true,
    opacity: 0.42,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  ISLANDS.forEach((island, index) => {
    group.add(buildIslandMesh(island, index, basaltMat, lateriteMat, plateauMat, shoreMat));
  });

  const clouds = buildNightClouds(colors);
  const skyRingsRig = buildSkyRingsAndStreaks(colors);
  const motes = buildBioluminescentMotes(colors, pixelRatio);
  group.add(clouds.container, skyRingsRig.group, motes.points);

  return {
    group,
    update(state: WorldState, dt: number, reducedMotion: boolean) {
      if (!reducedMotion) {
        uTime.value = state.elapsed;
        motes.mat.uniforms.uTime.value = state.elapsed;
        for (const c of clouds.nodes) {
          c.mesh.position.x += c.speed * dt;
          if (c.mesh.position.x > 185) c.mesh.position.x = -185;
          c.mesh.position.y = c.baseY + Math.sin(state.elapsed * 0.25 + c.phase) * 0.45;
        }
      }
      skyRingsRig.update(state.rings, state.aircraft, dt, reducedMotion);
    },
  };
}
