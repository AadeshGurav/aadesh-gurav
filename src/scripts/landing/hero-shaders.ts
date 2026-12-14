/** GLSL vertex and fragment shaders for the landing hero's Liquid-Glass Signal Manifold. */

export const MANIFOLD_VERT = /* glsl */ `
  attribute float aRidge;
  uniform float uTime;
  varying vec3 vViewPos, vViewNormal, vLocalPos;
  varying vec2 vParam;
  varying float vRidge;
  void main() {
    float sx = sin(position.x * 3.3 + uTime * 0.56), cx = cos(position.x * 3.3 + uTime * 0.56);
    float sy = sin(position.y * 3.0 - uTime * 0.41), cy = cos(position.y * 3.0 - uTime * 0.41);
    float cz = cos(position.z * 3.7 - position.x * 2.0 + uTime * 0.47);
    float sz = sin(position.z * 3.7 - position.x * 2.0 + uTime * 0.47);
    vec3 grad = vec3(0.0726 * cx * cy + 0.026 * sz, -0.066 * sx * sy, -0.0481 * sz);
    vec3 displaced = position + normal * (0.022 * sx * cy + 0.013 * cz);
    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = mv.xyz;
    vViewNormal = normalize(normalMatrix * normalize(normal - (grad - normal * dot(grad, normal)) * 0.9));
    vLocalPos = displaced;
    vParam = uv;
    vRidge = aRidge;
    gl_Position = projectionMatrix * mv;
  }`;

export const MANIFOLD_FRAG = /* glsl */ `
  uniform float uTime, uSide;
  uniform vec2 uPointer;
  uniform vec3 uPaper, uMuted, uInk, uAccent;
  varying vec3 vViewPos, vViewNormal, vLocalPos;
  varying vec2 vParam;
  varying float vRidge;
  vec3 safeRefract(vec3 i, vec3 n, float eta, vec3 fb) {
    vec3 r = refract(i, n, eta);
    return dot(r, r) > 1e-5 ? normalize(r) : fb;
  }
  vec3 studioEnv(vec3 dir, vec3 keyDir, vec3 rimDir) {
    float horizon = smoothstep(-0.3, 0.35, dir.y) * smoothstep(0.75, 0.05, dir.y);
    vec3 col = mix(uPaper * 0.85, uMuted * 0.48, horizon);
    col += uInk * (pow(max(dot(dir, keyDir), 0.0001), 10.0) * 0.65 + smoothstep(0.90, 0.985, dot(dir, keyDir)) * 1.55);
    col += uAccent * (pow(max(dot(dir, rimDir), 0.0001), 5.0) * 0.42 + smoothstep(0.80, 0.965, dot(dir, rimDir)) * 1.15);
    return col + mix(uMuted, uInk, 0.35) * pow(max(dot(dir, normalize(vec3(-0.78, -0.35, -0.52))), 0.0001), 8.0) * 0.45;
  }
  void main() {
    vec3 V = normalize(-vViewPos), N = normalize(vViewNormal) * uSide;
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(max(1.0 - ndotv, 0.0001), 3.1), rim = pow(max(1.0 - ndotv, 0.0001), 5.0);
    vec3 keyDir = normalize(vec3(-0.52 + uPointer.x * 0.35, 0.72 + uPointer.y * 0.25, 0.46));
    vec3 rimDir = normalize(vec3(0.74 - uPointer.x * 0.22, -0.44 - uPointer.y * 0.18, 0.44));
    vec3 R = reflect(-V, N), T1 = safeRefract(-V, N, 1.0 / 1.42, R), T2 = safeRefract(-V, N, 1.0 / 1.50, R);
    vec3 envR = studioEnv(R, keyDir, rimDir);
    vec3 envT = mix(studioEnv(T1, keyDir, rimDir), studioEnv(T2, keyDir, rimDir), 0.5);
    float film = (1.0 - ndotv) * 4.2 + dot(vLocalPos, vec3(0.9, 1.25, 0.75)) * 1.4 - uTime * 0.22;
    vec3 irid = mix(mix(uMuted, uInk, 0.5 + 0.5 * cos(film + 2.094)), uAccent, (0.5 + 0.5 * cos(film)) * 0.65);
    float caustic = pow(clamp(sin(dot(T1, vec3(4.2, 5.0, 3.6)) + vParam.x * 12.56637 - uTime * 0.78) * 0.5 + 0.5, 0.0, 1.0), 6.0);
    vec3 backCol = mix(uPaper * 1.1, uMuted * 0.36, fresnel * 0.75) + caustic * mix(uAccent, uInk, 0.35) * 0.55 + fresnel * mix(uMuted, uAccent, 0.45) * 0.55;
    vec3 frontCol = envT * 0.46 + uPaper * 0.16 + irid * (0.16 + 0.58 * fresnel) * (0.65 + 0.35 * vRidge)
      + envR * (0.14 + 0.92 * fresnel) + caustic * uAccent * 0.36 * (0.4 + 0.6 * vRidge) + rim * mix(uInk, uAccent, 0.28) * 0.85;
    gl_FragColor = uSide < 0.0
      ? vec4(backCol, clamp(0.14 + fresnel * 0.34 + caustic * 0.18, 0.12, 0.58))
      : vec4(frontCol, clamp(0.24 + fresnel * 0.66 + clamp(dot(envR, vec3(0.333)), 0.0, 1.0) * 0.24, 0.22, 0.95));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const RING_VERT = /* glsl */ `
  attribute float aProgress;
  varying float vProgress, vDepth;
  void main() {
    vProgress = aProgress;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = smoothstep(4.2, 7.6, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

export const RING_FRAG = /* glsl */ `
  uniform float uTime, uPhase, uHasPulse;
  uniform vec3 uMuted, uInk, uAccent;
  varying float vProgress, vDepth;
  void main() {
    float pulse = uHasPulse * smoothstep(0.12, 0.0, abs(fract(vProgress - uTime * 0.08 + uPhase) - 0.5));
    float arcFade = mix(1.0, sin(clamp(vProgress, 0.0, 1.0) * 3.14159265), 1.0 - uHasPulse);
    float alpha = (0.14 + pulse * 0.48) * arcFade * (1.0 - vDepth * 0.55);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(mix(uMuted, uInk, 0.25), uAccent, pulse * 0.85), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const MOTE_VERT = /* glsl */ `
  attribute float aSeed, aScale, aTone;
  uniform float uTime, uPixelRatio;
  varying float vTone, vAlpha;
  void main() {
    float phase = aSeed * 6.2831853 + uTime * (0.24 + aSeed * 0.16);
    vec4 mv = modelViewMatrix * vec4(position + vec3(sin(phase), cos(phase * 0.83), sin(phase * 0.67)) * 0.09, 1.0);
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
    vAlpha = (0.28 + 0.38 * sin(uTime * 0.7 + aSeed * 12.0)) * (1.0 - smoothstep(3.8, 8.2, -mv.z) * 0.55);
    gl_PointSize = clamp(aScale * 6.5 * uPixelRatio * (5.5 / max(-mv.z, 1.0)), 1.5, 16.0 * uPixelRatio);
  }`;

export const MOTE_FRAG = /* glsl */ `
  uniform vec3 uMuted, uInk, uAccent;
  varying float vTone, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    gl_FragColor = vec4(vTone > 0.78 ? uAccent : mix(uMuted, uInk, vTone), exp(-d * d * 4.2) * clamp(vAlpha, 0.05, 0.68));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
