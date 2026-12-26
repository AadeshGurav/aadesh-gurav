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
/** x and z on the map, height in metres (0 where nothing grows), kind: 0 and 1 broad trees, 2 and 3 palms. */
vec4 treeAt(vec2 cell) {
  float r1 = hash(cell), r2 = hash(cell + 71.3), r3 = hash(cell - 37.7), r4 = hash(cell + 13.1);
  vec2 at = (cell + 0.5 + (vec2(r1, r2) - 0.5) * 0.9) * uSpacing;
  vec2 uv = at / uNearSize + 0.5;
  vec2 d = at - uRunway.xy;
  float along = dot(d, uRunway.zw), across = abs(dot(d, vec2(-uRunway.w, uRunway.z)));
  if (along > -250.0 && along < uRunwaySize.x + 250.0 && across < 90.0) return vec4(at, 0.0, 0.0);
  float shore = (textureLod(uShore, uv, 0.0).r - 0.5) * 2.0 * uShoreRange;
  if (r3 > greenness(textureLod(uNearPhoto, uv, 0.0).rgb) * 0.94 || shore < 9.0 || max(abs(at.x), abs(at.y)) > uNearSize * 0.5 - 800.0) return vec4(at, 0.0, 0.0);
  vec2 built = textureLod(uPlanAll, uv, 0.0).rg;
  if (built.r > 0.3 || built.g > 0.36) return vec4(at, 0.0, 0.0);
  bool palm = r4 < mix(0.72, 0.07, smoothstep(120.0, 520.0, shore));
  float kind = palm ? 2.0 + step(0.5, r1) : step(0.68, r2);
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
uniform sampler2D uNearSlope, uFarSlope, uFarPhoto, uWaves, uPlan, uHills;
uniform vec3 uPlanFrame;
uniform sampler2DArray uScan, uRelief;
uniform float uWaves10;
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
  // A working runway is kept sealed, so the scan's deep cracks only show faintly.
  tar *= mix(vec3(1.0), max(texture(uScan, vec3(across / 7.0, along / 7.0, 4.0)).rgb / textureLod(uScan, vec3(0.5, 0.5, 4.0), 9.0).rgb, 0.62), 0.6);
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
  wing *= smoothstep(-4.6 - soft, -4.6 + soft, q.y) * (1.0 - smoothstep(1.6 - soft, 1.6 + soft, q.y));
  return 1.0 - 0.72 * max(body, wing) / (1.0 + high * 0.006);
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

/** Red: in a building's shadow. Green: above 0.5 on a road. Sharp around the camera, coarse further away. */
vec2 planAt(vec2 p, vec2 un) {
  vec2 all = texture(uPlanAll, un).rg;
  vec2 q = (p - uPlanFrame.xy) / uPlanFrame.z;
  float inside = 1.0 - smoothstep(0.42, 0.49, max(abs(q.x), abs(q.y)));
  return inside > 0.0 ? mix(vec2(all.r * 0.45, all.g), texture(uPlan, q + 0.5).rg, inside) : vec2(all.r * 0.45, all.g);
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
  vec2 hills = mix(texture(uHills, un).rg, vec2(1.0), k);
  shade *= mix(1.0, hills.r, isLand);
  vec3 color = vec3(0.0);

  vec2 dx = dFdx(p), dy = dFdy(p);
  float dhx = dFdx(vPos.y), dhy = dFdy(vPos.y);
  if (isLand > 0.0) {
    vec2 plan = planAt(p, un) * (1.0 - k);
    float lived = textureLod(uPlanAll, un, 3.0).r * (1.0 - k);
    float green = greenness(photo);
    photo = max(mix(vec3(dot(photo, LUMA)), photo, 1.25), 0.0) * vec3(1.0, 0.97, 0.84);
    vec3 ground = photo;
    float steep = smoothstep(0.10, 0.30, 1.0 - n.y + (noise(p * 0.03) - 0.5) * 0.08);
    float fade = 1.0 - smoothstep(9000.0, 22000.0, dist);
    if (fade > 0.0) {
      float sand = (1.0 - smoothstep(16.0, 60.0, shore)) * (1.0 - green) * (1.0 - steep) * (1.0 - smoothstep(4.0, 9.0, vPos.y));
      float wood = green * smoothstep(0.55, 0.95, dist / uReach);
      float flat_ = (1.0 - steep * (1.0 - wood)) * (1.0 - sand);
      float dry = smoothstep(0.35, 0.65, noise(p * 0.011) * 0.6 + noise(p * 0.05) * 0.4 + green * 0.5 - 0.12);
      // Between houses the grass is worn down to packed red earth.
      dry *= 1.0 - smoothstep(0.06, 0.3, lived) * 0.85;
      float bare = flat_ * (1.0 - wood) * (1.0 - dry);
      float stones = smoothstep(0.5, 0.68, noise(p * 0.043 + 3.0) * 0.55 + noise(p * 0.17) * 0.3 + noise(p * 0.7) * 0.15);
      float w[7] = float[7](bare * (1.0 - stones), flat_ * (1.0 - wood) * dry, steep * (1.0 - wood) * (1.0 - sand), sand, 0.0, flat_ * wood, bare * stones);
      float tiles[7] = float[7](9.0, 19.0, 34.0, 13.0, 7.0, 58.0, 8.0);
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
      n = normalize(n + tilt / total * fade);
    }
    if (dist < uReach) shade *= mix(treeShade(p), 1.0, smoothstep(0.7, 1.0, dist / uReach));
    ground *= mix(1.0, 0.72, clamp((slope.b - 0.5) * 2.2, 0.0, 1.0));
    float rough = (noise(p * 0.55) - 0.5) * 0.05;
    float road = smoothstep(0.47, 0.53, plan.g + rough) * (1.0 - smoothstep(9000.0, 16000.0, dist));
    float verge = smoothstep(0.3, 0.46, plan.g + rough * 2.0) * (1.0 - road) * (1.0 - smoothstep(1500.0, 5000.0, dist));
    ground = mix(ground, vec3(0.21, 0.105, 0.06) * (0.75 + 0.5 * noise(p * 0.8)), verge * 0.7);
    vec3 tar = vec3(0.105, 0.1, 0.094) * (0.8 + 0.4 * noise(p * 0.13)) * mix(vec3(1.0), texture(uScan, vec3(p / 6.0, 4.0)).rgb / textureLod(uScan, vec3(0.5, 0.5, 4.0), 9.0).rgb, 0.5);
    ground = mix(ground, tar, road);
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), road * 0.7));
    shade *= 1.0 - plan.r * 0.92;
    float nook = 1.0 - 0.4 * lived;
    vec4 paint = dist < 24000.0 ? runwayPaint(p) : vec4(0.0);
    ground = mix(ground, paint.rgb, paint.a);
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), paint.a));
    float wetSand = 1.0 - smoothstep(0.0, 14.0, shore);
    ground *= 1.0 - 0.35 * wetSand;
    float lit = max(dot(n, uSunDir), 0.0) * shade;
    vec3 ambient = skyAt(vec3(n.x * 0.5, 0.85, n.z * 0.5), 6.0) * (0.55 + 0.45 * n.y) * nook * mix(0.45, 1.0, hills.g * hills.g);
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
    // Each ripple flashes on its own, so the sun's path is a glitter and not one bright patch.
    float flash = smoothstep(0.5, 0.78, noise(p * 1.3 + uTime * 1.9) * 0.6 + noise(p * 3.9 - uTime * 2.7) * 0.4) * 2.6;
    glint *= mix(0.12 + flash, 0.75, smoothstep(250.0, 1400.0, dist));
    vec3 sea = mix(body, sky, fresnel) + uSunColor * min(glint * shade * fresnel * 3.2, 2.2);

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
  outColor.a = isLand; // film.ts adds mirror images where this is 0
}
`;
