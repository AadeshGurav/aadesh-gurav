/**
 * Shade the hills throw on the land for the current sun, and how much open sky each spot sees. Drawn once per sun
 * position by walking the height map, so valleys and slopes read as deep instead of flat.
 */

import { GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGFormat, ShaderMaterial, WebGLRenderTarget, type IUniform, type WebGLRenderer } from "three";

export function createHills(renderer: WebGLRenderer, shared: Record<string, IUniform>, px: number) {
  const target = new WebGLRenderTarget(px, px, { format: RGFormat, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  shared.uHills.value = target.texture;
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    uniforms: { uNearHeight: shared.uNearHeight, uNearSize: shared.uNearSize, uSunDir: shared.uSunDir },
    vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      in vec2 vUv;
      out vec4 result;
      uniform sampler2D uNearHeight;
      uniform float uNearSize;
      uniform vec3 uSunDir;
      float high(vec2 uv) { return textureLod(uNearHeight, uv, 0.0).r; }
      void main() {
        float here = high(vUv);
        vec2 way = normalize(uSunDir.xz) / uNearSize;
        float climb = uSunDir.y / length(uSunDir.xz);
        float sun = 1.0;
        for (float d = 14.0; d < 2600.0; d *= 1.11) {
          float over = here + 0.8 + climb * d - high(vUv + way * d);
          sun = min(sun, 0.5 + over / (0.035 * d + 1.5)); // edges soften with distance
        }
        float closed = 0.0;
        for (int i = 0; i < 12; i++) {
          vec2 dir = vec2(cos(float(i) * 0.5236), sin(float(i) * 0.5236));
          float rise = 0.0;
          for (float d = 24.0; d < 900.0; d *= 1.7) rise = max(rise, (high(vUv + dir * d / uNearSize) - here) / d);
          closed += rise / sqrt(1.0 + rise * rise);
        }
        result = vec4(smoothstep(0.0, 1.0, sun), 1.0 - closed / 12.0, 0.0, 1.0);
      }`,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), material);
  sheet.frustumCulled = false;
  const camera = new OrthographicCamera();
  return {
    update() {
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(sheet, camera);
      renderer.setRenderTarget(before);
    },
    dispose() {
      sheet.geometry.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
