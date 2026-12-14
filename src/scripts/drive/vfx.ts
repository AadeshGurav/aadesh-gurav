/**
 * Effekseer-inspired additive GLSL volumetric VFX system:
 * 1. Turbulent plasma afterburner cones with Mach shock diamonds
 * 2. Expanding Mach shockwave rings on boost/barrel-roll
 * 3. Dual 3D wingtip triangle-strip ribbon trails
 * 4. GPU Points particle pool for sea-spray mist & sky-ring/buoy bursts
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  Points,
  Quaternion,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import type { AircraftState, FlightStepEvents } from "./types.ts";
import {
  PARTICLE_FRAG,
  PARTICLE_VERT,
  PLUME_FRAG,
  PLUME_VERT,
  RIBBON_FRAG,
  RIBBON_VERT,
  SHOCK_FRAG,
  SHOCK_VERT,
} from "./vfx-shaders.ts";

export interface VolumetricVfxRig {
  afterburnerGroup: Group;
  worldGroup: Group;
  emitBurst(x: number, y: number, z: number, warm?: boolean): void;
  update(
    root: Group,
    state: AircraftState,
    elapsed: number,
    dt: number,
    reducedMotion: boolean,
    events?: Partial<FlightStepEvents>,
  ): void;
  dispose(): void;
}

const RIBBON_SEGMENTS = 30;
const SHOCKWAVE_POOL = 5;
const PARTICLE_COUNT = 220;

interface RibbonBuffer {
  mesh: Mesh;
  mat: ShaderMaterial;
  positions: Float32Array;
  posAttr: BufferAttribute;
  history: Vector3[];
  initialized: boolean;
}

function createRibbon(colors: ThreeDriveColors): RibbonBuffer {
  const verts = RIBBON_SEGMENTS * 2;
  const positions = new Float32Array(verts * 3);
  const uvs = new Float32Array(verts * 2);
  const edges = new Float32Array(verts);
  const indices: number[] = [];

  for (let i = 0; i < RIBBON_SEGMENTS; i++) {
    const u = i / (RIBBON_SEGMENTS - 1);
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
    edges[i * 2] = 0;
    edges[i * 2 + 1] = 1;
    if (i < RIBBON_SEGMENTS - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new BufferGeometry();
  const posAttr = new BufferAttribute(positions, 3);
  geo.setAttribute("position", posAttr);
  geo.setAttribute("uv", new BufferAttribute(uvs, 2));
  geo.setAttribute("aEdge", new BufferAttribute(edges, 1));
  geo.setIndex(indices);

  const mat = new ShaderMaterial({
    uniforms: { uOpacity: { value: 0.45 }, uColor: { value: colors.creamLine } },
    vertexShader: RIBBON_VERT,
    fragmentShader: RIBBON_FRAG,
    transparent: true,
    side: DoubleSide,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, mat, positions, posAttr, history: Array.from({ length: RIBBON_SEGMENTS }, () => new Vector3()), initialized: false };
}

export function createVolumetricVfx(colors: ThreeDriveColors, pixelRatio = 1): VolumetricVfxRig {
  const afterburnerGroup = new Group();
  const worldGroup = new Group();

  const plumeGeo = new ConeGeometry(0.16, 1.35, 16, 10, true);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, 0.68);
  const plumeMat = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uThrottle: { value: 0.5 }, uBoost: { value: 0 }, uCore: { value: colors.ink }, uOuter: { value: colors.lateriteGlow } },
    vertexShader: PLUME_VERT,
    fragmentShader: PLUME_FRAG,
    transparent: true,
    side: DoubleSide,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const plumes = [-1, 1].map((side) => {
    const plume = new Mesh(plumeGeo, plumeMat);
    plume.position.set(side * 0.23, 0.02, 1.56);
    afterburnerGroup.add(plume);
    return plume;
  });

  const shockGeo = new TorusGeometry(1.0, 0.09, 8, 32);
  const shockwaves = Array.from({ length: SHOCKWAVE_POOL }, () => {
    const mat = new ShaderMaterial({
      uniforms: { uLife: { value: 1 }, uTime: { value: 0 }, uColor: { value: colors.lateriteGlow } },
      vertexShader: SHOCK_VERT,
      fragmentShader: SHOCK_FRAG,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new Mesh(shockGeo, mat);
    mesh.visible = false;
    worldGroup.add(mesh);
    return { mesh, mat, life: 1 };
  });
  let shockCursor = 0;

  const leftRibbon = createRibbon(colors);
  const rightRibbon = createRibbon(colors);
  worldGroup.add(leftRibbon.mesh, rightRibbon.mesh);

  const pPos = new Float32Array(PARTICLE_COUNT * 3);
  const pVel = new Float32Array(PARTICLE_COUNT * 3);
  const pLife = new Float32Array(PARTICLE_COUNT).fill(1);
  const pTone = new Float32Array(PARTICLE_COUNT);
  const pSize = new Float32Array(PARTICLE_COUNT);
  const pGeo = new BufferGeometry();
  const posAttr = new BufferAttribute(pPos, 3);
  const lifeAttr = new BufferAttribute(pLife, 1);
  const toneAttr = new BufferAttribute(pTone, 1);
  const sizeAttr = new BufferAttribute(pSize, 1);
  pGeo.setAttribute("position", posAttr);
  pGeo.setAttribute("aLife", lifeAttr);
  pGeo.setAttribute("aTone", toneAttr);
  pGeo.setAttribute("aSize", sizeAttr);
  const pMat = new ShaderMaterial({
    uniforms: { uPixelRatio: { value: pixelRatio }, uSpray: { value: colors.creamLine }, uLaterite: { value: colors.lateriteGlow }, uGold: { value: colors.ink } },
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const points = new Points(pGeo, pMat);
  points.frustumCulled = false;
  worldGroup.add(points);

  let pCursor = 0;
  const worldQuat = new Quaternion();
  const upVec = new Vector3();
  const wingLeftLocal = new Vector3(-1.96, 0.02, 0.98);
  const wingRightLocal = new Vector3(1.96, 0.02, 0.98);
  const tmpTip = new Vector3();

  const spawnParticle = (x: number, y: number, z: number, vx: number, vy: number, vz: number, tone: number, size: number) => {
    const i = pCursor;
    pCursor = (pCursor + 1) % PARTICLE_COUNT;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
    pLife[i] = 0; pTone[i] = tone; pSize[i] = size;
  };

  const emitBurst = (x: number, y: number, z: number, warm = true) => {
    for (let k = 0; k < 28; k++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const spd = 7 + Math.random() * 14;
      spawnParticle(x, y, z, Math.cos(theta) * Math.cos(phi) * spd, Math.sin(phi) * spd + 3, Math.sin(theta) * Math.cos(phi) * spd, warm ? 1 : 0, 1.2 + Math.random() * 1.6);
    }
  };

  const updateRibbon = (rb: RibbonBuffer, tipLocal: Vector3, rootPos: Vector3, width: number, opacity: number) => {
    tmpTip.copy(tipLocal).applyQuaternion(worldQuat).add(rootPos);
    if (!rb.initialized || tmpTip.distanceToSquared(rb.history[RIBBON_SEGMENTS - 1]) > 144) {
      for (const h of rb.history) h.copy(tmpTip);
      rb.initialized = true;
    } else {
      for (let i = 0; i < RIBBON_SEGMENTS - 1; i++) rb.history[i].copy(rb.history[i + 1]);
      rb.history[RIBBON_SEGMENTS - 1].copy(tmpTip);
    }
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      const p = rb.history[i];
      const w = width * (0.2 + 0.8 * (i / (RIBBON_SEGMENTS - 1)));
      const b = i * 6;
      rb.positions[b] = p.x - upVec.x * w; rb.positions[b + 1] = p.y - upVec.y * w; rb.positions[b + 2] = p.z - upVec.z * w;
      rb.positions[b + 3] = p.x + upVec.x * w; rb.positions[b + 4] = p.y + upVec.y * w; rb.positions[b + 5] = p.z + upVec.z * w;
    }
    rb.posAttr.needsUpdate = true;
    rb.mat.uniforms.uOpacity.value = opacity;
  };

  return {
    afterburnerGroup,
    worldGroup,
    emitBurst,
    update(root, state, elapsed, dt, reducedMotion, events) {
      const throttle = Math.min(1, Math.max(0.15, (state.speed - 14) / 42));
      plumeMat.uniforms.uTime.value = elapsed;
      plumeMat.uniforms.uThrottle.value = state.airbraking ? 0.12 : throttle;
      plumeMat.uniforms.uBoost.value = state.isBoosting ? 1 : 0;
      const coneLen = state.isBoosting ? 1.55 : state.airbraking ? 0.35 : 0.65 + throttle * 0.6;
      const coneRad = state.isBoosting ? 1.25 : 0.88;
      for (const p of plumes) p.scale.set(coneRad, coneRad, coneLen);

      if (reducedMotion) { worldGroup.visible = false; return; }
      worldGroup.visible = true;
      worldQuat.copy(root.quaternion);
      upVec.set(0, 1, 0).applyQuaternion(worldQuat);

      if (events?.boostIgnited || events?.barrelRollStarted) {
        const sw = shockwaves[shockCursor];
        shockCursor = (shockCursor + 1) % SHOCKWAVE_POOL;
        sw.life = 0;
        sw.mesh.position.copy(root.position);
        sw.mesh.quaternion.copy(worldQuat);
        sw.mesh.visible = true;
      }
      for (const sw of shockwaves) {
        if (sw.life >= 1) { sw.mesh.visible = false; continue; }
        sw.life = Math.min(1, sw.life + dt * 1.85);
        sw.mesh.scale.setScalar(0.9 + sw.life * 6.8);
        sw.mat.uniforms.uLife.value = sw.life;
        sw.mat.uniforms.uTime.value = elapsed;
      }

      const highG = Math.abs(state.roll) > 0.38 || state.barrelRollTimer > 0 || state.isBoosting;
      updateRibbon(leftRibbon, wingLeftLocal, root.position, highG ? 0.16 : 0.085, state.isBoosting ? 0.72 : highG ? 0.56 : 0.28);
      updateRibbon(rightRibbon, wingRightLocal, root.position, highG ? 0.16 : 0.085, state.isBoosting ? 0.72 : highG ? 0.56 : 0.28);

      if (state.seaSkimming) {
        for (let s = 0; s < 3; s++) {
          spawnParticle(
            state.x + (Math.random() - 0.5) * 4.5, Math.max(0.25, state.y - 1.4), state.z + (Math.random() - 0.5) * 4.5,
            (Math.random() - 0.5) * 4 - state.vx * 0.15, 2.5 + Math.random() * 3.5, (Math.random() - 0.5) * 4 - state.vz * 0.15,
            0, 1.1 + Math.random() * 0.9,
          );
        }
      }
      if (events?.ringClearedId || events?.buoyClippedId) emitBurst(state.x, state.y, state.z, true);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (pLife[i] >= 1) continue;
        pLife[i] = Math.min(1, pLife[i] + dt * (pTone[i] > 0.5 ? 1.4 : 1.7));
        pPos[i * 3] += pVel[i * 3] * dt;
        pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
        pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        pVel[i * 3 + 1] -= 4.2 * dt;
      }
      posAttr.needsUpdate = lifeAttr.needsUpdate = toneAttr.needsUpdate = sizeAttr.needsUpdate = true;
    },
    dispose() {
      for (const g of [plumeGeo, shockGeo, leftRibbon.mesh.geometry, rightRibbon.mesh.geometry, pGeo]) g.dispose();
      for (const m of [plumeMat, leftRibbon.mat, rightRibbon.mat, pMat, ...shockwaves.map((s) => s.mat)]) m.dispose();
    },
  };
}
