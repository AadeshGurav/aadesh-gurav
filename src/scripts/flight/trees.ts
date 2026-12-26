/**
 * Tree crowns on a grid that follows the camera. The satellite photo decides where they grow, so forest stands
 * where forest is, and the grid keeps the count fixed however far you fly.
 */

import { GLSL3, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, type IUniform } from "three";
import { EDGE_BLEND } from "./map-data.ts";
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL } from "./land-shader.ts";

export function createTrees(uniforms: Record<string, IUniform>, across: number, spacing: number): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const crown = new IcosahedronGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", crown.getAttribute("position"));
  const cells = new Float32Array(across * across * 2);
  for (let i = 0; i < across * across; i++) cells.set([(i % across) - across / 2, Math.floor(i / across) - across / 2], i * 2);
  geometry.setAttribute("aCell", new InstancedBufferAttribute(cells, 2));
  geometry.instanceCount = across * across;

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: { ...uniforms, uSpacing: { value: spacing }, uReach: { value: (across / 2 - 1) * spacing } },
    defines: { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1) },
    vertexShader: /* glsl */ `
      in vec2 aCell;
      uniform float uSpacing, uReach;
      uniform sampler2D uNearPhoto, uShore;
      uniform vec4 uRunway;
      uniform vec2 uRunwaySize;
      ${GROUND_GLSL}
      ${AIR_GLSL}
      ${CLOUD_GLSL}
      out vec3 vColor, vLocal;
      out float vFace, vNear;
      void main() {
        vec2 cell = floor(uEye.xz / uSpacing) + aCell;
        float r1 = hash(cell), r2 = hash(cell + 71.3), r3 = hash(cell - 37.7);
        vec2 at = (cell + 0.5 + (vec2(r1, r2) - 0.5) * 0.9) * uSpacing;
        vec2 uv = at / uNearSize + 0.5;
        vec3 photo = textureLod(uNearPhoto, uv, 0.0).rgb;
        float green = smoothstep(0.004, 0.035, photo.g - photo.r);
        vec2 d = at - uRunway.xy;
        float along = dot(d, uRunway.zw), across_ = abs(dot(d, vec2(-uRunway.w, uRunway.z)));
        float clearStrip = step(-250.0, along) * step(along, uRunwaySize.x + 250.0) * step(across_, 90.0);
        float grows = step(r3, green * 0.92) * step(0.53, textureLod(uShore, uv, 0.0).r) * (1.0 - clearStrip) * step(abs(at.x), uNearSize * 0.5 - 800.0) * step(abs(at.y), uNearSize * 0.5 - 800.0);
        float dist = length(at - uEye.xz);
        float size = grows * mix(1.9, 4.6, r2 * r2) * (1.0 - smoothstep(uReach * 0.72, uReach, dist));
        vec3 bump = position * (0.74 + 0.5 * hash(position.xy * 7.0 + cell));
        vec3 p = vec3(at.x, groundAt(at) + size * 0.62, at.y) + bump * vec3(size, size * 0.85, size);
        vec3 n = normalize(position * vec3(1.0, 1.25, 1.0));
        vec3 leaf = mix(photo, vec3(0.055, 0.115, 0.03), 0.45) * (0.75 + 0.6 * r1);
        float lit = max(dot(n, uSunDir), 0.0) * 0.8 + 0.12;
        vec3 color = leaf * (uSunColor * lit * cloudShade(at) * 0.6 + skyAt(vec3(0.0, 1.0, 0.0), 6.0) * (0.55 + 0.45 * n.y));
        color *= 0.5 + 0.5 * smoothstep(-0.9, 0.4, position.y);
        vLocal = position * size + vec3(cell, 0.0).xzy;
        vFace = dot(n, normalize(cameraPosition - p));
        vNear = 1.0 - smoothstep(120.0, 420.0, dist);
        vColor = throughAir(color, p - cameraPosition);
        gl_Position = size > 0.05 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 0.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec3 vColor, vLocal;
      in float vFace, vNear;
      out vec4 outColor;
      float hash(vec3 q) { q = fract(q * 0.1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
      float leaves(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + 1.0), f.x), f.y), f.z);
      }
      #define gl_FragColor outColor
      void main() {
        // Clumps of leaves break up both the shading and the outline.
        float leaf = leaves(vLocal * 1.3) * 0.6 + leaves(vLocal * 3.7) * 0.4;
        if (vFace < (leaf - 0.32) * 0.95) discard;
        outColor = vec4(vColor * mix(1.0, 0.35 + 1.3 * leaf, 0.35 + 0.65 * vNear), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  crown.dispose();
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
