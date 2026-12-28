/**
 * Solid bits torn loose: roof tiles, tin sheets, bricks. Where each lands is worked out once, when it is thrown; the
 * graphics card then moves it there along the same path, so hundreds cost next to nothing.
 */

import { BoxGeometry, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, type IUniform } from "three";
import { AIR_GLSL, CLOUD_GLSL, LIGHT_GLSL } from "./land-shader.ts";

export interface Bit {
  at: readonly [number, number, number];
  move: readonly [number, number, number];
  size: readonly [number, number, number];
  tint: readonly [number, number, number];
  /** How much the air holds it back: 0.3 for a brick, over 1 for a tin sheet, which also glides. */
  drag: number;
  wait?: number;
}

/** Height above the start after `t` seconds. The shader below does the same sum. */
export const rise = (up: number, drag: number, t: number) => (up * (1 - Math.exp(-drag * t))) / drag - (4.9 / (1 + drag * 0.8)) * t * t;

export function createRubble(shared: Record<string, IUniform>, room: number) {
  const box = new BoxGeometry(1, 1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(box.getIndex());
  for (const name of ["position", "normal"]) geometry.setAttribute(name, box.getAttribute(name));
  const slots = ["aFrom", "aMove", "aLand", "aSize", "aTint"].map((name) => {
    const slot = new InstancedBufferAttribute(new Float32Array(room * 4).fill(-1e6), 4);
    geometry.setAttribute(name, slot);
    return slot;
  });
  geometry.instanceCount = room;
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: shared,
    vertexShader: /* glsl */ `
      in vec4 aFrom; // where, and when
      in vec4 aMove; // how fast, and drag
      in vec4 aLand; // seconds in the air, height of the ground there, speed of the bounce, when it is cleared away
      in vec4 aSize; // and a random share
      in vec4 aTint;
      uniform float uTime;
      out vec3 vPos, vNormal;
      flat out vec3 vTint;
      vec3 rolled(vec3 v, vec3 axis, float a) { return v * cos(a) + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - cos(a)); }
      void main() {
        float t = uTime - aFrom.w;
        gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
        if (t < 0.0 || t > aLand.w) return;
        float drag = aMove.w, fly = min(t, aLand.x), rest = max(t - aLand.x, 0.0), own = aSize.w;
        vec3 p = aFrom.xyz + aMove.xyz * (1.0 - exp(-drag * fly)) / drag;
        p.y -= 4.9 / (1.0 + drag * 0.8) * fly * fly;
        if (rest > 0.0) {
          p.xz += aMove.xz * exp(-drag * aLand.x) * 0.3 * (1.0 - exp(-3.0 * rest)) / 3.0; // skids on
          p.y = aLand.y + aSize.y * 0.5 + max(aLand.z * rest - 4.9 * rest * rest, 0.0);
        }
        vec3 axis = normalize(vec3(fract(own * 7.1), fract(own * 13.7) * 0.4, fract(own * 29.3)) - vec3(0.5, 0.2, 0.5) + 1e-3);
        float roll = (fly * (3.0 + own * 9.0) + own * 6.0) * (1.0 - smoothstep(0.0, 0.7, rest));
        float yaw = own * 40.0;
        vec3 q = position * aSize.xyz * (1.0 - smoothstep(aLand.w - 1.0, aLand.w, t));
        vec3 n = normal;
        q = rolled(rolled(q, vec3(0.0, 1.0, 0.0), yaw), axis, roll);
        n = rolled(rolled(n, vec3(0.0, 1.0, 0.0), yaw), axis, roll);
        vPos = p + q - cameraPosition;
        vNormal = n;
        vTint = aTint.rgb;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${AIR_GLSL}
      ${CLOUD_GLSL}
      uniform sampler2D uHills;
      uniform float uNearSize;
      ${LIGHT_GLSL}
      in vec3 vPos, vNormal;
      flat in vec3 vTint;
      out vec4 outColor;
      #define gl_FragColor outColor
      void main() {
        outColor = vec4(throughAir(lightOn(vTint, normalize(vNormal), -normalize(vPos), vPos + cameraPosition, 0.1), vPos), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  box.dispose();
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  let next = 0;
  let clock = 0;
  let until = 0;

  return {
    mesh,
    update(elapsed: number) {
      clock = elapsed;
      mesh.visible = elapsed < until;
      for (const slot of slots) slot.clearUpdateRanges();
    },
    toss({ at, move, size, tint, drag, wait = 0 }: Bit, floor: (x: number, z: number, y: number) => number, wet: (x: number, z: number) => boolean) {
      let t = 0.1;
      let x = at[0];
      let z = at[2];
      let under = 0;
      for (; t < 7; t += 0.05) {
        const gone = (1 - Math.exp(-drag * t)) / drag;
        x = at[0] + move[0] * gone;
        z = at[2] + move[2] * gone;
        const y = at[1] + rise(move[1], drag, t);
        under = floor(x, z, y);
        if (y <= under + size[1] * 0.5) break;
      }
      const hit = (rise(move[1], drag, t) - rise(move[1], drag, t - 0.02)) / -0.02;
      const life = wet(x, z) ? t : t + 9 + Math.random() * 6;
      const values = [[...at, clock + wait], [...move, drag], [t, under, Math.min(5, hit * (drag > 0.8 ? 0.12 : 0.3)), life], [...size, Math.random()], [...tint, 1]];
      slots.forEach((slot, k) => {
        (slot.array as Float32Array).set(values[k], next * 4);
        slot.addUpdateRange(next * 4, 4);
        slot.needsUpdate = true;
      });
      next = (next + 1) % room;
      until = Math.max(until, clock + wait + life);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
