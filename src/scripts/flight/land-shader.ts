/** Shaders for land.ts. The first two blocks are shared with trees and buildings. */

import { SHADE_GLSL } from "./shade.ts";

/** Ground height, matching groundHeight() in map-data.ts, and the drop of the far ground over the Earth's curve. */
/** Surfaces cut from photos taken in Ratnagiri (tools/ratnagiri-map/photos.py). They follow the ground tiles in uScan. */
export const PHOTO_GLSL = /* glsl */ `
const float LEAVES = 7.0, LATERITE = 8.0, PLASTER = 9.0;
/** Tips a face towards the light where the photo gets brighter, so holes and joints look cut in. \`deep\` is in metres. */
vec3 carved(vec3 n, vec3 at, float h, float deep) {
  vec3 dx = dFdx(at), dy = dFdy(at), a = cross(dy, n), b = cross(n, dx);
  float det = dot(dx, a);
  return normalize(abs(det) * n - sign(det) * deep * (dFdx(h) * a + dFdy(h) * b) + n * 1e-9);
}
`;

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
  // Even a clear day here has sea mist and dust in it, which makes the blue paler than the textbook sky.
  c = mix(c, vec3(0.94, 1.0, 1.05) * grey * 1.42, uPale);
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
uniform float uHaze, uCloud, uPale;
const float HAZE_HEIGHT = 950.0;
const float SKY_LIGHT = 0.42; // brings the sky's own scale in line with sunlit ground

${OVERCAST_GLSL}vec3 skyAt(vec3 dir, float lod) { return textureLod(uSky, dir, lod).rgb * SKY_LIGHT; }
/** What the open sky adds to a surface facing \`dir\`. Clouds, dust and the land all send some of it back, so it is much less blue than the sky itself. */
vec3 skyLight(vec3 dir, float lod) {
  vec3 c = skyAt(normalize(dir), lod);
  // Measured skies give shade about a quarter of the light of a sunny spot when the sun is this low.
  return mix(c, dot(c, vec3(0.25, 0.6, 0.15)) * vec3(1.04, 1.0, 0.95), 0.5) * 1.6;
}
/** Sunlight thrown back up by the red earth, onto walls and the undersides of things. */
vec3 earthLight(float ny, float shade) { return vec3(0.2, 0.135, 0.09) * uSunColor * max(uSunDir.y, 0.0) * shade * 0.6 * (0.5 - 0.5 * ny); }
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

/** Sun, sky and a little mirror shine on solid things. Needs AIR_GLSL, CLOUD_GLSL, uHills and uNearSize before it. */
export const LIGHT_GLSL = /* glsl */ `
${SHADE_GLSL}
vec3 lightOn(vec3 color, vec3 n, vec3 view, vec3 at, float shine) {
  float open = cloudShade(at.xz) * textureLod(uHills, at.xz / uNearSize + 0.5, 0.0).r;
  float shade = open * castOn(at + n * 0.06, 0.12).sun;
  vec3 ambient = skyLight(vec3(n.x * 0.7, max(n.y, 0.0) * 0.8 + 0.25, n.z * 0.7), 5.0) * (0.6 + 0.4 * n.y) + earthLight(n.y, open);
  vec3 up = reflect(-view, n);
  up.y = abs(up.y) + 0.03;
  float fresnel = 0.05 + 0.95 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
  float glint = pow(max(dot(normalize(up), uSunDir), 0.0), 220.0);
  return color * (uSunColor * max(dot(n, uSunDir), 0.0) * shade * 0.6 + ambient) + (skyAt(normalize(up), 2.0) * fresnel + uSunColor * glint * shade * 3.0) * shine;
}
`;

/**
 * Where trees stand. The satellite photo decides, so forest is where forest is; coconut palms keep to the low coast.
 * Shared by the trees and by the ground they shade. Needs CLOUD_GLSL before it.
 */
export const TREE_GLSL = /* glsl */ `
uniform sampler2D uNearPhoto, uShore, uPlanAll;
uniform vec4 uRunway;
uniform vec2 uRunwaySize;
uniform float uShoreRange, uSpacing, uReach;
float greenness(vec3 photo) { return smoothstep(0.004, 0.035, photo.g - photo.r); }
/** x and z on the map, height in metres (0 where nothing grows), kind: 0 and 1 broad trees, 2 and 3 palms, 4 a clump of suru. */
vec4 treeAt(vec2 cell) {
  float r1 = hash(cell), r2 = hash(cell + 71.3), r3 = hash(cell - 37.7), r4 = hash(cell + 13.1);
  vec2 at = (cell + 0.5 + (vec2(r1, r2) - 0.5) * 0.9) * uSpacing;
  vec2 uv = at / uNearSize + 0.5;
  vec2 d = at - uRunway.xy;
  float along = dot(d, uRunway.zw), across = abs(dot(d, vec2(-uRunway.w, uRunway.z)));
  if (along > -250.0 && along < uRunwaySize.x + 250.0 && across < 90.0) return vec4(at, 0.0, 0.0);
  float shore = (textureLod(uShore, uv, 0.0).r - 0.5) * 2.0 * uShoreRange;
  vec2 built = textureLod(uPlanAll, uv, 0.0).rg;
  // Country roads run between trees; in town and on the open plateau there are fewer.
  float roadside = smoothstep(0.03, 0.12, built.g) * (1.0 - smoothstep(0.1, 0.4, textureLod(uPlanAll, uv, 3.0).r)) * mix(0.12, 0.75, smoothstep(0.35, 0.6, noise(at * 0.004)));
  float sand = textureLod(uShore, uv, 0.0).b;
  // The suru (casuarina) grove between Bhatye's sand and the road behind it.
  bool suru = at.x > -3420.0 && at.x < -3200.0 && at.y > 5960.0 && at.y < 7360.0 && shore < 190.0;
  if (r3 > max(max(greenness(textureLod(uNearPhoto, uv, 0.0).rgb) * 0.94, roadside), suru ? 0.92 : 0.0) || shore < 9.0 || sand > 0.3 || max(abs(at.x), abs(at.y)) > uNearSize * 0.5 - 800.0) return vec4(at, 0.0, 0.0);
  if (built.r > 0.3 || built.g > 0.34) return vec4(at, 0.0, 0.0);
  if (suru) return vec4(at, mix(11.0, 17.5, r2), 4.0);
  bool palm = r4 < mix(0.72, 0.07, smoothstep(120.0, 520.0, shore));
  // Badam trees are planted along roads; mango and cashew fill the hills.
  float kind = palm ? 2.0 + step(0.5, r1) : step(built.g > 0.02 ? 0.25 : 0.85, r2);
  float tall = palm ? mix(10.0, 17.0, r2) : kind > 0.5 ? mix(5.0, 9.5, r1) : mix(6.5, 13.0, r1 * r1);
  return vec4(at, tall, kind);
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
precision highp sampler2DArray;
${TREE_GLSL}
${SHADE_GLSL}
uniform sampler2D uNearSlope, uFarSlope, uFarPhoto, uWaves, uPlan, uHills;
uniform vec3 uPlanFrame;
uniform sampler2DArray uScan, uRelief;
${PHOTO_GLSL}
uniform float uWaves10;
uniform vec3 uDeep, uShallow, uJet;
uniform vec2 uJetNose;
uniform highp sampler2DShadow uJetShade;
uniform highp mat4 uJetShadeFrom;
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
  vec3 tar = vec3(0.142, 0.138, 0.13) * (0.86 + 0.28 * noise(p * 0.09)) * (1.0 - rubber);
  // Laid in long strips, a paver's width each, and patched here and there.
  tar *= 1.0 - 0.16 * box(mod(across + 3.75, 7.5) - 3.75, 0.07, fc) - 0.07 * step(0.72, noise(floor(vec2(across / 7.5 + 0.5, along / 31.0)) * 7.3));
  // A working runway is kept sealed, so the scan's deep cracks only show faintly.
  tar *= mix(vec3(1.0), max(texture(uScan, vec3(across / 7.0, along / 7.0, 4.0)).rgb / textureLod(uScan, vec3(0.5, 0.5, 4.0), 9.0).rgb, 0.7), 0.42);
  return vec4(mix(tar, vec3(0.72) * wear, paint), on);
}

/**
 * The jet's own shadow (x), taken from a picture of the real shape seen from the sun: wheels, fins and all. It is sharp
 * where the jet nearly touches and blurs with height, because the sun is half a degree wide. y is the skylight the
 * jet hides from the ground under it, which is what makes it sit on the runway.
 */
vec2 jetShade(vec3 at) {
  float high = uJet.y - at.y;
  if (high < 0.0 || high > 420.0) return vec2(1.0);
  vec2 d = at.xz - uJet.xz, q = vec2(dot(d, vec2(-uJetNose.y, uJetNose.x)), dot(d, uJetNose));
  float open = 1.0;
  if (high < 40.0) {
    float belly = max(high - 0.8, 0.3);
    vec2 body = q / (vec2(0.95, 5.6) + belly * 0.9), wing = (q + vec2(0.0, 2.9)) / (vec2(3.0, 2.3) + belly * 0.9);
    open -= 0.7 * exp(-dot(body, body) * 1.1) / (1.0 + belly * belly * 0.1) + 0.42 * exp(-dot(wing, wing) * 1.1) / (1.0 + belly * belly * 0.08);
  }
  vec3 s = (uJetShadeFrom * vec4(at, 1.0)).xyz;
  if (max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.62) return vec2(1.0, max(open, 0.0));
  s.z = clamp(s.z, 0.0, 1.0);
  float wide = clamp(high / uSunDir.y * 0.0047 / 17.0, 0.0011, 0.2);
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, sun = 0.0;
  for (int i = 0; i < JET_TAPS; i++) {
    float r = sqrt((float(i) + 0.5) / float(JET_TAPS)) * wide, a = float(i) * 2.39996 + turn;
    sun += texture(uJetShade, vec3(s.xy + r * vec2(cos(a), sin(a)), s.z));
  }
  return vec2(sun / float(JET_TAPS), max(open, 0.0));
}

const vec3 LUMA = vec3(0.3, 0.6, 0.1);
struct Skin { vec3 color; vec3 relief; };

/**
 * One scanned layer. Its size doubles with distance and the two nearest sizes blend, so the ground keeps the same
 * amount of detail on screen from the runway to the horizon. Each size is turned, which hides the repeats.
 */
Skin skinAt(float layer, vec2 p, vec2 dx, vec2 dy, float tile, float far) {
  float k = floor(far), f = smoothstep(0.2, 0.8, far - k);
  Skin s = Skin(vec3(0.0), vec3(0.0));
  for (int i = 0; i < 2; i++) {
    float share = i == 0 ? 1.0 - f : f;
    if (share < 0.01) continue;
    float size = tile * exp2(k + float(i)), turn = (k + float(i)) * 2.4;
    mat2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) / size;
    vec3 at = vec3(r * p, layer);
    s.color += textureGrad(uScan, at, r * dx, r * dy).rgb * share;
    vec3 relief = textureGrad(uRelief, at, r * dx, r * dy).rgb;
    s.relief += vec3(((relief.xy * 2.0 - 1.0) * (r * size)), relief.z) * share; // slopes turn back with the tile
  }
  return s;
}

/** Real light and shade from the scan, on the colour the satellite saw. \`own\` is how much of the scan's hue comes along. */
vec3 paintWith(vec3 photo, Skin s, float layer, float own) {
  vec3 mean = textureLod(uScan, vec3(0.5, 0.5, layer), 9.0).rgb;
  return mix(photo * s.color / mean, s.color * dot(photo, LUMA) / dot(mean, LUMA), own);
}

/** Shadows of the trees around a point, thrown along the real sun direction. */
float treeShade(vec2 p) {
  float reach = min(length(uSunDir.xz) / uSunDir.y, 3.0);
  vec2 away = -normalize(uSunDir.xz);
  vec2 cell = floor((p - away * reach * 5.0) / uSpacing - 0.5);
  float shade = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 t = treeAt(cell + vec2(i & 1, i >> 1));
    if (t.z <= 0.0) continue;
    bool palm = t.w > 1.5;
    vec2 d = p - t.xy - away * reach * t.z * (palm ? 0.85 : 0.5);
    vec2 q = vec2(dot(d, vec2(-away.y, away.x)), dot(d, away) / (1.0 + 0.35 * reach));
    float r = length(q) / (t.z * (palm ? 0.23 : 0.44)) + (noise(p * 1.3) - 0.5) * 0.5;
    shade *= 1.0 - (palm ? 0.5 : 0.68) * (1.0 - smoothstep(0.65, 1.1, r));
    shade *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, t.z * 0.4, length(p - t.xy)));
  }
  return shade;
}

struct Plan { float shadow; float edge; float side; float dash; float sharp; };
/**
 * What lies on the ground: a building's shadow, metres outside the nearest road's paved edge (below 0 on the road),
 * metres right of its middle, and a wave that runs along it. Sharp around the camera, coarse further away.
 */
Plan planAt(vec2 p, vec2 un) {
  vec2 all = texture(uPlanAll, un).rg;
  vec2 q = (p - uPlanFrame.xy) / uPlanFrame.z;
  float inside = 1.0 - smoothstep(0.42, 0.49, max(abs(q.x), abs(q.y)));
  vec4 near = inside > 0.0 ? texture(uPlan, q + 0.5) : vec4(0.0);
  return Plan(mix(all.r * 0.45, near.r, inside), (0.5 - mix(all.g, near.g, inside)) * 12.0, near.b - 16.0, near.a, inside);
}

/**
 * A road as it is in Ratnagiri: smooth grey tar between cream edge lines, a black crumbled lip, gravel and red earth
 * beside it, then straw and fallen leaves. Lanes have no lines and rougher edges. Returns how paved the point is.
 */
float roadOn(inout vec3 ground, vec2 p, Plan plan, float dist) {
  if (plan.edge > 5.9) return 0.0;
  float half_ = plan.sharp > 0.5 ? clamp(abs(plan.side) - plan.edge, 2.0, 5.5) : 3.0;
  float big = smoothstep(2.4, 2.8, half_); // lined and level; a lane is neither
  float px = max(fwidth(p.x) + fwidth(p.y), 0.02);
  float coarse = noise(p * 0.21), fine = noise(p * 1.1), grit = noise(p * 4.3);
  float close = 1.0 - smoothstep(0.03, 0.22, px); // single stones only show from close by
  float edge = plan.edge + ((coarse - 0.5) * 1.3 + (fine - 0.5) * 0.7 + (grit - 0.5) * 0.3) * mix(1.0, 0.22, big);
  float far = smoothstep(500.0, 2500.0, dist);
  float seen = 1.0 - smoothstep(3000.0, 8000.0, dist);

  // Straw, dry grass and brown leaves on the verge.
  float speck = noise(p * 9.0), pebble = noise(p * 21.0);
  vec3 straw = mix(vec3(0.33, 0.245, 0.13), vec3(0.17, 0.105, 0.065), smoothstep(0.35, 0.7, fine * 0.5 + speck * 0.5)) * (0.75 + 0.5 * mix(0.5, speck, close));
  float verge = smoothstep(1.2, 2.6, edge) * (1.0 - smoothstep(3.6, 5.6, edge + (coarse - 0.5) * 1.6));
  ground = mix(ground, straw, verge * seen * mix(0.8, 0.35, far) * smoothstep(0.2, 0.45, coarse * 0.6 + fine * 0.4));
  // Gravel next to the tar: dark road metal in places, red earth in others, pressed flat by wheels.
  float shoulder = (1.0 - smoothstep(0.9, mix(1.7, 3.4, coarse), edge)) * seen;
  vec3 red = vec3(0.235, 0.105, 0.066), metal = vec3(0.125, 0.098, 0.082);
  vec3 gravel = mix(red, metal, smoothstep(0.38, 0.62, noise(p * 0.13 + 7.0) * 0.6 + fine * 0.4)) * (0.72 + 0.3 * fine + 0.26 * grit);
  gravel *= mix(1.0, 0.55 + 0.9 * pebble, close * 0.75);
  gravel = mix(gravel, vec3(0.33, 0.3, 0.27), close * smoothstep(0.8, 0.88, noise(p * 13.0 + 40.0)) * 0.8);
  ground = mix(ground, gravel, shoulder * mix(0.92, 0.5, far));

  vec3 scan = texture(uScan, vec3(p / 3.1, 4.0)).rgb / textureLod(uScan, vec3(0.5, 0.5, 4.0), 9.0).rgb;
  // One even grey that bleaches with age from one stretch of road to the next.
  float age = noise(p * 0.008 + 40.0);
  vec3 tar = mix(vec3(0.165, 0.163, 0.165), vec3(0.262, 0.252, 0.24), smoothstep(0.2, 0.8, age));
  tar *= mix(vec3(1.0), clamp(scan, 0.6, 1.35), 0.5 * (1.0 - far)) * (0.94 + 0.12 * noise(p * 0.6)) * mix(1.0, 0.86 + 0.28 * pebble, close);
  // A few darker repairs on any road; holes only in lanes.
  tar *= 1.0 - 0.22 * smoothstep(0.8, 0.82, noise(p * 0.27 + 11.0) + (grit - 0.5) * 0.02);
  tar = mix(tar, gravel * 0.8, smoothstep(0.79, 0.85, noise(p * 0.5 + 5.0) + (grit - 0.5) * 0.1) * (1.0 - big));
  if (plan.sharp > 0.5) {
    // Wheels polish two bands a lane, and oil drips between them.
    float lane = abs(abs(plan.side) - half_ * 0.5);
    tar *= 1.0 + 0.07 * (1.0 - smoothstep(0.2, 0.7, abs(lane - 0.75))) - 0.1 * (1.0 - smoothstep(0.1, 0.55, lane)) * (0.5 + fine);
  }
  // Red dust drifts in from the sides.
  tar = mix(tar, red * 0.95, smoothstep(mix(-1.3, -0.7, big), 0.2, edge) * mix(0.5, 0.22, big) * (0.4 + coarse));
  tar *= mix(1.0, 0.42 + 0.3 * grit, smoothstep(-0.22, -0.06, edge) * (1.0 - far));
  if (plan.sharp > 0.9 && half_ > 2.6) {
    float thin = 0.06, soft = max(px * 0.6, 0.02), gain = min(1.0, thin / soft * 1.7);
    float middle = 1.0 - smoothstep(thin, thin + soft, abs(plan.side));
    float dash = smoothstep(0.5 - px * 0.12, 0.5 + px * 0.12, plan.dash);
    float rim = 1.0 - smoothstep(thin * 1.3, thin * 1.3 + soft, abs(plan.edge + 0.38 + (fine - 0.5) * 0.05));
    float worn = 0.62 + 0.38 * smoothstep(0.25, 0.5, fine * 0.5 + grit * 0.5);
    tar = mix(tar, vec3(0.6, 0.55, 0.47), clamp(middle * dash + rim, 0.0, 1.0) * worn * gain);
  }
  float soft = max(px * 0.5, 0.05);
  float on = (1.0 - smoothstep(-soft, soft, edge)) * (1.0 - smoothstep(9000.0, 16000.0, dist));
  on *= mix(1.0, 0.6, (1.0 - plan.sharp) * far); // far lanes half vanish under trees and dust
  ground = mix(ground, tar, on);
  return on;
}

/** Lacy foam: bright threads between round holes, as a spent wave leaves. \`px\` is metres per pixel. */
float lace(vec2 p, float cell, float px) {
  float fine = 1.0 - smoothstep(0.25, 0.8, px / cell);
  if (fine <= 0.0) return 0.34;
  // Bent out of shape and uneven in size, so it never looks like netting.
  p += (vec2(noise(p / cell * 0.55), noise(p / cell * 0.55 + 31.0)) - 0.5) * cell * 2.2;
  vec2 q = p / cell, i = floor(q), f = q - i;
  float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 d = g + vec2(hash(i + g), hash(i + g + 19.7)) * 0.9 - f;
    float r = dot(d, d);
    if (r < a) { b = a; a = r; } else b = min(b, r);
  }
  float gap = sqrt(b) - sqrt(a);
  float thick = 0.1 + 0.4 * noise(q * 0.45 + 9.0);
  return mix(0.34, (1.0 - smoothstep(0.0, thick, gap)) * (0.55 + 0.45 * noise(q * 1.7)), fine);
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

  vec3 coast = texture(uShore, un).rgb;
  float nearShore = (coast.r - 0.5) * 2.0 * uShoreRange;
  float farShore = clamp((texture(uFarHeight, uf).r - 0.6) * 300.0, -uShoreRange, uShoreRange);
  float shore = mix(nearShore, farShore, k);
  // On a beach the last of each wave runs up the sand and slides back.
  float beach = smoothstep(0.2, 0.5, coast.b) * (1.0 - k);
  float still = shore + (noise(p * 0.06) - 0.5) * 5.0 * coast.g;
  float open = (1.0 - k) * smoothstep(0.08, 0.4, coast.g);
  float bend = noise(p * 0.017) * 7.0;
  float run = beach * open * (4.5 + 3.5 * sin(uTime * 0.5 + bend) + 1.6 * (noise(p * 0.16 + uTime * 0.06) - 0.5) * 2.0);
  shore = still - run;
  float soft = max(fwidth(shore), 0.12);
  float isLand = smoothstep(-soft, soft, shore);

  vec2 jet = jetShade(vPos);
  float shade = cloudShade(p) * jet.x;
  vec2 hills = mix(texture(uHills, un).rg, vec2(1.0), k);
  shade *= mix(1.0, hills.r, isLand);
  vec3 color = vec3(0.0);

  vec2 dx = dFdx(p), dy = dFdy(p);
  float dhx = dFdx(vPos.y), dhy = dFdy(vPos.y);
  if (isLand > 0.0) {
    Plan plan = planAt(p, un);
    plan.shadow *= 1.0 - k;
    plan.edge += k * 20.0;
    float lived = textureLod(uPlanAll, un, 3.0).r * (1.0 - k);
    float green = greenness(photo);
    photo = max(mix(vec3(dot(photo, LUMA)), photo, 0.95), 0.0) * vec3(1.0, 0.98, 0.9);
    vec3 ground = photo;
    float steep = smoothstep(0.10, 0.30, 1.0 - n.y + (noise(p * 0.03) - 0.5) * 0.08);
    float fade = 1.0 - smoothstep(9000.0, 22000.0, dist);
    if (fade > 0.0) {
      // Real sand lies where the map has a beach. The rest of the open coast is dark, wave-washed rock.
      float sand = smoothstep(0.3, 0.55, coast.b + (noise(p * 0.09) - 0.5) * 0.22 + (noise(p * 0.5) - 0.5) * 0.1) * (1.0 - k);
      float rocks = open * (1.0 - sand) * (1.0 - smoothstep(6.0, 26.0, still + (noise(p * 0.08) - 0.5) * 16.0));
      steep = max(steep * (1.0 - sand), rocks);
      photo = mix(photo, vec3(0.5, 0.405, 0.285) * (0.86 + 0.28 * noise(p * 0.021)), sand * 0.85);
      photo = mix(photo, vec3(0.085, 0.07, 0.058), rocks * 0.75);
      float mud = (1.0 - sand) * (1.0 - open) * (1.0 - green) * (1.0 - smoothstep(4.0, 22.0, still)) * (1.0 - k);
      photo = mix(photo, vec3(0.17, 0.125, 0.085), mud * 0.6);
      float wood = green * smoothstep(0.55, 0.95, dist / uReach);
      float flat_ = (1.0 - steep * (1.0 - wood)) * (1.0 - sand);
      float dry = smoothstep(0.35, 0.65, noise(p * 0.011) * 0.6 + noise(p * 0.05) * 0.4 + green * 0.5 - 0.12);
      // Between houses the grass is worn down to packed red earth.
      dry *= 1.0 - smoothstep(0.06, 0.3, lived) * 0.85;
      // After the monsoon the open plateau dries to straw, with the red earth showing through.
      float turf = flat_ * (1.0 - green) * (1.0 - smoothstep(0.05, 0.25, lived)) * smoothstep(0.22, 0.5, noise(p * 0.019 + 60.0) * 0.6 + noise(p * 0.09) * 0.4);
      photo = mix(photo, vec3(1.28, 1.1, 0.74) * dot(photo, LUMA) * 1.12, turf * 0.85 * (1.0 - k));
      float bare = flat_ * (1.0 - wood) * (1.0 - dry);
      float stones = smoothstep(0.5, 0.68, noise(p * 0.043 + 3.0) * 0.55 + noise(p * 0.17) * 0.3 + noise(p * 0.7) * 0.15);
      float w[7] = float[7](bare * (1.0 - stones), flat_ * (1.0 - wood) * dry, steep * (1.0 - wood) * (1.0 - sand), sand, 0.0, flat_ * wood, bare * stones);
      float tiles[7] = float[7](9.0, 19.0, 34.0, 7.0, 7.0, 58.0, 8.0);
      float owns[7] = float[7](0.45, 0.2, 0.2, 0.5, 0.0, 0.4, 0.35);
      float far = clamp(log2(dist / 110.0), 0.0, 5.0);
      float close = 1.0 - smoothstep(150.0, 1600.0, dist);
      vec3 sum = vec3(0.0), tilt = vec3(0.0);
      float total = 0.0, hollow = 0.0;
      for (int i = 0; i < 7; i++) {
        #ifdef LITE
        if (w[i] < 0.12) continue;
        #else
        if (w[i] < 0.02) continue;
        #endif
        float l = float(i);
        Skin s;
        vec3 lean;
        if (i == 2) {
          // Cliffs are wrapped from the side, so rock never smears down a steep face.
          float side = smoothstep(0.35, 0.65, abs(n.x) / (abs(n.x) + abs(n.z) + 1e-4));
          #ifdef LITE
          side = step(0.5, side);
          #endif
          s = Skin(vec3(0.0), vec3(0.0));
          lean = vec3(0.0);
          if (side < 0.99) {
            Skin a = skinAt(l, vec2(p.x, -vPos.y * 1.5), vec2(dx.x, -dhx * 1.5), vec2(dy.x, -dhy * 1.5), tiles[i], far);
            s.color += a.color * (1.0 - side); s.relief += a.relief * (1.0 - side);
            lean += vec3(a.relief.x, -a.relief.y, 0.0) * (1.0 - side);
          }
          if (side > 0.01) {
            Skin b = skinAt(l, vec2(p.y, -vPos.y * 1.5), vec2(dx.y, -dhx * 1.5), vec2(dy.y, -dhy * 1.5), tiles[i], far);
            s.color += b.color * side; s.relief += b.relief * side;
            lean += vec3(0.0, -b.relief.y, b.relief.x) * side;
          }
          lean *= 1.5;
        } else {
          s = skinAt(l, p, dx, dy, tiles[i], i == 5 ? max(far - 4.0, 0.0) : far);
          if (i == 5) {
            // Patches of a second, larger copy break up the rows a repeated forest would show from above.
            Skin more = skinAt(l, p.yx + 31.0, dx.yx, dy.yx, 97.0, max(far - 4.0, 0.0));
            float part = smoothstep(0.4, 0.6, noise(p * 0.017) * 0.7 + noise(p * 0.06) * 0.3);
            s.color = mix(s.color, more.color, part) * (0.7 + 0.6 * noise(p * 0.031 + 8.0));
            s.relief = mix(s.relief, more.relief.yxz, part);
          }
          if (i == 3) {
            // Trampled sand has no pattern: a turned second copy and wide soft patches hide the tile.
            Skin more = skinAt(l, p.yx * mat2(0.8, 0.6, -0.6, 0.8) + 17.0, dx.yx, dy.yx, 11.3, far);
            float part = smoothstep(0.35, 0.65, noise(p * 0.13) * 0.6 + noise(p * 0.41) * 0.4);
            s.color = mix(s.color, more.color, part);
            s.color = mix(textureLod(uScan, vec3(0.5, 0.5, l), 9.0).rgb, s.color, mix(0.35, 0.8, close)) * (0.86 + 0.28 * noise(p * 0.067));
            s.relief = mix(mix(s.relief, more.relief, part), vec3(0.0, 0.0, 0.5), 0.4);
          }
          lean = vec3(s.relief.x, 0.0, s.relief.y) * (i == 5 ? 1.0 : 1.4);
        }
        // Higher parts of each layer win where two meet: stones stick out of the sand instead of fading into it.
        float weight = w[i] * (0.25 + s.relief.z);
        sum += paintWith(photo, s, l, owns[i] * mix(0.55, 1.25, close)) * weight;
        tilt += lean * weight;
        hollow += s.relief.z * weight;
        total += weight;
      }
      total = max(total, 1e-3);
      ground = mix(photo, sum / total * mix(0.72, 1.18, hollow / total), fade);
      // Fallen leaves on red earth, thickest under trees and round houses.
      float shed = flat_ * (1.0 - wood) * close * smoothstep(0.42, 0.62, noise(p * 0.07 + 90.0) * 0.55 + noise(p * 0.31) * 0.3 + green * 0.28 + smoothstep(0.03, 0.2, lived) * 0.2);
      if (shed > 0.02) {
        // A second copy, turned and larger, takes over in patches so the repeat never lines up into a grid.
        vec3 leaves = mix(texture(uScan, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / 2.6, LEAVES)).rgb, texture(uScan, vec3(mat2(0.28, -0.96, 0.96, 0.28) * p / 3.7, LEAVES)).rgb, smoothstep(0.4, 0.6, noise(p * 0.43 + 20.0)));
        vec3 usual = textureLod(uScan, vec3(0.5, 0.5, LEAVES), 9.0).rgb;
        leaves = mix(leaves, usual, smoothstep(40.0, 160.0, dist) * 0.7);
        ground = mix(ground, leaves * mix(0.75, 1.15, noise(p * 0.5)) * mix(1.0, dot(photo, LUMA) / 0.12, 0.35), shed * 0.75);
      }
      n = normalize(n + tilt / total * fade);
    }
    // Close by, houses, trees and walls throw their true shadows; further off, simpler drawn ones take over.
    Cast thrown = castOn(vPos, 0.1);
    shade *= thrown.sun;
    plan.shadow *= 1.0 - thrown.houses;
    float drawn = 1.0 - thrown.near * uShadeTrees;
    if (dist < uReach && drawn > 0.0) shade *= mix(1.0, treeShade(p), drawn * (1.0 - smoothstep(0.7, 1.0, dist / uReach)));
    ground *= mix(1.0, 0.72, clamp((slope.b - 0.5) * 2.2, 0.0, 1.0));
    float road = roadOn(ground, p, plan, dist);
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), road * 0.7));
    shade *= 1.0 - plan.shadow * 0.92;
    float nook = 1.0 - 0.4 * lived;
    vec4 paint = dist < 24000.0 ? runwayPaint(p) : vec4(0.0);
    ground = mix(ground, paint.rgb, paint.a);
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), paint.a));
    // Damp sand up to the last high wave, with a film of water on it that mirrors the sky.
    float wobble = (noise(p * 0.11) - 0.5) * 5.0;
    float damp = beach * (1.0 - smoothstep(10.0, 19.0, still + wobble)) + (1.0 - beach) * (1.0 - smoothstep(1.0, 9.0, still));
    float film = beach * (1.0 - smoothstep(4.0, 12.5, still + wobble)) * (0.55 + 0.45 * noise(p * vec2(0.07, 0.23)));
    ground *= mix(1.0, 0.44, damp);
    // The dark line of weed and husks the tide leaves behind.
    float tide = still + wobble * 1.6 + (noise(p * 0.7) - 0.5) * 2.2 - 20.0;
    ground *= 1.0 - 0.5 * beach * open * (1.0 - smoothstep(0.3, 1.3, abs(tide))) * smoothstep(0.35, 0.6, noise(p * 1.7));
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), film));
    float lit = max(dot(n, uSunDir), 0.0) * shade;
    vec3 ambient = skyLight(vec3(n.x * 0.5, 0.85, n.z * 0.5), 6.0) * (0.55 + 0.45 * n.y) * nook * mix(0.45, 1.0, hills.g * hills.g) * jet.y;
    color = ground * (uSunColor * lit * 0.6 + ambient);
    if (film > 0.0) {
      vec3 up = reflect(-view, normalize(n + vec3(noise(p * 0.8) - 0.5, 0.0, noise(p * 0.8 + 7.0) - 0.5) * 0.03));
      float shine = 0.03 + 0.97 * pow(1.0 - clamp(view.y, 0.0, 1.0), 5.0);
      color = mix(color, skyAt(normalize(vec3(up.x, abs(up.y) + 0.02, up.z)), 1.5), shine * film * 0.9);
    }
  }

  if (isLand < 1.0) {
    vec2 drift = uDrift * 0.3 + vec2(uTime * 0.4, uTime * 0.25);
    vec2 s1 = texture(uWaves, (p + drift) / 43.0).rg - 0.5;
    vec2 s2 = texture(uWaves, (mat2(0.8, -0.6, 0.6, 0.8) * p - drift * 1.7) / 190.0).rg - 0.5;
    vec2 s3 = (texture(uWaves, (p + drift * 3.0) / 1310.0).rg + texture(uWaves, (mat2(0.35, 0.94, -0.94, 0.35) * p - drift * 2.0) / 1873.0).rg - 1.0) * 0.7;
    float calm = 1.0 / (1.0 + dist / 1900.0); // far waves blur into an even surface
    vec2 tilt = (s1 * 0.34 * (1.0 - smoothstep(200.0, 1800.0, dist)) + s2 * 0.3 * mix(1.0, 0.12, smoothstep(500.0, 2600.0, dist)) + s3 * 0.22) * mix(0.35, 1.0, max(k, coast.g)) * calm * uWaves10;
    vec3 wn = normalize(vec3(-tilt.x, 1.0, -tilt.y));
    float facing = max(dot(wn, view), 0.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0) * mix(0.62, 1.0, calm);
    vec3 bounce = reflect(-view, wn);
    bounce.y = abs(bounce.y) + 0.02;
    vec3 sky = skyAt(normalize(bounce), 1.0 + 2.0 * (1.0 - calm));

    float shallow = exp(min(shore, 0.0) / 95.0);
    float murk = exp(min(shore, 0.0) / 900.0);
    vec3 body = mix(uDeep, uShallow, shallow * 0.8 + murk * 0.2);
    body = mix(body, photo * 0.8, 0.4 * murk);
    // Waves stir up the sand, so the last stretch before a beach is cloudy, then clear over the bottom.
    float stir = beach * exp(min(shore, 0.0) / 55.0) * (0.7 + 0.5 * noise(p * 0.03 + uTime * 0.02));
    body = mix(body, vec3(0.27, 0.25, 0.165), clamp(stir, 0.0, 0.85));
    body = mix(body, vec3(0.3, 0.235, 0.15), beach * smoothstep(-5.0, 0.0, shore) * 0.8);
    body *= (0.35 + 0.65 * shade) * (uSunColor * max(uSunDir.y, 0.0) * 0.3 + skyAt(vec3(0.0, 1.0, 0.0), 6.0));

    float tight = mix(70.0, 600.0, calm);
    float glint = pow(max(dot(normalize(bounce), uSunDir), 0.0), tight) * tight * 0.011;
    // Each ripple flashes on its own, so the sun's path is a glitter and not one bright patch.
    float flash = smoothstep(0.5, 0.78, noise(p * 1.3 + uTime * 1.9) * 0.6 + noise(p * 3.9 - uTime * 2.7) * 0.4) * 2.6;
    glint *= mix(0.12 + flash, 0.75, smoothstep(250.0, 1400.0, dist));
    // Breakers: each wave stands up, folds over at its front and drags lace behind it. Rocks tear them apart.
    float surf = 0.0;
    float mpp = max(fwidth(p.x), fwidth(p.y));
    if (open > 0.0 && shore > -130.0 && dist < 16000.0) {
      const float LONG = 27.0;
      float reach = still + (noise(p * 0.011 + 2.0) - 0.5) * 34.0 + (noise(p * 0.05) - 0.5) * 7.0;
      float phase = (uTime * 3.6 - reach) / LONG;
      float id = floor(phase), back = (phase - id) * LONG; // metres behind the front
      float zone = smoothstep(-92.0, -34.0, still) * open;
      float whole = smoothstep(0.34, 0.52, noise(p * 0.018 + id * 17.3) * 0.75 + noise(p * 0.09 + id * 5.1) * 0.25 + 0.16 * smoothstep(-50.0, -8.0, still));
      #ifdef LITE
      float threads = lace(p + vec2(id * 9.1, uTime * 0.25), 1.3, mpp);
      #else
      float threads = lace(p + vec2(id * 9.1, uTime * 0.25), 2.4, mpp);
      threads = max(threads, 0.8 * lace(p * mat2(0.8, 0.6, -0.6, 0.8) + 4.0, 0.95, mpp));
      #endif
      float torn = noise(p * 0.55 + uTime * 0.3);
      surf = whole * zone * (smoothstep(3.4, 0.6, back + torn * 2.6) + 0.75 * threads * exp(-back / 7.5));
      surf += zone * (1.0 - beach) * threads * smoothstep(-16.0, -1.0, still) * (0.5 + torn);
      // The sheet of water sliding on the sand, edged with one thin bright line.
      float thin = beach * open;
      surf += thin * (0.85 * smoothstep(-1.5 - mpp, -0.35, shore) * (0.5 + torn) + 0.5 * threads * smoothstep(-15.0, -1.0, shore));
      // From far off the lines are thinner than a pixel; show their average instead of broken dashes.
      surf = mix(min(surf, 1.0), 0.16 * zone + 0.3 * smoothstep(-20.0, -2.0, still) * open, smoothstep(3.0, 14.0, mpp));
      float face = whole * zone * smoothstep(LONG - 5.0, LONG - 0.6, back);
      body *= 1.0 - 0.45 * face;
      fresnel *= 1.0 - 0.6 * max(face, clamp(stir, 0.0, 1.0) * 0.5);
    }
    vec3 sea = mix(body, sky, fresnel) + uSunColor * min(glint * shade * fresnel * 3.2, 2.2);

    // Whitecaps, once the wind is strong enough to break waves in the open.
    vec2 crest = vec2(dot(p, vec2(0.8, 0.6)) * 0.055, dot(p, vec2(-0.6, 0.8)) * 0.16);
    surf += smoothstep(1.2, 2.2, uWaves10) * (1.0 - k) * coast.g * 0.55 * smoothstep(0.66, 0.92, noise(crest + drift * 0.03) * 0.55 + noise(crest * 3.7 - drift * 0.05) * 0.3 + noise(p * 0.9) * 0.15);
    sea = mix(sea, vec3(0.82) * (uSunColor * shade * 0.3 + skyAt(vec3(0.0, 1.0, 0.0), 6.0)), clamp(surf, 0.0, 0.92) * (1.0 - smoothstep(6000.0, 16000.0, dist)));
    color = mix(sea, color, isLand);
  }

  outColor = vec4(throughAir(color, toPoint), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  outColor.a = isLand; // film.ts adds mirror images where this is 0
}
`;
