/**
 * Trees around the camera, two triangles each: a picture of the real tree, taken from the side nearest to the one
 * you see it from (tools/ratnagiri-map/trees.html). They light up and turn as you pass, like the full model would.
 */

import { GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from "three";
import { photoTexture, type LandQuality } from "./land.ts";
import { AIR_GLSL, CLOUD_GLSL, GROUND_GLSL, TREE_GLSL } from "./land-shader.ts";
import { EDGE_BLEND, type MapData } from "./map-data.ts";

export function createTrees(map: MapData, shared: Record<string, IUniform>, quality: LandQuality): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const across = quality.treesAcross;
  const card = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", card.getAttribute("position"));
  geometry.setIndex(card.getIndex());
  const cells = new Float32Array(across * across * 2);
  for (let i = 0; i < across * across; i++) cells.set([(i % across) - across / 2, Math.floor(i / across) - across / 2], i * 2);
  geometry.setAttribute("aCell", new InstancedBufferAttribute(cells, 2));
  geometry.instanceCount = across * across;

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    alphaToCoverage: true,
    uniforms: {
      ...shared,
      uTrees: { value: photoTexture(map.trees, quality.anisotropy) },
      uFacing: { value: photoTexture(map.treesFacing, 1, false) },
    },
    defines: { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1) },
    vertexShader: /* glsl */ `
      in vec2 aCell;
      ${GROUND_GLSL}
      ${AIR_GLSL}
      ${CLOUD_GLSL}
      ${TREE_GLSL}
      // Half the picture's width for a tree 1 tall, as in trees.html.
      const float REACH[5] = float[5](0.74, 0.7, 0.6, 0.6, 0.7);
      uniform float uClose;
      out vec2 vA, vB;
      out float vBlend, vFull, vGlow;
      out vec2 vTurn;
      flat out vec3 vTint;
      out vec3 vSun, vSky, vAir, vClear;
      void main() {
        vec2 cell = floor(uEye.xz / uSpacing) + aCell;
        vec4 tree = treeAt(cell);
        float dist = length(tree.xy - uEye.xz);
        float tall = tree.z * (1.0 - smoothstep(uReach * 0.85, uReach, dist));
        gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
        // Full trees from grove.ts stand here instead when you are close.
        vFull = uClose > 0.0 ? smoothstep(0.84, 0.95, dist / uClose) : 1.0;
        if (tall < 0.05 || vFull <= 0.0) return;

        float r1 = hash(cell + 5.7), r2 = hash(cell + 27.1);
        int kind = int(tree.w + 0.5);
        vec3 centre = vec3(tree.x, groundAt(tree.xy) + tall * 0.5 - 0.15, tree.y);
        vec3 back = normalize(cameraPosition - centre);
        vec3 right = normalize(vec3(back.z, 0.0, -back.x) + vec3(1e-5, 0.0, 0.0));
        vec3 up = cross(back, right);
        vec3 p = centre + (right * position.x * (kind == 4 ? 0.8 : 1.0) + up * position.y) * REACH[kind] * tall;
        p += back * min(tall * 0.35, length(cameraPosition - centre) * 0.3); // keeps the lower edge out of a hillside

        float yaw = r1 * 6.2832;
        float side = fract((atan(back.x, back.z) - yaw) / 6.2832) * 8.0;
        float rise = degrees(asin(clamp(back.y, -1.0, 1.0))) + (r2 - 0.5) * 12.0;
        float row = float(kind == 4 ? 1 : kind) * 3.0 // suru borrows the badam's picture, slimmer and greyer
           + step(22.0, rise) + step(58.0, rise);
        vec2 q = vec2(position.x, -position.y) * 0.5 + 0.5;
        vA = (vec2(floor(side), row) + q) / vec2(8.0, 12.0);
        vB = (vec2(mod(floor(side) + 1.0, 8.0), row) + q) / vec2(8.0, 12.0);
        vBlend = smoothstep(0.3, 0.7, fract(side));
        vTurn = vec2(cos(yaw), sin(yaw));

        // Mango and cashew are a deeper green than the scanned trees; every tree differs a little.
        vTint = (kind == 4 ? vec3(0.62, 0.86, 0.72) : kind < 2 ? vec3(0.8, 1.12, 0.78) : vec3(1.0)) * mix(0.8, 1.35, r2) * vec3(mix(0.9, 1.18, r1), 1.0, 0.95);
        vSun = uSunColor * cloudShade(tree.xy) * 0.6;
        vGlow = pow(max(0.5 - 0.5 * dot(back, uSunDir), 0.0), 3.0) * 0.45; // sunlight coming through the crown
        vSky = skyLight(vec3(0.0, 1.0, 0.0), 6.0);
        vAir = throughAir(vec3(0.0), p - cameraPosition);
        vClear = throughAir(vec3(1.0), p - cameraPosition) - vAir;
        gl_Position = projectionMatrix * viewMatrix * vec4(p - vec3(0.0, earthDrop(tree.xy), 0.0), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D uTrees, uFacing;
      uniform vec3 uSunDir;
      in vec2 vA, vB;
      in float vBlend, vFull, vGlow;
      in vec2 vTurn;
      flat in vec3 vTint;
      in vec3 vSun, vSky, vAir, vClear;
      out vec4 outColor;
      #define gl_FragColor outColor
      void main() {
        vec4 leaf = mix(texture(uTrees, vA), texture(uTrees, vB), vBlend);
        // Smaller copies of a picture thin out the leaves, so far trees need a lower bar to stay full.
        vec2 px = fwidth(vA) * vec2(1024.0, 1536.0);
        float edge = 0.5 / (1.0 + 0.3 * max(log2(max(px.x, px.y)), 0.0));
        float solid = (leaf.a - edge) / max(fwidth(leaf.a), 0.08) + 0.5;
        if (solid < 0.05) discard;
        vec3 n = mix(texture(uFacing, vA).rgb, texture(uFacing, vB).rgb, vBlend) * 2.0 - 1.0;
        n = normalize(vec3(n.x * vTurn.x + n.z * vTurn.y, n.y, n.z * vTurn.x - n.x * vTurn.y));
        float sun = dot(n, uSunDir);
        float lit = max(sun, 0.0) + 0.16 * max(0.35 - sun, 0.0); // a little light comes through the leaves
        leaf.rgb = mix(vec3(dot(leaf.rgb, vec3(0.3, 0.6, 0.1))), leaf.rgb, 0.8) * vec3(0.92, 0.94, 1.0);
        vec3 color = leaf.rgb * vTint * (vSun * (lit + vec3(0.5, 0.6, 0.16) * vGlow) + vSky * (0.5 + 0.5 * n.y));
        outColor = vec4(color * vClear + vAir, clamp(solid, 0.0, 1.0) * vFull);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  card.dispose();
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
