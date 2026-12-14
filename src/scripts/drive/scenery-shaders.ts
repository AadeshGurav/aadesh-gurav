/**
 * GLSL shaders for the Konkan Coast night-twilight sky dome,
 * shimmering Arabian Sea ocean, and drifting bioluminescent coastal motes.
 */

export const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

export const SKY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepSea, uPaper, uPaper2, uHorizonGlow, uAccent, uInk;
  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, -0.2, 1.0);

    vec3 col = mix(uHorizonGlow, uPaper2, smoothstep(-0.02, 0.22, h));
    col = mix(col, uPaper, smoothstep(0.18, 0.56, h));
    col = mix(col, uDeepSea, smoothstep(0.5, 0.96, h));

    // Warm Ratnagiri twilight glow along the western coastal horizon
    vec3 sunDir = normalize(vec3(-0.68, 0.08, -0.72));
    float sunAlign = max(dot(dir, sunDir), 0.0);
    float horizonBand = exp(-max(h, 0.0) * 9.5);
    col += uAccent * (horizonBand * 0.28 + pow(sunAlign, 6.0) * horizonBand * 0.55);
    col += uInk * pow(sunAlign, 36.0) * smoothstep(-0.05, 0.2, h) * 0.42;

    // Subtle twinkling starfield in upper night sky
    if (h > 0.08) {
      vec3 cell = floor(dir * 190.0);
      vec3 f = fract(dir * 190.0) - 0.5;
      float rnd = hash31(cell);
      if (rnd > 0.986) {
        float dist = length(f);
        float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + rnd * 2.5) + rnd * 40.0);
        float star = smoothstep(0.26, 0.02, dist) * twinkle * smoothstep(0.08, 0.34, h);
        vec3 starCol = rnd > 0.995 ? mix(uInk, uAccent, 0.35) : uInk;
        col += starCol * star * 0.9;
      }
    }

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const SEA_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

export const SEA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepSea, uPaper, uPaper2, uPaper3, uMuted, uHorizonGlow, uAccent, uInk;
  varying vec3 vWorldPos;

  float waveHeight(vec2 p, float t) {
    float w1 = sin(p.x * 0.14 + p.y * 0.09 + t * 1.15) * 0.5;
    float w2 = cos(p.x * 0.08 - p.y * 0.17 + t * 0.85) * 0.4;
    float w3 = sin((p.x + p.y) * 0.31 - t * 1.7) * 0.22;
    float w4 = cos((p.x * 0.47 - p.y * 0.39) + t * 2.2) * 0.12;
    return w1 + w2 + w3 + w4;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float dist = length(p);
    float eps = 0.25;
    float h0 = waveHeight(p, uTime);
    float hx = waveHeight(p + vec2(eps, 0.0), uTime);
    float hz = waveHeight(p + vec2(0.0, eps), uTime);
    vec3 N = normalize(vec3((h0 - hx) * 0.65, 1.0, (h0 - hz) * 0.65));

    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 3.2);

    vec3 R = reflect(-V, N);
    vec3 sunDir = normalize(vec3(-0.68, 0.18, -0.72));
    vec3 moonDir = normalize(vec3(0.42, 0.56, 0.71));

    // Base deep Arabian Sea night ink with crest sheen
    vec3 col = mix(uDeepSea, uPaper2, 0.45 + 0.35 * clamp(h0 * 0.6 + 0.5, 0.0, 1.0));
    col = mix(col, uHorizonGlow * 0.85, fresnel * 0.58);

    // Laterite twilight & moonlight specular glints on wavelets
    float sunSpec = pow(max(dot(R, sunDir), 0.0), 34.0);
    float moonSpec = pow(max(dot(R, moonDir), 0.0), 48.0);
    col += uAccent * sunSpec * 1.15;
    col += uInk * moonSpec * 0.65;

    // Subtle coastal telemetry grid & concentric range rings for speed perception
    float gridFade = 1.0 - smoothstep(140.0, 290.0, dist);
    vec2 gridUv = abs(fract(p / 35.0 - 0.5) - 0.5) * 35.0;
    float gridLine = 1.0 - smoothstep(0.0, 0.26, min(gridUv.x, gridUv.y));
    float ringDist = abs(fract(dist / 45.0 - 0.5) - 0.5) * 45.0;
    float ringLine = 1.0 - smoothstep(0.0, 0.24, ringDist);
    col = mix(col, mix(uPaper3, uMuted, 0.35), (gridLine * 0.18 + ringLine * 0.14) * gridFade);

    // Seamless blend into distant twilight horizon
    float fogFactor = smoothstep(185.0, 430.0, dist);
    col = mix(col, mix(uPaper, uHorizonGlow, 0.32), fogFactor);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const ARCHIPELAGO_MOTE_VERT = /* glsl */ `
  attribute float aSeed, aScale, aTone;
  uniform float uTime, uPixelRatio;
  varying float vTone, vAlpha;
  void main() {
    float phase = aSeed * 6.2831853 + uTime * (0.28 + aSeed * 0.22);
    vec3 displaced = position + vec3(sin(phase), cos(phase * 0.77) * 0.6, sin(phase * 0.53)) * 1.4;
    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
    vAlpha = (0.35 + 0.4 * sin(uTime * 1.1 + aSeed * 15.0)) * (1.0 - smoothstep(95.0, 230.0, -mv.z));
    gl_PointSize = clamp(aScale * 8.5 * uPixelRatio * (38.0 / max(-mv.z, 2.0)), 1.5, 16.0 * uPixelRatio);
  }`;

export const ARCHIPELAGO_MOTE_FRAG = /* glsl */ `
  uniform vec3 uMuted, uInk, uAccent;
  varying float vTone, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    vec3 col = vTone > 0.65 ? uAccent : mix(uMuted, uInk, vTone);
    gl_FragColor = vec4(col, exp(-d * d * 3.8) * clamp(vAlpha, 0.05, 0.78));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
