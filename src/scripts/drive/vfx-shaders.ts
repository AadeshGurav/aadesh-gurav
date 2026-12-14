/**
 * Additive Effekseer-inspired GLSL vertex and fragment shaders for afterburner
 * plasma cones, Mach shockwave rings, wingtip ribbons, and sea/ring particles.
 */

export const PLUME_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  uniform float uTime, uThrottle;
  void main() {
    vUv = uv;
    vec3 p = position;
    float axial = 1.0 - uv.y;
    float flutter = sin(uv.y * 18.0 - uTime * 36.0) * 0.045 * axial * (0.4 + uThrottle);
    p.x += flutter;
    p.z += cos(uv.y * 15.0 - uTime * 31.0) * 0.045 * axial * (0.4 + uThrottle);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vViewPos = -mv.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }`;

export const PLUME_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  uniform float uTime, uThrottle, uBoost;
  uniform vec3 uCore, uOuter;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  void main() {
    float axial = clamp(vUv.y, 0.0, 1.0);
    float n = noise(vec2(vUv.x * 6.0, vUv.y * 8.0 + uTime * 11.0));
    float diamonds = pow(max(0.0, sin(axial * 24.0 - uTime * 18.0)), 4.0) * (0.35 + 0.65 * uBoost);
    float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.35);
    float intensity = (0.35 + 0.65 * axial) * fresnel * (0.65 + 0.55 * n + diamonds);
    vec3 col = mix(uOuter, uCore, clamp(axial * 0.8 + diamonds * 0.65, 0.0, 1.0));
    float alpha = clamp(intensity * (0.35 + 0.65 * uThrottle) * smoothstep(0.0, 0.16, axial), 0.0, 1.0);
    gl_FragColor = vec4(col * (1.0 + uBoost * 0.7), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const SHOCK_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const SHOCK_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uLife, uTime;
  uniform vec3 uColor;
  void main() {
    float pulse = 0.75 + 0.25 * sin(vUv.x * 37.699 + uTime * 16.0);
    float edge = sin(vUv.y * 3.14159265);
    float alpha = (1.0 - uLife) * (1.0 - uLife) * edge * pulse * 0.92;
    gl_FragColor = vec4(uColor * 1.4, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const RIBBON_VERT = /* glsl */ `
  attribute float aEdge;
  varying vec2 vUv;
  void main() {
    vUv = vec2(uv.x, aEdge);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const RIBBON_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uColor;
  void main() {
    float cross = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
    float tailFade = pow(clamp(vUv.x, 0.0, 1.0), 1.4);
    float alpha = cross * tailFade * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const PARTICLE_VERT = /* glsl */ `
  attribute float aLife, aTone, aSize;
  uniform float uPixelRatio;
  varying float vLife, vTone;
  void main() {
    vLife = aLife;
    vTone = aTone;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = max(0.0, 1.0 - aLife);
    gl_PointSize = clamp(aSize * fade * uPixelRatio * (52.0 / max(-mv.z, 2.0)), 1.0, 26.0 * uPixelRatio);
  }`;

export const PARTICLE_FRAG = /* glsl */ `
  uniform vec3 uSpray, uLaterite, uGold;
  varying float vLife, vTone;
  void main() {
    if (vLife >= 1.0) discard;
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float soft = exp(-d * d * 3.4);
    float fade = 1.0 - vLife;
    vec3 burstCol = mix(uGold, uLaterite, smoothstep(0.0, 0.6, vLife));
    vec3 col = vTone > 0.5 ? burstCol : uSpray;
    gl_FragColor = vec4(col, soft * fade * (vTone > 0.5 ? 0.92 : 0.48));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
