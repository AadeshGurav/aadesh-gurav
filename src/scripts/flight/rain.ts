/** Streaks in a box that travels with the camera: rain, slanting with wind and speed, and specks of air rushing by. */

import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial, Vector3 } from "three";

const DROPS = 2600;
const SPECKS = 420;

export interface Rain {
  lines: LineSegments<BufferGeometry, ShaderMaterial>;
  set(mmPerHour: number, windX: number, windZ: number): void;
  update(dt: number, velocity: Vector3): void;
}

function streaks(count: number, box: number, rgb: string) {
  const drops = Float32Array.from({ length: count * 3 }, Math.random);
  const geometry = new BufferGeometry();
  // Each streak is a line whose two ends share one random spot; aEnd says which end this is.
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from({ length: count * 6 }, (_, i) => drops[((i / 6) | 0) * 3 + (i % 3)]), 3));
  geometry.setAttribute("aEnd", new BufferAttribute(Float32Array.from({ length: count * 2 }, (_, i) => i % 2), 1));
  const moved = new Vector3();
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMoved: { value: moved }, uStreak: { value: new Vector3() }, uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aEnd;
      uniform vec3 uMoved, uStreak;
      varying float vFade;
      const float BOX = ${box.toFixed(1)};
      void main() {
        vec3 p = mod(position * BOX + uMoved - cameraPosition, BOX) - BOX * 0.5;
        vFade = (1.0 - smoothstep(6.0, BOX * 0.5, length(p))) * smoothstep(1.5, 5.0, length(p));
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p + uStreak * aEnd, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying float vFade;
      void main() { gl_FragColor = vec4(${rgb}, uAmount * vFade); }`,
  });

  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 10;
  lines.visible = false;
  return { lines, geometry, moved, uniforms: material.uniforms };
}

export function createRain(): Rain {
  const { lines, geometry, moved, uniforms } = streaks(DROPS, 46, "0.78, 0.84, 0.9");
  const fall = new Vector3();
  return {
    lines,
    set(mm, windX, windZ) {
      lines.visible = mm > 0.05;
      uniforms.uAmount.value = Math.min(1, 0.35 + mm / 6) * 0.34;
      fall.set(windX, -9, windZ);
      geometry.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.3 + mm / 8)) * 2);
    },
    update(dt, velocity) {
      moved.addScaledVector(fall, dt);
      uniforms.uStreak.value.copy(fall).sub(velocity).multiplyScalar(0.022).clampLength(0.1, 5);
    },
  };
}

/** Faint specks that stand still in the air, so they only show, and stretch, when you tear past them. */
export function createRushingAir() {
  const { lines, uniforms } = streaks(SPECKS, 90, "0.95, 0.97, 1.0");
  return {
    lines,
    update(velocity: Vector3, speed: number, afterburner: number) {
      const rush = Math.max(0, Math.min(1, (speed - 190) / 200));
      uniforms.uAmount.value = rush * (0.08 + 0.1 * afterburner);
      lines.visible = rush > 0.01;
      uniforms.uStreak.value.copy(velocity).multiplyScalar(-(0.006 + 0.008 * afterburner));
    },
  };
}
