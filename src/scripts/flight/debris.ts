/**
 * Everything thrown into the air: dust off the land, spray off the sea, broken glass, tyre smoke, and the crash.
 * One pool of small cards; the graphics card moves them, so only new ones cost anything.
 */

import { CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector3, type IUniform } from "three";
import type { FlightState, World } from "./flight.ts";
import { AIR_GLSL, GROUND_GLSL } from "./land-shader.ts";
import { EDGE_BLEND } from "./map-data.ts";

const PUFF = 0;
const SPRAY = 1;
const GLASS = 2;
const FIRE = 3;
const LEAF = 4;

const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export function createDebris(shared: Record<string, IUniform>, lite: boolean) {
  const room = lite ? 600 : 1600;
  const share = lite ? 0.45 : 1;
  const card = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", card.getAttribute("position"));
  geometry.setIndex(card.getIndex());
  const slots = ["aFrom", "aMove", "aLook", "aTint"].map((name) => {
    const slot = new InstancedBufferAttribute(new Float32Array(room * 4).fill(-1e3), 4);
    geometry.setAttribute(name, slot);
    return slot;
  });
  geometry.instanceCount = room;

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    transparent: true,
    defines: { EDGE_FROM: EDGE_BLEND[0].toFixed(1), EDGE_TO: EDGE_BLEND[1].toFixed(1) },
    depthWrite: false,
    // Colour arrives already weighted by how solid it is, so smoke can cover and fire can glow in one draw.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: shared,
    vertexShader: /* glsl */ `
      in vec4 aFrom; // where, and when
      in vec4 aMove; // how fast, and for how long
      in vec4 aLook; // size at the start and end, kind, a random share
      in vec4 aTint;
      uniform float uTime;
      ${GROUND_GLSL}
      out float vUp; // how far clear of the ground or sea, 0 to 1
      out vec2 vAt;
      out vec3 vPos;
      flat out vec4 vTint;
      flat out vec3 vWho;
      flat out vec3 vFace;
      void main() {
        float t = uTime - aFrom.w, age = t / aMove.w;
        gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
        if (t < 0.0 || age >= 1.0) return;
        int kind = int(aLook.z + 0.5);
        float drag = kind == ${LEAF} ? 1.4 : kind == ${GLASS} ? 0.5 : kind == ${SPRAY} ? 1.1 : 1.7;
        vec3 p = aFrom.xyz + aMove.xyz * (1.0 - exp(-drag * t)) / drag;
        p.y -= (kind == ${LEAF} ? 0.0 : kind == ${GLASS} ? 4.9 : kind == ${SPRAY} ? 3.2 : -0.35) * t * t;
        // Leaves flutter down at a steady pace.
        if (kind == ${LEAF}) p += vec3(sin(t * 5.0 + aLook.w * 50.0) * 0.5, -1.5 * t, cos(t * 4.0 + aLook.w * 70.0) * 0.5);
        vec3 back = normalize(cameraPosition - p);
        vec3 right = normalize(vec3(back.z, 0.0, -back.x) + vec3(1e-5, 0.0, 0.0)), up = cross(back, right);
        float turn = aLook.w * 6.2832 + (kind == ${GLASS} ? t * (8.0 + aLook.w * 14.0) : t * (aLook.w - 0.5) * 0.9);
        vec2 q = vec2(position.x * cos(turn) - position.y * sin(turn), position.x * sin(turn) + position.y * cos(turn));
        vFace = back;
        if (kind == ${GLASS} || kind == ${LEAF}) {
          // Shards tumble, so they thin out and flash as they catch the sun.
          float flip = t * (6.0 + aLook.w * 9.0) + aLook.w * 40.0;
          q.y *= cos(flip);
          vFace = normalize(back * cos(flip) + up * sin(flip));
        }
        float size = mix(aLook.x, aLook.y, 1.0 - pow(1.0 - age, 2.2));
        p += (right * q.x + up * q.y) * size;
        vAt = position.xy;
        vUp = (p.y - max(groundAt(p.xz), 0.0)) / clamp(size * 0.4, 0.05, 2.5);
        vPos = p - cameraPosition;
        vTint = aTint;
        vWho = vec3(aLook.z, aLook.w, age);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${AIR_GLSL}
      in float vUp;
      in vec2 vAt;
      in vec3 vPos;
      flat in vec4 vTint;
      flat in vec3 vWho, vFace;
      out vec4 outColor;
      #define gl_FragColor outColor
      float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        int kind = int(vWho.x + 0.5);
        float age = vWho.z, near = smoothstep(1.5, 7.0, length(vPos));
        vec3 light = uSunColor * 0.42 + skyAt(vec3(0.0, 1.0, 0.0), 6.0);
        vec3 color;
        float solid;
        if (kind == ${GLASS}) {
          vec2 q = vAt + 0.35 * vec2(vWho.y - 0.5, fract(vWho.y * 7.0) - 0.5);
          if (q.x + q.y * 0.4 > 0.5 || q.y - q.x * 0.7 > 0.55 || -q.y - q.x * 0.3 > 0.6) discard;
          vec3 bounce = reflect(normalize(vPos), vFace);
          color = skyAt(normalize(vec3(bounce.x, abs(bounce.y) + 0.05, bounce.z)), 1.0) * 0.9 + uSunColor * pow(max(dot(bounce, uSunDir), 0.0), 24.0) * 5.0;
          solid = 0.55 * (1.0 - smoothstep(0.8, 1.0, age));
        } else if (kind == ${LEAF}) {
          if (abs(vAt.x) > 0.42 * (1.0 - vAt.y * vAt.y)) discard;
          color = vTint.rgb * light * (0.6 + 0.4 * abs(dot(vFace, uSunDir)));
          solid = 1.0 - smoothstep(0.85, 1.0, age);
        } else {
          vec2 seed = vWho.y * vec2(71.0, 39.0);
          float lump = noise(vAt * 2.1 + seed + age * 0.8) * 0.6 + noise(vAt * 5.3 - seed - age * 1.3) * 0.4;
          float r = length(vAt) + (lump - 0.5) * 0.75;
          float puff = 1.0 - smoothstep(0.25, 0.95, r);
          solid = puff * mix(0.55, 1.15, lump) * vTint.a * pow(1.0 - age, 1.4) * smoothstep(0.0, 0.05, age);
          if (kind == ${FIRE}) {
            float heat = puff * (1.0 - age) * lump * 2.0;
            color = mix(vec3(0.05, 0.045, 0.04) * light, vec3(1.0, 0.24, 0.035) * 1.5 + vec3(1.0, 0.55, 0.16) * heat * heat * 2.2, smoothstep(0.2, 0.7, heat));
          } else {
            // Lit from the sun's side, darker underneath.
            color = vTint.rgb * light * (0.62 + 0.5 * lump + 0.22 * vAt.y);
          }
          // Thins out where it meets the ground, or the card would end in a straight line there.
          solid *= smoothstep(0.0, 1.0, vUp);
          if (kind == ${SPRAY}) solid *= 0.45 + 0.9 * smoothstep(0.35, 0.75, noise(vAt * 13.0 + seed));
        }
        solid = clamp(solid, 0.0, 1.0) * near;
        if (solid < 0.004) discard;
        outColor = vec4(kind == ${FIRE} ? color : throughAir(color, vPos), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        outColor = vec4(outColor.rgb * solid, solid);
      }`,
  });
  card.dispose();
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;

  let next = 0;
  let clock = 0;
  let owed = 0;
  let phase: FlightState["phase"] = "air";
  const throwOne = (kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, from: number, to: number, tint: readonly number[], solid: number, wait = 0) => {
    const values = [[x, y, z, clock + wait], [vx, vy, vz, life], [from, to, kind, Math.random()], [tint[0], tint[1], tint[2], solid]];
    slots.forEach((slot, k) => {
      (slot.array as Float32Array).set(values[k], next * 4);
      slot.addUpdateRange(next * 4, 4);
      slot.needsUpdate = true;
    });
    next = (next + 1) % room;
  };
  const many = (count: number, each: () => void) => {
    for (let i = 0; i < Math.ceil(count * share); i++) each();
  };

  const EARTH = [0.36, 0.2, 0.125];
  const WATER = [0.86, 0.92, 0.96];
  const TAR = [0.42, 0.4, 0.38];
  const SAND = [0.5, 0.42, 0.3];
  const nose = new Vector3();
  let fuel = 0;

  return {
    mesh,
    /** Leaves, or bits of palm frond, torn off at a point and carried by the wind there. */
    leaves(x: number, y: number, z: number, windX: number, windZ: number, palm: boolean, count: number) {
      many(count, () => {
        const dry = Math.random() < 0.3;
        const size = palm ? between(0.18, 0.42) : between(0.09, 0.2);
        throwOne(LEAF, x + between(-1.8, 1.8), y + between(-1, 1), z + between(-1.8, 1.8), windX * between(0.4, 1.1) + between(-3, 3), between(0, 5), windZ * between(0.4, 1.1) + between(-3, 3), between(2, 4.5), size, size, dry ? [0.42, 0.26, 0.1] : palm ? [0.24, 0.3, 0.09] : [0.1, 0.17, 0.05], 1);
      });
    },
    /** Dust shaken off a roof or a wall. */
    dust(x: number, y: number, z: number, windX: number, windZ: number, count: number, wait = 0) {
      many(count, () => throwOne(PUFF, x + between(-3, 3), y + between(-0.5, 1), z + between(-3, 3), windX * between(0.2, 0.7) + between(-2, 2), between(0, 4), windZ * between(0.2, 0.7) + between(-2, 2), between(1.2, 2.8), between(0.6, 1.4), between(3, 7), [0.5, 0.43, 0.36], 0.4, wait));
    },
    /** Burning wreckage: call every frame with where it lies. */
    burn(dt: number, places: readonly Vector3[], age: number) {
      if (age > 40) return;
      fuel += dt * (lite ? 18 : 40);
      for (; fuel >= 1; fuel--) {
        const { x, y, z } = places[Math.floor(Math.random() * places.length)];
        if (y < 0.2) continue;
        const strong = Math.max(0.35, 1 - age / 30);
        if (Math.random() < 0.5) throwOne(FIRE, x + between(-1.4, 1.4), y + between(0, 0.8), z + between(-1.4, 1.4), between(-1, 1), between(3, 7), between(-1, 1), between(0.5, 1.2), between(1.2, 2.2) * strong, between(2.6, 5) * strong, EARTH, 1);
        else throwOne(PUFF, x + between(-1, 1), y + 3.5, z + between(-1, 1), between(-1, 3), between(7, 12), between(-1, 2), between(4, 8), 1.5, between(8, 17) * strong, [0.07, 0.065, 0.06], 0.75);
      }
    },
    /** `sea` says if the point is water, `surface` what kind of ground it is. */
    update(elapsed: number, dt: number, s: FlightState, ground: (x: number, z: number) => number, sea: (x: number, z: number) => boolean, surface: World["surface"]) {
      clock = elapsed;
      for (const slot of slots) slot.clearUpdateRanges();
      nose.set(0, 0, -1).applyQuaternion(s.attitude);
      const { x, z } = s.position;
      const floor = ground(x, z);

      if (s.phase === "crashed" && phase !== "crashed") {
        const wet = sea(x, z);
        const vx = nose.x * 22;
        const vz = nose.z * 22;
        many(wet ? 14 : 46, () => throwOne(FIRE, x + between(-4, 4), s.position.y + between(0, 4), z + between(-4, 4), vx * Math.random() + between(-16, 16), between(4, 26), vz * Math.random() + between(-16, 16), between(0.7, 1.9), between(2, 4), between(8, 15), EARTH, 1));
        if (wet) many(90, () => throwOne(SPRAY, x + between(-6, 6), floor + 1, z + between(-6, 6), vx * Math.random() + between(-20, 20), between(6, 46), vz * Math.random() + between(-20, 20), between(2, 5), between(2, 5), between(12, 26), WATER, 0.85, between(0, 0.25)));
        // On land the blast sweeps a ring of dust outwards, leaving the middle clear so the wreck can be seen.
        else many(54, () => {
          const way = Math.random() * Math.PI * 2;
          const out = between(16, 46);
          throwOne(PUFF, x + Math.cos(way) * 5, floor + 0.6, z + Math.sin(way) * 5, vx * 0.5 + Math.cos(way) * out, between(1, 7), vz * 0.5 + Math.sin(way) * out, between(1, 2.4), between(1, 2.5), between(6, 13), Math.random() < 0.3 ? [0.12, 0.1, 0.09] : EARTH, 0.5, between(0, 0.1));
        });
      } else if (s.phase === "ground" && phase === "air") {
        many(26, () => throwOne(PUFF, x + between(-2.5, 2.5), floor + 0.3, z + between(-2.5, 2.5), nose.x * s.speed * 0.35 + between(-4, 4), between(0.5, 3), nose.z * s.speed * 0.35 + between(-4, 4), between(0.8, 1.8), 0.7, between(3, 6), surface(x, z) === "paved" ? TAR : surface(x, z) === "sand" ? SAND : EARTH, 0.6));
      }
      phase = s.phase;
      if (s.phase === "crashed" || s.speed < 30) return;

      // The jet drags a wall of air behind it; close to the surface that air picks up whatever lies there.
      // It starts under the nose and keeps most of the jet's speed at first, so it curls up beside you, not behind you.
      const height = s.position.y - floor;
      const reach = 22 + 18 * s.afterburner + s.speed * 0.06;
      const blow = Math.max(0, 1 - height / reach) * Math.min(1, s.speed / 170) * (surface(x, z) === "paved" ? 0.2 : 1);
      owed = blow > 0 ? owed + (0.3 + blow) * dt * (lite ? 90 : 240) : 0;
      for (; owed >= 1; owed--) {
        const ahead = between(-9, 16);
        const side = Math.random() < 0.5 ? -1 : 1;
        const out = between(1.5, 6);
        const px = x + nose.x * ahead - nose.z * side * out;
        const pz = z + nose.z * ahead + nose.x * side * out;
        const wet = sea(px, pz);
        const keep = s.speed * between(0.72, 0.92);
        const fling = side * between(10, 30) * (0.35 + blow);
        throwOne(wet ? SPRAY : PUFF, px, ground(px, pz) + 0.4, pz, nose.x * keep - nose.z * fling, between(wet ? 8 : 5, wet ? 26 : 17) * (0.3 + blow), nose.z * keep + nose.x * fling, between(0.9, wet ? 1.7 : 2.6), between(0.5, 1.2), between(4, wet ? 8 : 12), wet ? WATER : surface(px, pz) === "sand" ? SAND : EARTH, (wet ? 0.8 : 0.62) * (0.35 + 0.65 * blow));
      }
    },
    /** Glass from one wall: a line from a to b, up to `top`, thrown along (nx, nz) after `wait` seconds. */
    glass(ax: number, az: number, bx: number, bz: number, low: number, top: number, nx: number, nz: number, wait: number) {
      many(Math.min(40, Math.hypot(bx - ax, bz - az) * 1.3 + (top - low) * 1.2), () => {
        const t = Math.random();
        const out = between(2, 9);
        throwOne(GLASS, ax + (bx - ax) * t + nx * 0.3, between(low + 0.8, top), az + (bz - az) * t + nz * 0.3, nx * out + between(-3, 3), between(-1, 5), nz * out + between(-3, 3), between(1.1, 2.4), between(0.12, 0.42), between(0.12, 0.42), WATER, 1, wait + between(0, 0.12));
      });
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
