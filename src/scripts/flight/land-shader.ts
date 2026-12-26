/** Shaders for land.ts. The first two blocks are shared with trees and buildings. */

/** Ground height, matching groundHeight() in map-data.ts, and the drop of the far ground over the Earth's curve. */
export const GROUND_GLSL = /* glsl */ `
uniform vec3 uEye;
uniform float uNearSize, uFarSize;
uniform sampler2D uNearHeight, uFarHeight;

float farBlend(vec2 p) {
  float toEdge = uNearSize * 0.5 - max(abs(p.x), abs(p.y));
  return 1.0 - smoothstep(EDGE_TO, EDGE_FROM, toEdge);
}
float groundAt(vec2 p) {
  float k = farBlend(p);
  float near = k < 1.0 ? textureLod(uNearHeight, p / uNearSize + 0.5, 0.0).r : 0.0;
  float far = k > 0.0 ? textureLod(uFarHeight, p / uFarSize + 0.5, 0.0).r : 0.0;
  return mix(near, far, k);
}
float earthDrop(vec2 p) {
  vec2 d = p - uEye.xz;
  return dot(d, d) / 12742000.0;
}
`;

/** Greys a sky colour over as cloud builds up. Needs uCloud. */
export const OVERCAST_GLSL = /* glsl */ `
vec3 overcast(vec3 c) {
  float grey = dot(c, vec3(0.25, 0.6, 0.15));
  return mix(c, vec3(0.93, 0.98, 1.04) * grey * 0.72, uCloud * uCloud * 0.9);
}
`;

/**
 * Air between the eye and everything else. Blue comes from Rayleigh scattering; the grey haze follows the day's
 * real visibility and dust and thins with height, so climbing lifts you out of it.
 */
export const AIR_GLSL = /* glsl */ `
uniform samplerCube uSky;
uniform vec3 uSunDir, uSunColor, uDust;
uniform float uHaze, uCloud;
const float HAZE_HEIGHT = 950.0;
const float SKY_LIGHT = 0.42; // brings the sky's own scale in line with sunlit ground

${OVERCAST_GLSL}vec3 skyAt(vec3 dir, float lod) { return textureLod(uSky, dir, lod).rgb * SKY_LIGHT; }
vec3 hazeAt(vec3 dir) {
  vec3 c = skyAt(normalize(vec3(dir.x, max(dir.y, 0.0) + 0.05, dir.z)), 2.5);
  float grey = dot(c, vec3(0.25, 0.6, 0.15));
  // Looking down, the haze has dark ground behind it instead of bright sky.
  return mix(c, grey * uDust, 0.55) * mix(0.62, 1.0, smoothstep(-0.45, 0.0, dir.y));
}
float hazeAlong(float dist, float from, float to) {
  float a = max(from, 0.0) / HAZE_HEIGHT, b = max(to, 0.0) / HAZE_HEIGHT;
  return uHaze * dist * (abs(b - a) < 1e-3 ? exp(-a) : (exp(-a) - exp(-b)) / (b - a));
}
vec3 throughAir(vec3 color, vec3 toPoint) {
  float dist = length(toPoint);
  float grey = hazeAlong(dist, cameraPosition.y, cameraPosition.y + toPoint.y);
  vec3 clear = exp(-dist * vec3(4.2e-6, 9.6e-6, 23.0e-6) - grey - pow(dist / 56000.0, 6.0));
  return color * clear + hazeAt(toPoint / dist) * (1.0 - clear);
}
`;

/** Drifting cloud shadows. Needs AIR_GLSL before it. */
export const CLOUD_GLSL = /* glsl */ `
uniform vec2 uDrift;
uniform float uTime;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Share of the sunlight that gets through the clouds above a point. */
float cloudShade(vec2 p) {
  vec2 q = (p - uDrift * 4.0) / 2600.0;
  float c = noise(q) * 0.65 + noise(q * 2.7 + 9.0) * 0.35;
  float edge = mix(0.86, 0.08, uCloud);
  return mix(1.0, mix(0.5, 0.2, uCloud), smoothstep(edge - 0.1, edge + 0.12, c));
}
`;

export const LAND_VERT = /* glsl */ `
uniform float uCell, uHalf;
${GROUND_GLSL}
out vec3 vPos;

void main() {
  float cell = uCell * exp2(position.y);
  vec2 centre = floor(uEye.xz / (2.0 * cell)) * 2.0 * cell;
  vec2 p = centre + position.xz * cell;
  // Towards a ring's outer edge, slide every odd point onto its even neighbour so it meets the next ring exactly.
  float edge = max(abs(p.x - uEye.x), abs(p.y - uEye.z)) / (uHalf * cell);
  float morph = clamp((edge - 0.68) / ((uHalf - 6.0) / uHalf - 0.68), 0.0, 1.0);
  p -= fract(position.xz * 0.5) * 2.0 * cell * morph;
  vPos = vec3(p.x, groundAt(p), p.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vPos - vec3(0.0, earthDrop(p), 0.0), 1.0);
}
`;

export const LAND_FRAG = /* glsl */ `
precision highp float;
${GROUND_GLSL}
${AIR_GLSL}
${CLOUD_GLSL}
uniform sampler2D uNearSlope, uFarSlope, uNearPhoto, uFarPhoto, uShore, uDetail, uWaves;
uniform float uShoreRange, uWaves10;
uniform vec4 uRunway;
uniform vec2 uRunwaySize;
uniform vec3 uDeep, uShallow, uJet;
uniform vec2 uJetNose;
in vec3 vPos;
out vec4 outColor;
#define gl_FragColor outColor

float box(float v, float half_, float soft) { return 1.0 - smoothstep(half_ - soft, half_ + soft, abs(v)); }

/** Asphalt and white paint laid on the real strip. Returns paint-over colour and how much of it. */
vec4 runwayPaint(vec2 p) {
  vec2 d = p - uRunway.xy;
  float along = dot(d, uRunway.zw);
  float across = dot(d, vec2(-uRunway.w, uRunway.z));
  float len = uRunwaySize.x, wide = uRunwaySize.y * 0.5;
  float fa = max(fwidth(along), 0.05), fc = max(fwidth(across), 0.05);
  float on = box(across, wide + 4.0, fc) * box(along - len * 0.5, len * 0.5 + 30.0, fa);
  if (on <= 0.0) return vec4(0.0);
  float end = min(along, len - along);
  float dash = box(mod(along, 50.0) - 25.0, 15.0, fa) * box(across, 0.45, fc) * step(60.0, end);
  float edge = box(abs(across) - wide + 1.0, 0.45, fc) * step(0.0, end);
  float bars = box(mod(abs(across), 3.6) - 1.8, 0.9, fc) * step(abs(across), wide - 2.5) * step(1.8, abs(across)) * box(end - 21.0, 15.0, fa);
  float aim = box(abs(across) - 7.5, 3.0, fc) * box(end - 320.0, 22.0, fa);
  float paint = clamp(dash + edge + bars + aim, 0.0, 1.0);
  float wear = 0.85 + 0.15 * noise(p * 0.4);
  float rubber = box(across, 5.0, 4.0) * box(end - 330.0, 190.0, 90.0) * 0.5;
  vec3 tar = vec3(0.092, 0.088, 0.082) * (0.85 + 0.3 * noise(p * 0.09)) * (1.0 - rubber);
  return vec4(mix(tar, vec3(0.72) * wear, paint), on);
}

/** The jet's own shadow: a delta shape where the sun's ray to this point passes the jet. Softer from higher up. */
float jetShade(vec3 at) {
  float high = uJet.y - at.y;
  if (high < 0.0 || high > 420.0) return 1.0;
  vec2 d = at.xz + uSunDir.xz * high / uSunDir.y - uJet.xz;
  vec2 q = vec2(dot(d, vec2(-uJetNose.y, uJetNose.x)), dot(d, uJetNose));
  float soft = 0.25 + high * 0.012;
  float body = (1.0 - smoothstep(0.75 - soft * 0.3, 0.75 + soft, abs(q.x))) * (1.0 - smoothstep(6.4, 6.4 + soft, abs(q.y)));
  float wing = 1.0 - smoothstep(-soft, soft, abs(q.x) - clamp((1.6 - q.y) * 0.75, 0.0, 4.1));
  wing *= smoothstep(-4.6 - soft, -4.6 + soft, q.y);
  return 1.0 - 0.72 * max(body, wing) / (1.0 + high * 0.006);
}

void main() {
  vec3 toPoint = vPos - cameraPosition;
  float dist = length(toPoint);
  vec3 view = -toPoint / dist;
  vec2 p = vPos.xz;
  vec2 un = p / uNearSize + 0.5, uf = p / uFarSize + 0.5;
  float k = farBlend(p);

  vec3 photo = mix(texture(uNearPhoto, un).rgb, texture(uFarPhoto, uf).rgb, k);
  vec3 slope = mix(texture(uNearSlope, un).rgb, texture(uFarSlope, uf).rgb, k);
  vec3 n = vec3(slope.r * 2.0 - 1.0, 0.0, slope.g * 2.0 - 1.0);
  n.y = sqrt(max(0.0, 1.0 - dot(n.xz, n.xz)));

  vec2 coast = texture(uShore, un).rg;
  float nearShore = (coast.r - 0.5) * 2.0 * uShoreRange;
  float farShore = clamp((texture(uFarHeight, uf).r - 0.6) * 300.0, -uShoreRange, uShoreRange);
  float shore = mix(nearShore, farShore, k);
  float soft = max(fwidth(shore), 0.6);
  float isLand = smoothstep(-soft, soft, shore);

  float shade = cloudShade(p) * jetShade(vPos);
  vec3 color = vec3(0.0);

  if (isLand > 0.0) {
    photo = max(mix(vec3(dot(photo, vec3(0.3, 0.6, 0.1))), photo, 1.25), 0.0) * vec3(1.0, 0.97, 0.84);
    vec3 ground = photo;
    float detailFade = 1.0 - smoothstep(1500.0, 9000.0, dist);
    float steep = smoothstep(0.10, 0.34, 1.0 - n.y);
    if (detailFade > 0.0) {
      float green = smoothstep(-0.01, 0.05, photo.g - photo.r);
      float sand = (1.0 - smoothstep(20.0, 70.0, shore)) * (1.0 - green) * (1.0 - steep) * (1.0 - smoothstep(4.0, 9.0, vPos.y));
      vec4 w = vec4(green * (1.0 - steep), (1.0 - green) * (1.0 - steep), steep, 0.0);
      w = mix(w, vec4(0.0, 0.0, 0.0, 1.0), sand);
      vec4 fine = vec4(texture(uDetail, p / 11.0).rgb, 0.5), broad = vec4(texture(uDetail, mat2(0.8, 0.6, -0.6, 0.8) * p / 53.0).rgb, 0.5);
      float bump = dot(w, mix(broad, fine, 0.45 * (1.0 - smoothstep(60.0, 420.0, dist)) + 0.15));
      // From higher up the 10 m photo looks soft, so a wide copy of the pattern carries on where the fine one ends.
      bump = mix(0.5 + (dot(w, vec4(texture(uDetail, mat2(0.6, -0.8, 0.8, 0.6) * p / 330.0).rgb, 0.5)) - 0.5) * 0.8, bump, 1.0 - smoothstep(500.0, 2000.0, dist) * 0.75);
      vec3 tint = w.x * vec3(0.10, 0.17, 0.045) + w.y * vec3(0.30, 0.155, 0.085) + w.z * vec3(0.25, 0.115, 0.07) + w.w * vec3(0.52, 0.42, 0.29);
      float level = dot(photo, vec3(0.3, 0.6, 0.1)) / max(dot(tint, vec3(0.3, 0.6, 0.1)), 0.02);
      vec3 up = mix(photo, tint * clamp(level, 0.5, 1.7), 0.42);
      ground = mix(photo, up * (0.42 + 1.16 * bump), detailFade);
      vec2 tilt = vec2(dFdx(bump), dFdy(bump)) * detailFade;
      n = normalize(n - (dFdx(vPos) * tilt.x + dFdy(vPos) * tilt.y) / max(dot(dFdx(vPos), dFdx(vPos)) + dot(dFdy(vPos), dFdy(vPos)), 1e-4) * 0.9);
    }
    ground *= mix(1.0, 0.72, clamp((slope.b - 0.5) * 2.2, 0.0, 1.0));
    vec4 paint = dist < 24000.0 ? runwayPaint(p) : vec4(0.0);
    ground = mix(ground, paint.rgb, paint.a);
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), paint.a));
    float wetSand = 1.0 - smoothstep(0.0, 14.0, shore);
    ground *= 1.0 - 0.35 * wetSand;
    float lit = max(dot(n, uSunDir), 0.0) * shade;
    vec3 ambient = skyAt(vec3(n.x * 0.5, 0.85, n.z * 0.5), 6.0) * (0.55 + 0.45 * n.y);
    color = ground * (uSunColor * lit * 0.6 + ambient * 1.0);
  }

  if (isLand < 1.0) {
    vec2 drift = uDrift * 0.3 + vec2(uTime * 0.4, uTime * 0.25);
    vec2 s1 = texture(uWaves, (p + drift) / 43.0).rg - 0.5;
    vec2 s2 = texture(uWaves, (mat2(0.8, -0.6, 0.6, 0.8) * p - drift * 1.7) / 190.0).rg - 0.5;
    vec2 s3 = texture(uWaves, (p + drift * 3.0) / 1310.0).rg - 0.5;
    float calm = 1.0 / (1.0 + dist / 1900.0); // far waves blur into an even surface
    vec2 tilt = (s1 * 0.34 * (1.0 - smoothstep(200.0, 1800.0, dist)) + s2 * 0.3 + s3 * 0.22) * mix(0.35, 1.0, max(k, coast.g)) * calm * uWaves10;
    vec3 wn = normalize(vec3(-tilt.x, 1.0, -tilt.y));
    float facing = max(dot(wn, view), 0.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0) * mix(0.62, 1.0, calm);
    vec3 bounce = reflect(-view, wn);
    bounce.y = abs(bounce.y) + 0.02;
    vec3 sky = skyAt(normalize(bounce), 1.0 + 2.0 * (1.0 - calm));

    float shallow = exp(min(shore, 0.0) / 95.0);
    float murk = exp(min(shore, 0.0) / 900.0);
    vec3 body = mix(uDeep, uShallow, shallow * 0.8 + murk * 0.2);
    body = mix(body, photo * 0.8, 0.35 * murk);
    body *= (0.35 + 0.65 * shade) * (uSunColor * max(uSunDir.y, 0.0) * 0.3 + skyAt(vec3(0.0, 1.0, 0.0), 6.0));

    float tight = mix(70.0, 600.0, calm);
    float glint = pow(max(dot(normalize(bounce), uSunDir), 0.0), tight) * tight * 0.011;
    vec3 sea = mix(body, sky, fresnel) + uSunColor * glint * shade * fresnel * 6.0;

    float reach = shore + (noise(p * 0.035) - 0.5) * 26.0;
    float roll = 0.5 + 0.5 * sin(reach * 0.32 + uTime * 0.75);
    float surf = smoothstep(-46.0, -4.0, reach) * smoothstep(0.62, 0.95, roll) + smoothstep(-9.0, -1.0, shore);
    surf *= 0.35 + 0.65 * noise(p * 0.3 + uTime * 0.2);
    surf *= (1.0 - k) * smoothstep(0.1, 0.5, coast.g);
    // Whitecaps, once the wind is strong enough to break waves in the open.
    vec2 crest = vec2(dot(p, vec2(0.8, 0.6)) * 0.055, dot(p, vec2(-0.6, 0.8)) * 0.16);
    surf += smoothstep(1.2, 2.2, uWaves10) * (1.0 - k) * coast.g * 0.55 * smoothstep(0.66, 0.92, noise(crest + drift * 0.03) * 0.55 + noise(crest * 3.7 - drift * 0.05) * 0.3 + noise(p * 0.9) * 0.15);
    sea = mix(sea, vec3(0.8) * (uSunColor * shade * 0.3 + skyAt(vec3(0.0, 1.0, 0.0), 6.0)), clamp(surf, 0.0, 0.85) * (1.0 - smoothstep(6000.0, 16000.0, dist)));
    color = mix(sea, color, isLand);
  }

  outColor = vec4(throughAir(color, toPoint), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
