/**
 * The burning gas behind the engine. Each pixel looks through the plume and adds up the light along the way, so it is
 * see-through at the edges, hot in the middle, and shows the standing shock diamonds a real afterburner makes.
 */

import { AdditiveBlending, BackSide, CanvasTexture, Color, CustomBlending, CylinderGeometry, Group, Mesh, OneFactor, OneMinusSrcAlphaFactor, PointLight, ShaderMaterial, Sprite, SpriteMaterial } from "three";

const LONGEST = 11;

function halo(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  const glow = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, light] of [[0, 0.9], [0.12, 0.42], [0.35, 0.12], [0.7, 0.025], [1, 0]]) glow.addColorStop(at, `rgba(255,255,255,${light})`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

export function createFlame(lite: boolean) {
  const group = new Group();
  const material = new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    // The gas also hides a little of what is behind it, so it keeps its orange against bright sea and sky.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    defines: { STEPS: lite ? 14 : 26, LONGEST: LONGEST.toFixed(1) },
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uLength: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vAt, vEye;
      void main() {
        vAt = position;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt, vEye;
      uniform float uTime, uPower, uLength;
      float hash(vec3 q) { q = fract(q * 0.1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + 1.0), f.x), f.y), f.z);
      }
      void main() {
        vec3 dir = normalize(vAt - vEye);
        float a = dot(dir.xy, dir.xy), b = dot(vEye.xy, dir.xy), c = dot(vEye.xy, vEye.xy) - 0.9;
        float root = b * b - a * c;
        if (root <= 0.0) discard;
        root = sqrt(root);
        float from = (-b - root) / max(a, 1e-5), to = (-b + root) / max(a, 1e-5);
        vec2 ends = (vec2(0.0, uLength) - vEye.z) / (abs(dir.z) < 1e-4 ? 1e-4 : dir.z);
        from = max(max(from, min(ends.x, ends.y)), 0.0);
        to = min(to, max(ends.x, ends.y));
        if (to <= from) discard;
        float stride = (to - from) / float(STEPS);
        float t = from + stride * hash(vec3(gl_FragCoord.xy, fract(uTime) * 91.0));
        vec3 light = vec3(0.0);
        for (int i = 0; i < STEPS; i++, t += stride) {
          vec3 p = vEye + dir * t;
          float z = p.z / uLength, r = length(p.xy);
          float cell = p.z / 1.12;
          float swirl = noise(vec3(p.xy * 4.2, p.z * 1.3 - uTime * 41.0)) * 0.65 + noise(vec3(p.xy * 9.0, p.z * 2.9 - uTime * 67.0)) * 0.35;
          // The jet of gas squeezes and swells between shocks, then frays and widens as it slows.
          float wide = 0.36 + 0.16 * z - 0.05 * cos(cell * 6.2832) * exp(-cell * 0.4);
          float ragged = r + (swirl - 0.5) * (0.12 + 0.5 * z);
          float gas = exp(-pow(max(ragged, 0.0) / wide, 2.0) * 2.4) * pow(max(1.0 - z, 0.0), 1.7); // a power of less than 0 is no number, and glows white
          vec3 tone = mix(vec3(0.36, 0.42, 1.0), vec3(1.0, 0.42, 0.16), smoothstep(0.02, 0.3, z + (0.5 - r) * 0.25));
          tone = mix(tone, vec3(0.85, 0.2, 0.07), smoothstep(0.45, 1.0, z));
          light += tone * gas * (0.55 + 0.9 * swirl) * 0.85;
          float along = abs(fract(cell - 0.12) - 0.5) * 2.0;
          float gem = smoothstep(1.0, 0.0, along / 0.62 + r / (0.3 * (1.0 - 0.6 * z))) * exp(-cell * 0.3);
          light += mix(vec3(1.0, 0.72, 0.5), vec3(1.0, 0.93, 0.86), gem) * gem * gem * 4.2;
        }
        light *= stride * uPower;
        gl_FragColor = vec4(light * 0.8, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.a = clamp(1.0 - exp(-dot(light, vec3(0.4))), 0.0, 0.9);
      }`,
  });
  const plume = new Mesh(new CylinderGeometry(0.95, 0.95, LONGEST, 20, 1).translate(0, LONGEST / 2, 0).rotateX(Math.PI / 2), material);
  const glow = new Sprite(new SpriteMaterial({ map: halo(), color: 0xff8a4d, blending: AdditiveBlending, transparent: true, depthWrite: false }));
  glow.position.z = 0.5;
  const lamp = new PointLight(0xff8a50, 0, 9, 1.6);
  lamp.position.z = 0.9;
  group.add(plume, glow, lamp);

  let burst = 0;
  let was = 0;
  const warm = new Color(0xff8a4d);
  return {
    group,
    update(elapsed: number, dt: number, power: number) {
      // Lighting up throws out one long tongue of flame before the plume settles.
      burst = Math.max(burst * Math.exp(-4 * dt), Math.max(0, power - was) > 0.02 && power < 0.6 ? 1 : 0);
      was = power;
      group.visible = power > 0.02;
      const flicker = 0.93 + 0.07 * Math.sin(elapsed * 83) * Math.sin(elapsed * 31);
      material.uniforms.uTime.value = elapsed % 60;
      material.uniforms.uPower.value = power * flicker * (1 + burst * 0.7);
      material.uniforms.uLength.value = Math.min(LONGEST, (2 + power * 5.6 + burst * 3) * flicker);
      glow.scale.setScalar((3.4 + burst * 3) * (0.6 + 0.4 * power));
      glow.material.color.copy(warm).multiplyScalar(power * flicker * (0.7 + burst * 0.8));
      lamp.intensity = power * flicker * (26 + burst * 40);
    },
    dispose() {
      plume.geometry.dispose();
      material.dispose();
      glow.material.map?.dispose();
      glow.material.dispose();
    },
  };
}
