/**
 * The last steps of each frame. Water mirrors the coast, hills and jet above it; bright light glows and pours past
 * whatever stands before the sun; then motion blur and the film look. Blur follows what really moved on screen, worked
 * out from depth, so houses and ground tearing past nearby streak while the horizon and jet stay sharp.
 */

import { Color, DepthTexture, FloatType, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, RGFormat, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";

/** How long the shutter stays open, in seconds. */
const SHUTTER = 1 / 80;

export function createFilm(renderer: WebGLRenderer, lite: boolean) {
  const size = renderer.getDrawingBufferSize(new Vector2());
  const target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(size.x, size.y, FloatType) });
  // A quarter-size copy of only the light: what is brighter than white, and (in alpha) how much open sky shines through.
  const light = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  // Half size: how much of the open sky each spot is hidden from by what stands right beside it (r), and its distance (g).
  const nook = new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGFormat, depthBuffer: false, minFilter: LinearFilter });
  const now = new Matrix4();
  const before = new Matrix4();
  const reversed = renderer.capabilities.reversedDepthBuffer ? 1 : 0;
  const picker = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    defines: { REVERSED: reversed },
    uniforms: { uImage: { value: target.texture }, uDepth: { value: target.depthTexture } },
    vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      in vec2 vUv;
      out vec4 result;
      uniform sampler2D uImage;
      uniform highp sampler2D uDepth;
      void main() {
        vec2 px = 1.0 / vec2(textureSize(uImage, 0));
        vec3 sum = vec3(0.0);
        float open = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 uv = vUv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * px;
          vec3 c = clamp(textureLod(uImage, uv, 0.0).rgb, 0.0, 24.0);
          if (!(c.r + c.g + c.b < 73.0)) c = vec3(0.0); // one broken pixel must not light up the whole screen
          float most = max(c.r, max(c.g, c.b));
          sum += c * smoothstep(1.1, 2.6, most);
          float z = textureLod(uDepth, uv, 0.0).r;
          #if REVERSED
          open += step(z, 0.0);
          #else
          open += step(1.0, z);
          #endif
        }
        result = vec4(sum, open) * 0.25;
      }`,
  });
  const place = /* glsl */ `
      uniform highp sampler2D uDepth;
      uniform mat4 uBack; // screen to camera-relative world
      vec3 placeAt(vec2 uv) {
        // Each depth belongs to the middle of its pixel; anything else makes flat ground look bumpy.
        vec2 fine = vec2(textureSize(uDepth, 0));
        uv = (floor(uv * fine) + 0.5) / fine;
        float z = textureLod(uDepth, uv, 0.0).r;
        #if REVERSED
        z = max(z, 1e-7);
        #else
        z = min(z, 0.9999999) * 2.0 - 1.0;
        #endif
        vec4 p = uBack * vec4(uv * 2.0 - 1.0, z, 1.0);
        return p.xyz / p.w;
      }`;
  const back = { value: new Matrix4() };
  const corners = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    defines: { REVERSED: reversed, TAPS: lite ? 7 : 14 },
    uniforms: { uDepth: { value: target.depthTexture }, uBack: back, uZoom: { value: new Vector2() } },
    vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      in vec2 vUv;
      out vec4 result;
      uniform vec2 uZoom;
      ${place}
      void main() {
        vec2 px = 1.0 / vec2(textureSize(uDepth, 0));
        // Half-size pixels sit exactly between full-size ones; a nudge makes them all pick the same side.
        vec2 mid = vUv + px * 0.25;
        vec3 p = placeAt(mid);
        float dist = length(p);
        result = vec4(1.0, min(dist, 60000.0), 0.0, 1.0);
        if (dist > 900.0) return;
        vec3 r = placeAt(mid + vec2(px.x, 0.0)) - p, l = p - placeAt(mid - vec2(px.x, 0.0));
        vec3 u = placeAt(mid + vec2(0.0, px.y)) - p, d = p - placeAt(mid - vec2(0.0, px.y));
        vec3 n = normalize(cross(dot(r, r) < dot(l, l) ? r : l, dot(u, u) < dot(d, d) ? u : d));
        if (dot(n, p) > 0.0) n = -n;
        float reach = clamp(dist * 0.045, 0.7, 6.0), hidden = 0.0;
        float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        for (int i = 0; i < TAPS; i++) {
          float far = (float(i) + 0.5) / float(TAPS), a = float(i) * 2.39996 + turn;
          vec3 v = placeAt(mid + vec2(cos(a), sin(a)) * uZoom * far * reach / dist) - p;
          float near = max(1.0 - dot(v, v) / (reach * reach), 0.0);
          hidden += near * near * max(dot(v, n) - 0.0025 * dist, 0.0) / (dot(v, v) + 0.01 * reach * reach);
        }
        float open = max(1.0 - hidden * reach * 1.5 / float(TAPS), 0.0);
        result.r = mix(open, 1.0, smoothstep(300.0, 900.0, dist));
      }`,
  });
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    defines: { STEPS: lite ? 7 : 13, RAYS: lite ? 10 : 26, REVERSED: reversed, ...(lite && { LITE: 1 }) },
    uniforms: {
      uImage: { value: target.texture },
      uDepth: { value: target.depthTexture },
      uBack: back,
      uNook: { value: nook.texture },
      uGrain: { value: 0 },
      uMoved: { value: new Matrix4() },
      uJet: { value: new Matrix4() },
      uLight: { value: light.texture },
      uAhead: { value: new Matrix4() },
      uSun: { value: new Vector3() },
      uSunTint: { value: new Color() },
      uShare: { value: 0 },
      uFlame: { value: 0 },
      uShore: { value: new Vector2() },
    },
    vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv;
      out vec4 outColor;
      #define gl_FragColor outColor
      uniform sampler2D uImage;
      ${place}
      uniform mat4 uMoved, uJet; // camera-relative world to last frame's screen, and to the jet
      uniform sampler2D uNook;
      uniform float uGrain;
      uniform float uShare, uFlame;
      uniform sampler2D uLight;
      uniform vec2 uShore; // where the camera is, wrapped, so ripples stay put on the water
      uniform mat4 uAhead; // camera-relative world to this frame's screen
      uniform vec3 uSun, uSunTint; // the sun on screen (z above 0 when it is in front), and its light
      uint mixed(uint v) { uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
      /** Shade in corners, under eaves and where things meet the ground, smoothed but kept off nearer and farther things. */
      float shadeIn(vec2 uv) {
        vec2 px = 0.8 / vec2(textureSize(uNook, 0));
        float here = length(placeAt(uv)), sum = 0.0, total = 1e-4;
        for (int i = 0; i < 4; i++) {
          vec2 s = textureLod(uNook, uv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * px, 0.0).rg;
          float w = exp(-abs(s.g - here) / here * 24.0) + 1e-3;
          sum += s.r * w;
          total += w;
        }
        return sum / total;
      }
      /** 0 on the jet and its flame, which travel with the camera; 1 everywhere else. */
      float loose(vec3 p) {
        vec3 q = abs((uJet * vec4(p, 1.0)).xyz - vec3(0.0, 0.6, 0.0));
        return q.x < 4.8 && q.y < 2.6 && q.z < 8.2 ? 0.0 : 1.0;
      }
      /** 0 where the line of sight crosses the flame, which leaves no depth of its own. */
      float offFlame(vec3 p) {
        vec3 a = (uJet * vec4(0.0, 0.0, 0.0, 1.0)).xyz, dir = (uJet * vec4(p, 1.0)).xyz - a;
        float t = clamp(-dot(a.xy, dir.xy) / max(dot(dir.xy, dir.xy), 1e-6), 0.0, 1.0);
        float z = clamp(a.z + dir.z * t, 6.0, 14.0);
        if (abs(dir.z) > 1e-3) t = clamp((z - a.z) / dir.z, 0.0, 1.0);
        return mix(1.0, smoothstep(0.7, 1.5, length(a.xy + dir.xy * t)), uFlame);
      }
      #ifndef LITE
      /** What the water at a point mirrors, found by following the bounced sight line across the picture. */
      vec4 mirrorAt(vec3 p) {
        vec3 dir = normalize(p);
        vec2 w = p.xz + uShore;
        float ripple = sin(w.x * 0.31 + w.y * 0.13) * 0.4 + sin(w.y * 0.57 - w.x * 0.2) * 0.35 + sin(w.x * 1.3 + w.y * 1.1) * 0.25;
        vec3 ray = normalize(vec3(dir.x + ripple * 0.004, abs(dir.y) * (1.0 + ripple * 0.45) + 0.003, dir.z));
        float far = length(p), reach = far * 0.05 + 2.0;
        vec3 at = p;
        for (int i = 0; i < 22; i++) {
          at += ray * reach;
          reach *= 1.27;
          vec4 clip = uAhead * vec4(at, 1.0);
          vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
          if (clip.w <= 0.0 || uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
          vec3 seen = placeAt(uv);
          float behind = length(at) - length(seen);
          // Hills are solid all the way back; the jet and its sparks are not, and never count.
          if (behind > 0.0 && behind < 900.0 && length(seen) > 45.0 && textureLod(uImage, uv, 0.0).a > 0.6) {
            // Step back half way for a tighter hit.
            vec4 mid = uAhead * vec4(at - ray * reach * 0.35, 1.0);
            vec2 to = mid.xy / mid.w * 0.5 + 0.5;
            if (textureLod(uImage, to, 0.0).a < 0.6) to = uv;
            float edge = smoothstep(0.0, 0.08, min(min(uv.x, 1.0 - uv.x), 1.0 - uv.y));
            return vec4(textureLod(uImage, to, 0.0).rgb, edge);
          }
        }
        return vec4(0.0);
      }
      #endif

      void main() {
        vec4 seen = textureLod(uImage, vUv, 0.0);
        vec3 color = seen.rgb;
        #ifndef LITE
        if (seen.a < 0.5) {
          vec3 p = placeAt(vUv);
          float facing = abs(normalize(p).y);
          float strength = (0.03 + 0.97 * pow(1.0 - facing, 5.0)) * (1.0 - seen.a * 2.0) * 0.8;
          if (strength > 0.02) {
            vec4 mirror = mirrorAt(p);
            color = mix(color, mirror.rgb * 0.92, mirror.a * strength);
          }
        }
        #endif
        if (uShare > 0.0) {
          vec3 p = placeAt(vUv);
          vec4 was = uMoved * vec4(p, 1.0);
          vec2 move = was.w > 0.0 ? (vUv - (was.xy / was.w * 0.5 + 0.5)) * uShare : vec2(0.0);
          move *= min(1.0, 0.07 / max(length(move), 1e-5)) * loose(p) * offFlame(p);
          if (dot(move, move) > 1.5e-6) {
            float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
            float total = 1.0;
            for (int i = 0; i < STEPS; i++) {
              vec2 uv = vUv + move * ((float(i) + 0.5 + jitter) / float(STEPS) - 0.5);
              float w = loose(placeAt(uv));
              color += textureLod(uImage, uv, 0.0).rgb * w;
              total += w;
            }
            color /= total;
          }
        }
        if (seen.a > 0.5) color *= mix(vec3(0.2, 0.18, 0.17), vec3(1.0), shadeIn(vUv));
        // Glow: the light spreads over ever larger circles.
        vec3 glow = vec3(0.0);
        for (int i = 1; i < 6; i++) glow += textureLod(uLight, vUv, float(i)).rgb * (0.05 / float(i));
        color += glow;
        // Light shafts: walk towards the sun and count how much of the way is open sky.
        if (uSun.z > 0.0) {
          vec2 way = (uSun.xy - vUv) * 0.92;
          float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          float open = 0.0, weight = 0.0;
          for (int i = 0; i < RAYS; i++) {
            float t = (float(i) + grain) / float(RAYS), w = 0.35 + t;
            open += textureLod(uLight, vUv + way * t, 1.0).a * w;
            weight += w;
          }
          float wide = length((uSun.xy - vUv) * vec2(uSun.z, 1.0));
          color += uSunTint * pow(open / weight, 1.6) * exp(-wide * 2.6);
        }
        vec2 corner = vUv - 0.5;
        color *= 1.0 - dot(corner, corner) * 0.32;
        outColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        // Developed like film: a little more contrast than the eye sees, and a trace of grain.
        vec3 g = sqrt(max(outColor.rgb, 0.0));
        g = mix(g, g * g * (3.0 - 2.0 * g), 0.55);
        g = mix(vec3(dot(g, vec3(0.3, 0.59, 0.11))), g, 0.96);
        uint grain = mixed(uint(gl_FragCoord.x) + mixed(uint(gl_FragCoord.y) + mixed(uint(uGrain))));
        g = max(g + (float(grain & 1023u) / 1023.0 - 0.5) * 0.014, 0.0);
        outColor.rgb = g * g;
        #include <colorspace_fragment>
      }`,
  });
  const sheet = new Mesh<PlaneGeometry, ShaderMaterial>(new PlaneGeometry(2, 2), material);
  sheet.frustumCulled = false;
  const flatCamera = new OrthographicCamera();
  const shift = new Matrix4();
  const eye = new Vector3();
  const spot = new Vector4();
  let fresh = true;

  return {
    /** Forget the last frame after a jump, so the jump itself is not blurred. */
    cut: () => (fresh = true),
    resize() {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      light.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4));
      nook.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
    },
    render(scene: Scene, camera: PerspectiveCamera, jet: Object3D, dt: number, blur: boolean, sun: Vector3, sunTint: Color, flame: number) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      sheet.material = picker;
      renderer.setRenderTarget(light);
      renderer.render(sheet, flatCamera);
      const u = material.uniforms;
      // Everything is measured from the camera, because whole-map coordinates are too big for exact steps.
      now.copy(camera.matrixWorldInverse).setPosition(0, 0, 0).premultiply(camera.projectionMatrix);
      back.value.copy(now).invert();
      corners.uniforms.uZoom.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]).multiplyScalar(0.5);
      sheet.material = corners;
      renderer.setRenderTarget(nook);
      renderer.render(sheet, flatCamera);
      sheet.material = material;
      renderer.setRenderTarget(null);
      u.uAhead.value.copy(now);
      spot.set(sun.x, sun.y, sun.z, 0).applyMatrix4(now);
      const front = spot.w > 0 ? 1 : 0;
      u.uSun.value.set((spot.x / spot.w) * 0.5 + 0.5, (spot.y / spot.w) * 0.5 + 0.5, front * camera.aspect);
      // Thicker air shows its light more.
      u.uSunTint.value.copy(sunTint);
      shift.makeTranslation(camera.position.x - eye.x, camera.position.y - eye.y, camera.position.z - eye.z);
      u.uMoved.value.copy(before).multiply(shift);
      shift.makeTranslation(camera.position);
      u.uJet.value.copy(jet.matrixWorld).invert().multiply(shift);
      u.uGrain.value = blur ? (u.uGrain.value + 1) % 97 : 0;
      u.uShare.value = blur && !fresh && dt > 0 ? Math.min(1.5, SHUTTER / dt) : 0;
      u.uShore.value.set(camera.position.x % 6283.1853, camera.position.z % 6283.1853);
      u.uFlame.value = Math.min(1, flame * 4);
      before.copy(now);
      eye.copy(camera.position);
      fresh = false;
      renderer.render(sheet, flatCamera);
    },
    dispose() {
      target.depthTexture?.dispose();
      target.dispose();
      light.dispose();
      nook.dispose();
      corners.dispose();
      picker.dispose();
      sheet.geometry.dispose();
      material.dispose();
    },
  };
}
