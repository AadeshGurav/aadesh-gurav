/**
 * World-space dual wingtip contrail and afterburner ember particle trail
 * for the Konkan Twin-Tail Interceptor.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import type { AircraftState } from "./types.ts";

export interface AircraftTrailRig {
  points: Points;
  update(root: Group, state: AircraftState, dt: number, reducedMotion: boolean): void;
}

const PARTICLE_COUNT = 180;

const TRAIL_VERT = /* glsl */ `
  attribute float aLife, aTone, aSize;
  uniform float uPixelRatio;
  varying float vLife, vTone;
  void main() {
    vLife = aLife;
    vTone = aTone;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = max(0.0, 1.0 - aLife);
    gl_PointSize = clamp(aSize * fade * uPixelRatio * (48.0 / max(-mv.z, 2.0)), 1.0, 24.0 * uPixelRatio);
  }`;

const TRAIL_FRAG = /* glsl */ `
  uniform vec3 uCream, uLaterite, uInk;
  varying float vLife, vTone;
  void main() {
    if (vLife >= 1.0) discard;
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float soft = exp(-d * d * 3.6);
    float fade = 1.0 - vLife;
    vec3 col = vTone > 0.5 ? mix(uInk, uLaterite, smoothstep(0.0, 0.55, vLife)) : uCream;
    float alpha = soft * fade * (vTone > 0.5 ? 0.85 : 0.42);
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createAircraftTrail(colors: ThreeDriveColors, pixelRatio: number): AircraftTrailRig {
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const lives = new Float32Array(PARTICLE_COUNT);
  const tones = new Float32Array(PARTICLE_COUNT);
  const sizes = new Float32Array(PARTICLE_COUNT);
  const velocities = new Float32Array(PARTICLE_COUNT * 3);
  lives.fill(1);

  const geo = new BufferGeometry();
  const posAttr = new BufferAttribute(positions, 3);
  const lifeAttr = new BufferAttribute(lives, 1);
  const toneAttr = new BufferAttribute(tones, 1);
  const sizeAttr = new BufferAttribute(sizes, 1);
  geo.setAttribute("position", posAttr);
  geo.setAttribute("aLife", lifeAttr);
  geo.setAttribute("aTone", toneAttr);
  geo.setAttribute("aSize", sizeAttr);

  const mat = new ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: pixelRatio },
      uCream: { value: colors.creamLine },
      uLaterite: { value: colors.lateriteGlow },
      uInk: { value: colors.ink },
    },
    vertexShader: TRAIL_VERT,
    fragmentShader: TRAIL_FRAG,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const points = new Points(geo, mat);
  points.frustumCulled = false;

  let cursor = 0;
  const worldPos = new Vector3();
  const worldQuat = new Quaternion();
  const wingLeftLocal = new Vector3(-1.95, 0.02, 0.98);
  const wingRightLocal = new Vector3(1.95, 0.02, 0.98);
  const jetLeftLocal = new Vector3(-0.23, 0.02, 1.68);
  const jetRightLocal = new Vector3(0.23, 0.02, 1.68);
  const backDir = new Vector3();

  const spawn = (
    rootPos: Vector3,
    localOffset: Vector3,
    tone: number,
    size: number,
    jitter: number,
    exhaustSpeed: number,
  ) => {
    const i = cursor;
    cursor = (cursor + 1) % PARTICLE_COUNT;
    worldPos.copy(localOffset).applyQuaternion(worldQuat).add(rootPos);
    positions[i * 3] = worldPos.x + (Math.random() - 0.5) * jitter;
    positions[i * 3 + 1] = worldPos.y + (Math.random() - 0.5) * jitter;
    positions[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * jitter;
    velocities[i * 3] = backDir.x * exhaustSpeed + (Math.random() - 0.5) * 0.6;
    velocities[i * 3 + 1] = backDir.y * exhaustSpeed + (Math.random() - 0.5) * 0.6;
    velocities[i * 3 + 2] = backDir.z * exhaustSpeed + (Math.random() - 0.5) * 0.6;
    lives[i] = 0;
    tones[i] = tone;
    sizes[i] = size;
  };

  return {
    points,
    update(root: Group, state: AircraftState, dt: number, reducedMotion: boolean) {
      if (reducedMotion) {
        points.visible = false;
        return;
      }
      points.visible = true;
      worldQuat.copy(root.quaternion);
      backDir.set(0, 0, 1).applyQuaternion(worldQuat);

      const highTurn = Math.abs(state.roll) > 0.45 || state.barrelRollTimer > 0;
      const contrailSize = highTurn || state.isBoosting ? 0.95 : 0.62;
      spawn(root.position, wingLeftLocal, 0, contrailSize, 0.04, 1.5);
      spawn(root.position, wingRightLocal, 0, contrailSize, 0.04, 1.5);

      const bursts = state.isBoosting ? 2 : 1;
      for (let b = 0; b < bursts; b++) {
        spawn(root.position, jetLeftLocal, 1, state.isBoosting ? 1.65 : 1.05, 0.09, state.isBoosting ? 9 : 4.5);
        spawn(root.position, jetRightLocal, 1, state.isBoosting ? 1.65 : 1.05, 0.09, state.isBoosting ? 9 : 4.5);
      }

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (lives[i] >= 1) continue;
        const decay = tones[i] > 0.5 ? (state.isBoosting ? 2.4 : 3.2) : 1.15;
        lives[i] = Math.min(1, lives[i] + dt * decay);
        positions[i * 3] += velocities[i * 3] * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      }

      posAttr.needsUpdate = true;
      lifeAttr.needsUpdate = true;
      toneAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;
    },
  };
}
