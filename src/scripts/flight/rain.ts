/** Rain streaks in a box that travels with the camera. They slant with the wind and with how fast the jet flies. */

import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial, Vector3 } from "three";

const DROPS = 2600;

export interface Rain {
  lines: LineSegments<BufferGeometry, ShaderMaterial>;
  set(mmPerHour: number, windX: number, windZ: number): void;
  update(dt: number, velocity: Vector3): void;
}

export function createRain(): Rain {
  const drops = Float32Array.from({ length: DROPS * 3 }, Math.random);
  const geometry = new BufferGeometry();
  // Each streak is a line whose two ends share one random spot; aEnd says which end this is.
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from({ length: DROPS * 6 }, (_, i) => drops[((i / 6) | 0) * 3 + (i % 3)]), 3));
  geometry.setAttribute("aEnd", new BufferAttribute(Float32Array.from({ length: DROPS * 2 }, (_, i) => i % 2), 1));
  const fall = new Vector3();
  const moved = new Vector3();
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMoved: { value: moved }, uStreak: { value: new Vector3() }, uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aEnd;
      uniform vec3 uMoved, uStreak;
      varying float vFade;
      const float BOX = 46.0;
      void main() {
        vec3 p = mod(position * BOX + uMoved - cameraPosition, BOX) - BOX * 0.5;
        vFade = smoothstep(BOX * 0.5, 6.0, length(p)) * smoothstep(1.5, 5.0, length(p));
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p + uStreak * aEnd, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying float vFade;
      void main() { gl_FragColor = vec4(0.78, 0.84, 0.9, 0.34 * uAmount * vFade); }`,
  });

  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = 10;
  lines.visible = false;
  return {
    lines,
    set(mm, windX, windZ) {
      lines.visible = mm > 0.05;
      material.uniforms.uAmount.value = Math.min(1, 0.35 + mm / 6);
      fall.set(windX, -9, windZ);
      geometry.setDrawRange(0, Math.round(DROPS * Math.min(1, 0.3 + mm / 8)) * 2);
    },
    update(dt, velocity) {
      moved.addScaledVector(fall, dt);
      material.uniforms.uStreak.value.copy(fall).sub(velocity).multiplyScalar(0.022).clampLength(0.1, 5);
    },
  };
}
