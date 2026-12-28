/** Shaders for town.ts. Needs the shared blocks from land-shader.ts. */

import { PHOTO_GLSL } from "./land-shader.ts";
import { SHADE_GLSL } from "./shade.ts";

/** Turns one stock shape into any of the map's buildings: a hipped or gabled house, a sheet-metal shed, a flat block. */
export const BUILDING_GLSL = /* glsl */ `
in float aPart; // 0 wall, 1 roof slope, 2 roof end, 3 stair room, 4 water tank
in vec4 aBox;   // x, z, length, depth
in vec4 aMore;  // which way it faces, ground height, height, kind + a random share
const float SKIRT = 5.0; // walls reach below ground, so none float on a slope
struct Building { vec3 local; vec3 world; vec4 size; float kind; float seed; };

Building buildingVertex() {
  float kind = floor(aMore.w), seed = fract(aMore.w) * 1.001;
  float slope = kind < 0.5 ? 0.56 : kind < 1.5 ? 0.2 : 0.0;
  float rise = min(aBox.w * 0.5 * slope, aMore.z * 0.5);
  float eave = max(aMore.z - rise * 0.6, 2.4);
  float over = kind < 1.5 ? 0.75 : 0.0;
  vec3 p = vec3(position.x * aBox.z, position.y, position.z * aBox.w);
  if (aPart < 0.5) p.y = position.y < 0.5 ? -SKIRT : eave;
  else if (aPart < 2.5) {
    if (position.y > 1.5) {
      float hip = fract(seed * 7.0) < 0.6 ? 0.0 : 1.0;
      p.x = sign(position.x) * max(aBox.z * 0.5 + over - hip * (aBox.w * 0.5 + over), 0.05);
      p.y = kind > 1.5 ? eave - 0.85 : eave + rise;
    } else {
      p.xz += sign(position.xz) * over;
      p.y = kind > 1.5 ? eave - 0.85 : eave - over * rise / (aBox.w * 0.5);
    }
  } else {
    bool room = aPart < 3.5;
    bool has = kind > 1.5 && min(aBox.z, aBox.w) > 6.0 && (room ? eave > 5.5 : true);
    vec2 corner = vec2(fract(seed * 13.0) < 0.5 ? -1.0 : 1.0, fract(seed * 29.0) < 0.5 ? -1.0 : 1.0);
    vec2 at = corner * (room ? aBox.zw * 0.5 - vec2(2.2, 1.9) : aBox.zw * vec2(0.5, -0.5) + vec2(-1.7, 1.7));
    vec3 grow = room ? vec3(3.4, 2.7, 2.8) : vec3(1.0);
    p = has ? vec3(at.x, eave - 0.85, at.y) + position * grow : vec3(0.0, eave - 1.0, 0.0);
  }
  float c = cos(aMore.x), s = sin(aMore.x);
  vec3 world = vec3(aBox.x + p.x * c - p.z * s, aMore.y + p.y, aBox.y + p.x * s + p.z * c);
  return Building(p, world, vec4(aBox.zw, eave, rise), kind, seed);
}
`;

export const TOWN_VERT = /* glsl */ `
#include <common>
${BUILDING_GLSL}
in float aBroken;
uniform float uTime;
flat out float vBroken;
out vec3 vLocal, vPos;
flat out vec4 vSize, vWho;
flat out vec2 vTurn;
void main() {
  Building b = buildingVertex();
  // Tin roofs rattle for a moment after the jet has passed.
  float since = uTime - aBroken;
  if (b.kind > 0.5 && b.kind < 1.5 && aPart > 0.5 && aPart < 2.5 && since > 0.0 && since < 3.0) b.world.y += sin(since * 78.0 + position.x * 5.0 + position.z * 3.0) * 0.09 * exp(-since * 1.6);
  vLocal = b.local;
  vBroken = step(aBroken, uTime);
  vPos = b.world - cameraPosition;
  vSize = b.size;
  vWho = vec4(b.kind, b.seed, aPart, aMore.y);
  vTurn = vec2(cos(aMore.x), sin(aMore.x));
  vec2 d = b.world.xz - cameraPosition.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(b.world - vec3(0.0, dot(d, d) / 12742000.0, 0.0), 1.0);
  if (b.kind > 2.5) gl_Position = vec4(0.0); // a landmark: landmarks.ts draws it
}
`;

export const townFrag = (air: string, cloud: string) => /* glsl */ `
precision highp float;
precision highp sampler2DArray;
${air}
${cloud}
${SHADE_GLSL}
uniform sampler2D uHills, uNearPhoto;
uniform sampler2DArray uScan;
${PHOTO_GLSL}
uniform float uNearSize;
in vec3 vLocal, vPos;
flat in vec4 vSize, vWho;
flat in vec2 vTurn;
flat in float vBroken;
out vec4 outColor;
#define gl_FragColor outColor

float line(float v, float at, float half_, float px) { return 1.0 - smoothstep(half_ - px * 0.5, half_ + px * 0.5 + 1e-4, abs(v - at)); }
float pane(vec2 q, vec2 half_, vec2 px) { return line(q.x, 0.0, half_.x, px.x) * line(q.y, 0.0, half_.y, px.y); }

const vec3 PAINT[8] = vec3[8](vec3(0.62, 0.57, 0.46), vec3(0.66, 0.65, 0.61), vec3(0.6, 0.47, 0.22), vec3(0.58, 0.34, 0.28), vec3(0.3, 0.46, 0.52), vec3(0.4, 0.52, 0.38), vec3(0.55, 0.42, 0.33), vec3(0.42, 0.41, 0.39));

/** A dim room behind the glass, found by following the eye's ray to its back wall, floor, ceiling or sides. */
vec3 roomAt(vec2 q, vec2 room, vec3 ray, float r) {
  vec3 size = vec3(room, 3.6);
  vec3 at = vec3(q, 0.0);
  vec3 inv = 1.0 / (abs(ray) + 1e-4);
  vec3 to = vec3(ray.x > 0.0 ? size.x * 0.5 - at.x : size.x * 0.5 + at.x, ray.y > 0.0 ? size.y * 0.5 - at.y : size.y * 0.5 + at.y, size.z) * inv;
  float t = min(to.x, min(to.y, to.z));
  float deep = clamp(t * abs(ray.z) / size.z, 0.0, 1.0);
  vec3 tint = mix(vec3(0.42, 0.38, 0.3), vec3(0.3, 0.4, 0.42), r);
  float side = t == to.z ? 0.8 : t == to.y ? (ray.y > 0.0 ? 1.0 : 0.5) : 0.65;
  return tint * side * mix(0.55, 0.1, deep);
}

void main() {
  float dist = length(vPos);
  vec3 view = -vPos / dist;
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (dot(n, view) < 0.0) n = -n;
  vec3 flat_ = n;
  vec3 ln = vec3(n.x * vTurn.x + n.z * vTurn.y, n.y, n.z * vTurn.x - n.x * vTurn.y);
  vec2 p = vPos.xz + cameraPosition.xz;
  float kind = vWho.x, seed = vWho.y, part = vWho.z;
  float r1 = fract(seed * 91.7), r2 = fract(seed * 37.3), r3 = fract(seed * 151.1);
  vec3 photo = textureLod(uNearPhoto, p / uNearSize + 0.5, 1.0).rgb;
  float bright = clamp(dot(photo, vec3(0.3, 0.6, 0.1)) / 0.16, 0.65, 1.5);
  vec3 color;
  float shine = 0.0, glass = 0.0, sky = 1.0;

  if (part > 3.5) {
    color = r1 < 0.7 ? vec3(0.018) : vec3(0.5, 0.5, 0.48);
    shine = 0.25;
  } else if (abs(ln.y) > 0.08 && part > 0.5) {
    // Roofs. The satellite's brightness carries over, so a pale roof on the photo stays pale here.
    float across = abs(ln.x) > abs(ln.z) ? vLocal.z : vLocal.x, down = abs(ln.x) > abs(ln.z) ? vLocal.x : vLocal.z;
    vec2 px = vec2(fwidth(across), fwidth(down)) + 1e-4;
    float old = noise(p * 0.9) * 0.55 + noise(p * 3.1) * 0.45;
    if (kind < 0.5) {
      // Mangalore tiles: rows of clay, darkened by moss.
      vec3 clay = mix(vec3(0.33, 0.115, 0.06), vec3(0.2, 0.095, 0.06), r1);
      color = mix(clay, vec3(0.075, 0.06, 0.045), smoothstep(0.35, 0.8, old) * mix(0.25, 0.85, r2));
      float row = fract(down / 0.34), tile = fract(across / 0.24);
      color *= mix(1.0, 0.62 + 0.55 * row, clamp(1.4 - px.y / 0.17, 0.0, 1.0));
      color *= mix(1.0, 0.8 + 0.35 * sin(tile * 3.14159), clamp(1.4 - px.x / 0.12, 0.0, 1.0));
      color *= mix(1.0, 0.8 + 0.4 * hash(floor(vec2(across / 0.24, down / 0.34)) + seed), clamp(1.4 - px.y / 0.17, 0.0, 1.0));
      // Gaps where tiles were blown off: dark, with the wooden battens showing.
      if (vBroken > 0.5 && noise(vec2(floor(across / 0.24), floor(down / 0.34)) * 0.31 + seed * 90.0) > 0.77) color = mix(vec3(0.022, 0.018, 0.015), vec3(0.16, 0.1, 0.06), line(row, 0.5, 0.13, px.y / 0.34));
    } else if (kind < 1.5) {
      vec3 sheet = r1 < 0.34 ? vec3(0.09, 0.2, 0.36) : r1 < 0.72 ? vec3(0.34, 0.35, 0.36) : r1 < 0.86 ? vec3(0.32, 0.1, 0.065) : vec3(0.13, 0.27, 0.19);
      bool wide = vSize.x * vSize.y > 420.0; // factory sheds have paler, newer sheets
      if (wide) sheet = r1 < 0.6 ? vec3(0.5, 0.49, 0.45) : r1 < 0.85 ? vec3(0.2, 0.33, 0.46) : vec3(0.42, 0.43, 0.44);
      color = mix(sheet, vec3(0.2, 0.09, 0.045), smoothstep(0.52, 0.85, old) * r2 * (wide ? 0.35 : 1.0));
      n = normalize(n + vec3(vTurn.x, 0.0, vTurn.y) * sin(across * 28.0) * 0.32 * clamp(1.5 - px.x / 0.09, 0.0, 1.0));
      color *= 1.0 - 0.3 * line(fract(across / 1.05), 0.5, 0.02, px.x) * clamp(1.5 - px.x / 0.2, 0.0, 1.0);
      shine = 0.35;
    } else {
      vec3 slab = r1 < 0.3 ? vec3(0.42, 0.41, 0.39) : r1 < 0.8 ? vec3(0.25, 0.24, 0.225) : vec3(0.3, 0.17, 0.13);
      color = slab * (0.72 + 0.5 * old) * (1.0 - 0.45 * smoothstep(0.55, 0.8, noise(p * 0.31 + seed * 50.0)));
      float edge = min(vSize.x * 0.5 - abs(vLocal.x), vSize.y * 0.5 - abs(vLocal.z));
      sky = mix(0.55, 1.0, smoothstep(0.0, 1.4, edge));
    }
    color *= bright;
  } else {
    // Walls, laid out in real floors and window bays.
    bool endWall = abs(ln.x) > abs(ln.z);
    float wide = endWall ? vSize.y : vSize.x, u = endWall ? vLocal.z : vLocal.x, v = vLocal.y;
    float eave = vSize.z;
    float floors = max(1.0, floor(eave / 3.05 + 0.25)), tall = (kind > 1.5 ? eave - 0.85 : eave) / floors;
    float bays = max(1.0, floor(wide / 2.9)), bay = wide / bays;
    vec2 cell = vec2(floor((u + wide * 0.5) / bay), floor(v / tall));
    vec2 q = vec2(mod(u + wide * 0.5, bay) - bay * 0.5, mod(v, tall) - tall * 0.52);
    vec2 px = vec2(fwidth(u), fwidth(v)) + 1e-4;
    float r = hash(cell + vec2(seed * 517.0, endWall ? 31.0 : ln.z > 0.0 ? 7.0 : 0.0));

    color = PAINT[int(r1 * 7.99)] * mix(0.85, 1.12, r2);
    bool stone = floors < 1.5 && r3 < 0.3;
    bool tin = kind > 0.5 && kind < 1.5 && vSize.x * vSize.y <= 420.0 && r3 > 0.42;
    float along = (endWall ? u + seed * 7.0 : u), carve = clamp(1.5 - px.y / 0.03, 0.0, 1.0);
    if (stone) {
      // Bare laterite blocks, the way old Konkan houses are built.
      color = texture(uScan, vec3(along / 1.68, v / 1.68, LATERITE)).rgb * mix(0.85, 1.2, r2);
      n = carved(n, vPos, dot(color, vec3(0.3, 0.6, 0.1)), 0.09 * carve);
    } else if (!tin) {
      // Plaster under the paint; about a quarter were never painted.
      vec3 coat = texture(uScan, vec3(along / 4.6, v / 4.6, PLASTER)).rgb;
      if (r2 > 0.76) color = coat * mix(0.7, 1.05, r1);
      else color *= coat / vec3(0.34, 0.325, 0.305);
    }
    if (tin) {
      // Workshops and stores: painted sheets a metre wide, mostly red and blue, standing on a row of laterite blocks.
      float strip = floor(u / 1.02 + 0.5), pick = hash(vec2(strip, seed * 311.0));
      vec3 red = vec3(0.17, 0.042, 0.042), blue = vec3(0.065, 0.15, 0.3), zinc = vec3(0.3, 0.31, 0.31);
      color = r1 < 0.55 ? (pick < 0.42 ? red : blue) : r1 < 0.75 ? blue : r1 < 0.88 ? zinc : red;
      color = mix(color, r1 < 0.55 ? mix(red, blue, 0.58) : color, clamp(px.x / 0.8 - 0.4, 0.0, 1.0));
      n = normalize(n + (endWall ? vec3(-vTurn.y, 0.0, vTurn.x) : vec3(vTurn.x, 0.0, vTurn.y)) * sin(u * 25.1) * 0.45 * clamp(1.5 - px.x / 0.09, 0.0, 1.0));
      color *= 1.0 - 0.45 * line(fract(u / 1.02 + 0.5), 0.0, 0.02, px.x) * clamp(1.5 - px.x / 0.15, 0.0, 1.0);
      color = mix(color, vec3(0.16, 0.07, 0.035), smoothstep(0.62, 0.9, noise(vec2(u * 1.1, v * 0.5) + seed * 40.0)) * r2);
      shine = 0.22;
      // A double door in one brighter sheet.
      float gap = line(u, 0.0, 1.35, px.x) * line(v, 1.25, 1.15, px.y) * step(0.0, endWall ? -1.0 : ln.z);
      color = mix(color, vec3(0.09, 0.22, 0.46) * (1.0 - 0.7 * line(u, 0.0, 0.02, px.x)), gap);
      if (v < 0.22) { color = texture(uScan, vec3(along / 1.68, v / 1.68, LATERITE)).rgb; shine = 0.0; }
    }
    bool shed = kind > 0.5 && kind < 1.5 && vSize.x * vSize.y > 420.0;
    float sheetWall = 0.0, gate = 0.0;
    if (shed) {
      // Factory sheds as in the Ratnagiri industrial estate: ribbed sheets, often in blue and white bands, over a low wall.
      float base = 1.1 + 1.6 * step(0.7, r1);
      sheetWall = smoothstep(base - px.y, base + px.y, v);
      float band = smoothstep(-px.x, px.x, abs(fract(u / 2.1) - 0.5) * 2.1 - 0.525);
      vec3 blue = vec3(0.03, 0.17, 0.42), cream = vec3(0.6, 0.59, 0.53);
      vec3 ribs = r1 < 0.5 ? mix(cream, mix(blue, cream, band), clamp(1.6 - px.x / 1.2, 0.0, 1.0) * 0.5 + 0.5) : r1 < 0.7 ? cream : vec3(0.085, 0.11, 0.15);
      ribs *= 1.0 + 0.16 * sin(u * 26.0) * clamp(1.5 - px.x / 0.1, 0.0, 1.0);
      color = mix(vec3(0.5, 0.48, 0.44) * mix(0.85, 1.1, r2), ribs, sheetWall);
      shine = 0.25 * sheetWall;
      // A tall sliding door in the middle of one end, half open.
      vec2 door = vec2(min(vSize.y * 0.2, 2.8), min(eave * 0.8, 4.6));
      if (endWall) gate = line(u, 0.0, door.x, px.x) * line(v, door.y * 0.5, door.y * 0.5, px.y);
      color = mix(color, u * ln.x > 0.0 ? vec3(0.02) : vec3(0.2, 0.21, 0.22) * (1.0 + 0.2 * sin(v * 30.0) * clamp(1.5 - px.y / 0.1, 0.0, 1.0)), gate);
    }
    // Four months of monsoon: dark streaks from the top, red splash at the foot.
    float streak = noise(vec2(u * 2.3 + seed * 90.0, v * 0.16)) * 0.6 + noise(vec2(u * 7.0, v * 0.4)) * 0.4;
    float topDown = 1.0 - clamp((eave - v) / max(tall * 1.6, 3.0), 0.0, 1.0);
    color *= 1.0 - (kind > 1.5 ? 0.62 : shed || tin ? 0.2 : 0.3) * smoothstep(0.42, 0.85, streak * (0.55 + 0.6 * topDown)) * mix(0.5, 1.0, r3);
    color = mix(color, vec3(0.2, 0.095, 0.055), (1.0 - smoothstep(0.1, 1.1 + noise(vec2(u, seed)) * 0.7, v)) * 0.65);

    bool gable = v > eave;
    bool ground = cell.y < 0.5;
    bool shop = ground && floors > 1.5 && r3 > 0.45 && !endWall;
    float has = gable || v < 0.0 || part > 2.5 || (kind > 1.5 && v > tall * floors) || shed || tin ? 0.0 : shop ? 1.0 : step(0.22, r);
    vec2 half_ = shop ? vec2(bay * 0.42, tall * 0.36) : ground && r > 0.85 ? vec2(0.55, tall * 0.42) : vec2(min(0.75, bay * 0.3), 0.62);
    vec2 at = shop || (ground && r > 0.85) ? vec2(q.x, q.y + tall * 0.52 - half_.y - 0.05) : q;
    float close = clamp(1.6 - max(px.x, px.y) / 0.5, 0.0, 1.0);
    float opening = has * pane(at, half_, px);
    if (close > 0.0) {
      float frame = has * pane(at, half_ + 0.09, px) - opening;
      color = mix(color, stone ? vec3(0.2, 0.12, 0.07) : vec3(0.6), clamp(frame, 0.0, 1.0) * 0.8 * close);
      // A concrete sunshade over each window, and its shadow.
      if (!shop) {
        float shadeOver = has * line(at.x, 0.0, half_.x + 0.25, px.x);
        color = mix(color, color * 1.25 + 0.04, shadeOver * line(at.y, half_.y + 0.22, 0.06, px.y) * close);
        color *= 1.0 - 0.45 * shadeOver * line(at.y, half_.y + 0.02, 0.13, px.y + 0.12) * close * max(ln.y + 1.0, 0.0);
      }
      if (floors > 1.5) color *= 1.0 + 0.18 * line(mod(v + 0.1, tall), 0.1, 0.09, px.y) - 0.22 * line(mod(v + 0.32, tall), 0.1, 0.09, px.y);
    }
    // Balconies on every third stack of flats.
    if (floors > 2.5 && has > 0.0 && mod(cell.x + floor(r2 * 3.0), 3.0) < 0.5 && cell.y > 0.5) {
      float rail = line(q.x, 0.0, bay * 0.46, px.x) * line(q.y, -tall * 0.27, tall * 0.17, px.y);
      color = mix(color, PAINT[int(r3 * 7.99)] * 0.85, rail);
      opening = max(opening * (1.0 - rail), line(q.x, 0.0, bay * 0.4, px.x) * line(q.y, tall * 0.12, tall * 0.21, px.y));
    }
    glass = opening;
    vec3 behind = vec3(0.045, 0.05, 0.055);
    #ifndef LITE
    if (glass > 0.0 && dist < 420.0) {
      vec3 look = -vec3(view.x * vTurn.x + view.z * vTurn.y, view.y, view.z * vTurn.x - view.x * vTurn.y);
      vec3 ray = endWall ? vec3(look.z, look.y, abs(look.x)) : vec3(look.x, look.y, abs(look.z));
      behind = mix(roomAt(q, vec2(bay, tall), ray, r), behind, smoothstep(250.0, 420.0, dist));
      if (!shop) behind *= 1.0 - 0.75 * line(fract(at.x / 0.13), 0.5, 0.1, px.x / 0.13) * clamp(1.5 - px.x / 0.06, 0.0, 1.0);
    }
    #endif
    if (shop) behind = mix(behind, vec3(0.16, 0.2, 0.24) * (0.7 + 0.5 * step(0.5, fract(v / 0.12))), step(r, 0.45));
    if (vBroken > 0.5 && glass > 0.0 && fract(r * 17.0) < 0.85) {
      // Broken: a dark hole, with a few teeth of glass left round the frame.
      vec2 rim = (half_ - abs(at)) / half_;
      float angle = atan(at.y, at.x) * 2.6 + r * 40.0;
      float teeth = 0.08 + 0.42 * abs(fract(angle) - 0.5) * (0.4 + hash(vec2(floor(angle), r * 90.0)));
      float left = 1.0 - smoothstep(teeth, teeth + 0.03 + px.x, min(rim.x, rim.y));
      behind = mix(behind * 0.35, behind + 0.06, left);
      color = mix(color, behind, glass);
      glass *= left;
    } else color = mix(color, behind, glass);
    if (shop && r > 0.45) glass *= 0.3;
    n = normalize(mix(n, flat_, opening)); // panes are smooth, whatever the wall round them is made of
    sky = mix(0.5, 1.0, smoothstep(-0.5, 5.0, v)) * (kind < 1.5 ? mix(0.55, 1.0, smoothstep(0.0, 1.1, eave - v)) : 1.0);
  }

  vec2 hills = textureLod(uHills, p / uNearSize + 0.5, 0.0).rg;
  float open = cloudShade(p) * hills.r;
  float shade = open * castOn(vPos + cameraPosition + flat_ * 0.12, 0.3).sun;
  float lit = max(dot(n, uSunDir), 0.0) * shade;
  vec3 ambient = skyLight(vec3(n.x * 0.7, max(n.y, 0.0) * 0.8 + 0.25, n.z * 0.7), 5.0) * (0.6 + 0.4 * n.y) * sky * mix(1.0, hills.g, 0.5);
  vec3 bounce = earthLight(n.y, open) * mix(0.45, 1.0, sky);
  vec3 lightOut = color * (uSunColor * lit * 0.6 + ambient + bounce);

  vec3 mirror = reflect(-view, n);
  float fresnel = 0.04 + 0.96 * pow(1.0 - max(dot(n, view), 0.0), 5.0);
  mirror.y = abs(mirror.y) + 0.03;
  lightOut += skyAt(normalize(mirror), 2.0) * fresnel * max(glass * 0.9, shine * 0.5);
  float glint = max(dot(normalize(mirror), uSunDir), 0.0);
  lightOut += uSunColor * shade * (glass * pow(glint, 900.0) * 9.0 + shine * pow(glint, 40.0) * 0.12);

  outColor = vec4(throughAir(lightOut, vPos), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
