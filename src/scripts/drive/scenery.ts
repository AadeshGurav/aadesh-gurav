/**
 * Konkan Coast open-world scenery: 1350m twilight sky dome, 2200x2200 PBR normal-mapped
 * Arabian Sea ocean, sky rings, speed streaks, landmarks, buoys, patrols, clouds & motes.
 */

import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import { createOceanNormalMap } from "./pbr-textures.ts";
import {
  ARCHIPELAGO_MOTE_FRAG,
  ARCHIPELAGO_MOTE_VERT,
  SEA_FRAG,
  SEA_VERT,
  SKY_FRAG,
  SKY_VERT,
} from "./scenery-shaders.ts";
import { buildSkyRingsAndStreaks } from "./sky-rings.ts";
import type { TerrainSampler, WorldState } from "./types.ts";
import { buildCoastalProps } from "./world-env.ts";

export interface SceneryRig {
  group: Group;
  sync(state: WorldState, dt: number, reducedMotion: boolean): void;
  dispose(): void;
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

function buildNightClouds(colors: ThreeDriveColors): { container: Group; nodes: CloudNode[] } {
  const container = new Group();
  const nodes: CloudNode[] = [];
  const puffGeo = new IcosahedronGeometry(1, 0);
  const cloudMat = new MeshStandardMaterial({
    color: colors.paper3,
    emissive: colors.horizonGlow,
    emissiveIntensity: 0.24,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
  });

  for (let i = 0; i < 32; i++) {
    const cluster = new Group();
    const x = (seededRand(i * 17 + 1) - 0.5) * 1080;
    const y = 54 + seededRand(i * 17 + 2) * 68;
    const z = (seededRand(i * 17 + 3) - 0.5) * 1080;
    const puffs = 3 + Math.floor(seededRand(i * 17 + 4) * 3);

    for (let p = 0; p < puffs; p++) {
      const puff = new Mesh(puffGeo, cloudMat);
      puff.scale.set(
        8.5 + seededRand(i * 41 + p * 3) * 10.5,
        2.2 + seededRand(i * 41 + p * 3 + 1) * 2.0,
        6.2 + seededRand(i * 41 + p * 3 + 2) * 7.5,
      );
      puff.position.set(
        (p - puffs * 0.5) * 6.8,
        (seededRand(i + p * 9) - 0.5) * 1.8,
        (seededRand(i * 3 + p) - 0.5) * 4.6,
      );
      cluster.add(puff);
    }
    cluster.position.set(x, y, z);
    container.add(cluster);
    nodes.push({
      mesh: cluster,
      speed: 1.4 + seededRand(i * 23) * 2.2,
      baseY: y,
      phase: seededRand(i * 29) * Math.PI * 2,
    });
  }
  return { container, nodes };
}

function buildBioluminescentMotes(
  colors: ThreeDriveColors,
  pixelRatio: number,
): { points: Points; mat: ShaderMaterial } {
  const count = 320;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const scales = new Float32Array(count);
  const tones = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (seededRand(i * 11 + 1) - 0.5) * 980;
    positions[i * 3 + 1] = 3 + seededRand(i * 11 + 2) * 78;
    positions[i * 3 + 2] = (seededRand(i * 11 + 3) - 0.5) * 980;
    seeds[i] = seededRand(i * 11 + 4);
    scales[i] = 0.8 + seededRand(i * 11 + 5) * 1.5;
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

export function buildCoastalScenery(
  colors: ThreeDriveColors,
  pixelRatio = 1,
  maxAnisotropy = 8,
  sampleTerrainHeight: TerrainSampler,
  initialState: WorldState,
): SceneryRig {
  const group = new Group();
  const uTime = { value: 0 };
  const oceanNormalMap = createOceanNormalMap(maxAnisotropy);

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
  group.add(new Mesh(new SphereGeometry(1350, 40, 24), skyMat));

  const seaMat = new ShaderMaterial({
    uniforms: {
      uTime,
      uNormalMap: { value: oceanNormalMap },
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
  const sea = new Mesh(new PlaneGeometry(2200, 2200), seaMat);
  sea.rotation.x = -Math.PI / 2;
  group.add(sea);

  const clouds = buildNightClouds(colors);
  const skyRingsRig = buildSkyRingsAndStreaks(colors);
  const motes = buildBioluminescentMotes(colors, pixelRatio);
  const propsRig = buildCoastalProps(
    colors,
    sampleTerrainHeight,
    initialState.buoys,
    initialState.patrolBoats,
  );
  group.add(clouds.container, skyRingsRig.group, motes.points, propsRig.group);

  return {
    group,
    sync(state: WorldState, dt: number, reducedMotion: boolean) {
      if (!reducedMotion) {
        uTime.value = state.elapsed;
        motes.mat.uniforms.uTime.value = state.elapsed;
        for (const c of clouds.nodes) {
          c.mesh.position.x += c.speed * dt;
          if (c.mesh.position.x > 560) c.mesh.position.x = -560;
          c.mesh.position.y = c.baseY + Math.sin(state.elapsed * 0.25 + c.phase) * 0.55;
        }
      }
      skyRingsRig.sync(state.rings, state.aircraft, state.elapsed, dt, reducedMotion);
      propsRig.sync(state.buoys, state.patrolBoats, state.elapsed, dt, reducedMotion);
    },
    dispose() {
      oceanNormalMap.dispose();
    },
  };
}
