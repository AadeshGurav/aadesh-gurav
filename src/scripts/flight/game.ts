/** Puts the map, sky, jet, camera and flying together and runs the frame loop. */

import { AgXToneMapping, Quaternion, Scene, Vector3, WebGLRenderer } from "three";
import { isSoftwareWebGL } from "../landing/webgl-guard.ts";
import { stepAdvanced } from "./advanced.ts";
import { createFlightCamera, type View } from "./camera.ts";
import { copyPhotos, type Pictures } from "./chart.ts";
import { WHEEL_HEIGHT, createFlight, stepFlight, type FlightState, type World } from "./flight.ts";
import type { FlightInput } from "./input.ts";
import { createJet } from "./jet.ts";
import { createLand, type LandQuality } from "./land.ts";
import { groundHeight, loadMap, onSand, onWater, type MapData } from "./map-data.ts";
import { stillAir, washFrom } from "./physics.ts";
import type { Place } from "./places.ts";
import { createRain, createRushingAir } from "./rain.ts";
import { createRoads } from "./roads.ts";
import { createRubble } from "./rubble.ts";
import { createShade } from "./shade.ts";
import { createSky, type TimeOfDay } from "./sky.ts";
import { createDebris } from "./debris.ts";
import { createFilm } from "./film.ts";
import { createGrove } from "./grove.ts";
import { createHills } from "./hills.ts";
import { createHud } from "./hud.ts";
import { createLandmarks } from "./landmarks.ts";
import { LANDMARK, SHEET, TILED, forBuildingsNear, gapTo } from "./town-data.ts";
import { createTown, type TownQuality } from "./town.ts";
import { createTrees } from "./trees.ts";
import { CLEAR_MORNING, type Weather } from "./weather.ts";
import { createWreck } from "./wreck.ts";

/** On the runway, over the bay, or in the air on the way to a place. */
export type StartFrom = "runway" | "air" | Place;

export interface GameOptions {
  canvas: HTMLCanvasElement;
  /** Lies over the view, for the head-up display. */
  glass: HTMLCanvasElement;
  small: boolean;
  calm: boolean;
  readInput(): FlightInput;
  onFrame(state: FlightState, heading: number, height: number): void;
  onProgress(done: number): void;
  /** Glass breaking near the jet, 0 to 1 for how loud. */
  onGlass(loud: number): void;
  /** The jet has hit land, or water if `wet`. */
  onCrash(wet: boolean): void;
  /** A wing has gone through a tree. */
  onKnock(): void;
  /** The wheels have met the ground, at this many metres per second. */
  onTouch(sink: number): void;
  onLost(): void;
}

export interface Game {
  map: MapData;
  /** The satellite photos, for the map screen. */
  pictures: Pictures;
  state(): FlightState;
  restart(from: StartFrom): void;
  run(on: boolean): void;
  setWeather(weather: Weather): void;
  setTime(time: TimeOfDay): void;
  setAdvanced(on: boolean): void;
  setView(view: View): void;
  look(dx: number, dy: number, held: boolean): void;
  /** Degrees north and east of the jet, for opening the real place on a map. */
  latLon(): { lat: number; lon: number };
  dispose(): void;
}

// The map uses UTM zone 43 north, whose grid is turned slightly from true north this far west of its middle line.
const GRID_TURN = (-1.675 * Math.PI * Math.sin((17.035 * Math.PI) / 180)) / 180;

export function toLatLon(center: { lat: number; lon: number }, x: number, z: number) {
  const east = x * Math.cos(GRID_TURN) - z * Math.sin(GRID_TURN);
  const north = -z * Math.cos(GRID_TURN) - x * Math.sin(GRID_TURN);
  return { lat: center.lat + north / 110_660, lon: center.lon + east / (111_320 * Math.cos((center.lat * Math.PI) / 180)) };
}

export async function createGame(options: GameOptions): Promise<Game> {
  const { canvas, small } = options;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", reversedDepthBuffer: true });
  if (isSoftwareWebGL(renderer.getContext())) {
    renderer.dispose();
    throw new Error("No graphics card available to this browser");
  }
  let map: MapData;
  try {
    map = await loadMap("/flight/", small ? 2048 : 4096, options.onProgress);
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const pictures = copyPhotos(map, small);
  renderer.toneMapping = AgXToneMapping; // keeps bright colours from turning neon, as a camera does
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  const sky = createSky(renderer, scene);
  const rain = createRain();
  const air = createRushingAir();
  const jet = createJet(small);
  const quality: LandQuality = small
    ? { ringCells: 80, cell: 12, anisotropy: 2, treesAcross: 104, treeSpacing: 13, lite: true }
    : { ringCells: 128, cell: 10, anisotropy: 8, treesAcross: 200, treeSpacing: 11, lite: false };
  const townQuality: TownQuality = small
    ? { reach: 4500, detail: 450, planPx: 1024, planSize: 1100, mapPx: 2048, lite: true }
    : { reach: 10_000, detail: 1600, planPx: 2048, planSize: 1700, mapPx: 4096, lite: false };
  const land = createLand(map, sky, quality);
  const hills = createHills(renderer, land.uniforms, small ? 1024 : 2048);
  const town = createTown(renderer, map.town, (x, z) => groundHeight(map, x, z), land.uniforms, townQuality);
  const roads = createRoads(map.town, (x, z) => groundHeight(map, x, z), land.uniforms, small ? { traffic: 700, beside: 420, most: 120 } : { traffic: 1700, beside: 900, most: 500 });
  const landmarks = createLandmarks((x, z) => groundHeight(map, x, z), land.uniforms, townQuality.reach);
  const debris = createDebris(land.uniforms, small);
  const rubble = createRubble(land.uniforms, small ? 220 : 700);
  const wreck = createWreck(jet.group);
  const trees = createTrees(map, land.uniforms, quality);
  const grove = createGrove(renderer, map, land.uniforms, (x, z) => groundHeight(map, x, z), small
    ? { reach: 110, spacing: quality.treeSpacing, tufts: 44, tuftGap: 2.4, anisotropy: 2 }
    : { reach: 190, spacing: quality.treeSpacing, tufts: 100, tuftGap: 1.7, anisotropy: 8 });
  const shade = createShade(renderer, land.uniforms, small ? { px: 1024, near: 110, wide: 480 } : { px: 2048, near: 200, wide: 1000 });
  for (const { casters } of [town, landmarks, roads, grove]) shade.add(casters);
  const film = createFilm(renderer, small);
  const rig = createFlightCamera(renderer.capabilities.reversedDepthBuffer ? 0.6 : 2);
  scene.add(jet.group, town.group, landmarks.group, roads.group, trees, grove.group, land.mesh, debris.mesh, rubble.mesh, wreck.group, rain.lines, air.lines);

  const { runway } = map.info;
  const dir = new Vector3(runway.b[0] - runway.a[0], 0, runway.b[1] - runway.a[1]);
  const length = dir.length();
  dir.normalize();
  const runwayHeading = Math.atan2(dir.x, -dir.z);
  const ground = (x: number, z: number) => Math.max(0, groundHeight(map, x, z));
  const onRunway = (x: number, z: number) => {
    const dx = x - runway.a[0];
    const dz = z - runway.a[1];
    const along = dx * dir.x + dz * dir.z;
    return along > -40 && along < length + 40 && Math.abs(dx * dir.z - dz * dir.x) < runway.width / 2 + 12;
  };

  const roof = (x: number, z: number) => {
    let top = -Infinity;
    forBuildingsNear(map.town, x, z, 64, (i) => {
      if (gapTo(map.town, i, x, z) < 1) top = Math.max(top, groundHeight(map, map.town.boxes[i * 5], map.town.boxes[i * 5 + 1]) + map.town.height[i]);
    });
    return top;
  };

  const sea = (x: number, z: number) => onWater(map, x, z);
  // ponytail: roads count as rough ground, which only makes landing on one stricter. Look them up here if that matters.
  const world: World = { ground, roof, surface: (x, z) => (onRunway(x, z) ? "paved" : onSand(map, x, z) ? "sand" : sea(x, z) ? "water" : "rough") };

  /** Passing close and fast breaks windows; past the speed of sound the boom reaches much further. */
  const breakGlass = () => {
    if (state.phase === "ground" || state.speed < 150) return;
    const reach = state.speed > 335 ? 130 : 30 + (state.speed - 150) * 0.1;
    let left = 7; // houses per frame
    let loud = 0;
    // Counted from a little ahead of the jet, so the glass bursts in view and not behind the camera.
    const px = state.position.x + nose.x * state.speed * 0.25;
    const pz = state.position.z + nose.z * state.speed * 0.25;
    forBuildingsNear(map.town, px, pz, reach + 30, (i) => {
      if (left <= 0 || map.town.kind[i] === LANDMARK || !town.whole(i)) return;
      const [x, z, long, deep, turn] = map.town.boxes.subarray(i * 5, i * 5 + 5);
      const low = groundHeight(map, x, z);
      const top = low + map.town.height[i];
      const gap = Math.hypot(gapTo(map.town, i, px, pz), Math.max(0, state.position.y - top));
      if (gap > reach) return;
      left--;
      const wait = gap / 900;
      town.shatter(i, elapsed + wait);
      if (gap < 24) stripRoof(i, 1 - gap / 24, wait);
      loud = Math.max(loud, 1 - gap / reach);
      // Shards fall from the long wall and the end wall that face the jet.
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const dx = px - x;
      const dz = pz - z;
      for (const [ux, uz, wide, far] of [[c, s, long, deep], [-s, c, deep, long]]) {
        const side = Math.sign(dx * -uz + dz * ux) || 1;
        const nx = -uz * side;
        const nz = ux * side;
        const mx = x + (nx * far) / 2;
        const mz = z + (nz * far) / 2;
        if (gap < 16) debris.dust(mx, top, mz, nx * 14, nz * 14, 5, wait);
        debris.glass(mx - (ux * wide) / 2, mz - (uz * wide) / 2, mx + (ux * wide) / 2, mz + (uz * wide) / 2, low, top, nx, nz, wait);
      }
    });
    if (loud > 0) options.onGlass(loud);
  };

  /** What a loose piece at this height comes to rest on: the roof below it, or the ground. */
  const floor = (x: number, z: number, y: number) => {
    const top = roof(x, z);
    return y > top - 1.2 ? Math.max(ground(x, z), top) : ground(x, z);
  };
  const any = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  const CLAY = [0.31, 0.12, 0.065] as const;
  const BRICK = [0.27, 0.12, 0.07] as const;
  /** Tiles or tin torn off a roof by the jet's air; `share` is how close it came, 0 to 1. */
  const stripRoof = (i: number, share: number, wait: number) => {
    const [x, z, long, deep, turn] = map.town.boxes.subarray(i * 5, i * 5 + 5);
    const kind = map.town.kind[i];
    if (kind !== TILED && kind !== SHEET) return;
    const top = groundHeight(map, x, z) + map.town.height[i];
    const blow = (wash.push + state.speed * 0.1) * share;
    const count = Math.ceil((kind === TILED ? 26 : 4) * share * (small ? 0.5 : 1));
    for (let k = 0; k < count; k++) {
      const u = any(-0.5, 0.5) * long;
      const v = any(-0.5, 0.5) * deep;
      const px = x + u * Math.cos(turn) - v * Math.sin(turn);
      const pz = z + u * Math.sin(turn) + v * Math.cos(turn);
      // The air rushing over the roof sucks the pieces up, then carries them along.
      const move = [nose.x * blow * any(0.5, 1.2) + (px - x) * 0.6 + any(-3, 3), any(3, 7) + blow * 0.18, nose.z * blow * any(0.5, 1.2) + (pz - z) * 0.6 + any(-3, 3)] as const;
      const tin = Math.random() < 0.5 ? ([0.36, 0.37, 0.38] as const) : ([0.1, 0.22, 0.38] as const);
      rubble.toss({ at: [px, top + 0.2, pz], move, size: kind === TILED ? [0.4, 0.035, 0.25] : [any(1.6, 3), 0.03, 0.95], tint: kind === TILED ? CLAY : tin, drag: kind === TILED ? 0.35 : 1.3, wait: wait + k * 0.012 }, floor, sea);
    }
  };

  let sinceKnock = 1;
  /** Runs into trees and houses for real: a trunk or a wall ends the flight, a wing through leaves only hurts. */
  const collide = (dt: number) => {
    sinceKnock += dt;
    if (state.phase === "crashed" || sinceKnock < 0.35) return;
    side.set(1, 0, 0).applyQuaternion(state.attitude);
    const hit = grove.struck(state.position, side.x, side.z);
    if (!hit || (state.phase === "ground" && !hit.trunk)) return;
    sinceKnock = 0;
    debris.leaves(hit.x, hit.y, hit.z, nose.x * state.speed * 0.35, nose.z * state.speed * 0.35, false, 60);
    if (hit.trunk) {
      state.phase = "crashed";
      state.why = "You hit a tree.";
      return;
    }
    // The wing that hit is held back, so the jet slows, swings towards that side and drops the wing.
    state.speed *= 0.93;
    state.velocity.multiplyScalar(0.93);
    state.attitude.multiply(twist.setFromAxisAngle(side.set(0, -0.35 * hit.side, -hit.side).normalize(), 0.3)).normalize();
    rig.jolt(0.8);
    options.onKnock();
  };

  /** The moment of a crash: the jet comes apart, and so does whatever it hit. */
  const smash = () => {
    const { x, y, z } = state.position;
    const wet = sea(x, z);
    options.onCrash(wet);
    rig.jolt(1);
    burning = 0;
    wreck.start(state, impact);
    state.speed = state.throttle = state.afterburner = state.brake = state.push = 0;
    forBuildingsNear(map.town, x, z, 64, (i) => {
      const gap = gapTo(map.town, i, x, z);
      const [bx, bz, long, deep, turn] = map.town.boxes.subarray(i * 5, i * 5 + 5);
      const low = groundHeight(map, bx, bz);
      const tall = map.town.height[i];
      if (gap > 24 || y > low + tall + 8) return;
      // The real monuments stay standing.
      if (map.town.kind[i] === LANDMARK) return debris.dust(x, y, z, any(-6, 6), any(-6, 6), 20);
      if (town.whole(i)) town.shatter(i, elapsed);
      if (gap > 2.5) return stripRoof(i, 1 - gap / 24, 0.05);
      town.wreck(i);
      shade.refresh();
      for (let k = 0; k < (small ? 60 : 190); k++) {
        const u = any(-0.5, 0.5) * long;
        const v = any(-0.5, 0.5) * deep;
        const size = any(0.2, 0.75);
        rubble.toss({ at: [bx + u * Math.cos(turn) - v * Math.sin(turn), low + any(0.45, 1) * tall, bz + u * Math.sin(turn) + v * Math.cos(turn)], move: [impact.x * any(0.02, 0.2) + any(-9, 9), any(1, 15), impact.z * any(0.02, 0.2) + any(-9, 9)], size: [size, size * any(0.4, 0.8), size * any(0.5, 1)], tint: k % 3 ? BRICK : [0.44, 0.42, 0.39], drag: 0.3 }, floor, sea);
      }
      debris.dust(bx, low + tall * 0.5, bz, any(-6, 6), any(-6, 6), 40);
    });
  };

  let weather = CLEAR_MORNING;
  let time: TimeOfDay = "morning";
  let advanced = false;
  const hud = createHud(options.glass);
  let state: FlightState;
  let elapsed = 0;
  let last = 0;
  let frame = 0;
  let wrecked = false;
  const velocity = new Vector3();
  const nose = new Vector3();
  const side = new Vector3();
  const impact = new Vector3();
  const twist = new Quaternion();
  const wash = stillAir();
  let burning = 0;

  const restart = (from: StartFrom) => {
    if (from === "runway") {
      const x = runway.a[0] + dir.x * 60;
      const z = runway.a[1] + dir.z * 60;
      state = createFlight(new Vector3(x, ground(x, z) + WHEEL_HEIGHT, z), runwayHeading, 0);
    } else if (from !== "air") {
      const turn = (from.from * Math.PI) / 180;
      const x = from.x + Math.sin(turn) * 2600;
      const z = from.z - Math.cos(turn) * 2600;
      state = createFlight(new Vector3(x, Math.max(ground(x, z), ground(from.x, from.z)) + 210, z), turn + Math.PI, 140);
    } else {
      // Over the bay south of the lighthouse, with the headland, the fort and the town ahead.
      state = createFlight(new Vector3(-5500, 290, 7900), 0.24, 170);
    }
    town.repair();
    shade.refresh();
    wreck.clear();
    rig.snap();
    film.cut();
  };
  restart("air");

  const applySky = () => {
    sky.set(time, weather);
    hills.update();
    const to = ((weather.windFrom + 180) * Math.PI) / 180;
    rain.set(weather.rain, Math.sin(to) * weather.wind, -Math.cos(to) * weather.wind);
    renderer.toneMappingExposure = sky.exposure;
  };
  applySky();

  // Sharpness follows speed: fewer pixels when frames run long, more again when there is room.
  const sharpest = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  let ratio = sharpest;
  let slowness = 0;
  // Changing the canvas size wipes it, so that only ever happens right before a frame is drawn. Otherwise the wiped
  // canvas is what gets shown, as a pale flash.
  let resized = true;
  const resize = () => {
    resized = false;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    film.resize();
    rig.camera.aspect = w / h;
    rig.camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(() => (resized = true));
  watcher.observe(canvas);
  resize();

  const tune = (ms: number) => {
    slowness += (ms - slowness) * 0.04;
    if (++frame % 50) return;
    const next = slowness > 22 ? ratio * 0.86 : slowness < 17.2 ? ratio * 1.06 : ratio;
    const kept = Math.min(sharpest, Math.max(0.65, next));
    if (Math.abs(kept - ratio) > 0.02) {
      ratio = kept;
      resized = true;
    }
  };

  const draw = (dt: number) => {
    if (resized) resize();
    rig.update(state, dt, ground, options.calm);
    jet.group.visible = rig.view === "chase" && state.phase !== "crashed";
    jet.group.position.copy(state.position);
    jet.group.quaternion.copy(state.attitude);
    jet.update(elapsed, dt, state);
    const eye = rig.camera.position;
    sky.update(elapsed, dt, eye, state.position);
    land.update(eye);
    nose.set(0, 0, -1).applyQuaternion(state.attitude);
    town.update(eye, nose);
    landmarks.update(eye);
    if (roads.update(elapsed, eye)) shade.refresh();
    land.uniforms.uJet.value.copy(state.position);
    land.uniforms.uJetNose.value.set(nose.x, nose.z).normalize();
    trees.visible = state.position.y < 2200;
    washFrom(state, land.uniforms.uJetNose.value.x, land.uniforms.uJetNose.value.y, wash);
    land.uniforms.uWash.value = wash.push;
    grove.blow(wash, dt, (x, y, z, windX, windZ, palm) => debris.leaves(x, y, z, windX, windZ, palm, palm ? 3 : 6));
    if (grove.update(eye, rig.camera)) shade.refresh();
    shade.update(eye, nose, ground);
    if (state.phase === "crashed" && !wrecked) smash();
    wrecked = state.phase === "crashed";
    wreck.update(dt, floor, sea);
    if (wrecked) debris.burn(dt, wreck.burning, (burning += dt));
    rubble.update(elapsed);
    debris.update(elapsed, dt, state, ground, sea, world.surface);
    if (dt > 0) breakGlass();
    rain.update(dt, velocity.copy(state.velocity));
    air.update(velocity, options.calm ? 0 : state.speed, state.afterburner);
    film.render(scene, rig.camera, jet.group, dt, !options.calm, sky.air.uSunDir.value, sky.shafts, state.afterburner);
    hud.draw(rig.camera, state, rig.view === "nose" && state.phase !== "crashed");
    options.onFrame(state, (Math.atan2(nose.x, -nose.z) * 180) / Math.PI, state.position.y - ground(state.position.x, state.position.z) - WHEEL_HEIGHT);
  };

  const tick = (now: number) => {
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    elapsed += dt;
    const input = options.readInput();
    const steps = Math.ceil(dt / 0.02);
    if (state.phase !== "crashed") impact.copy(state.velocity);
    for (let i = 0; i < steps; i++) (advanced ? stepAdvanced : stepFlight)(state, input, dt / steps, world);
    if (state.touch) {
      if (state.phase !== "crashed") {
        rig.jolt(Math.min(0.8, state.touch / 7));
        options.onTouch(state.touch);
      }
      state.touch = 0;
    }
    collide(dt);
    draw(dt);
    if (ms < 200) tune(ms);
  };

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    renderer.setAnimationLoop(null);
    options.onLost();
  });
  await renderer.compileAsync(scene, rig.camera);

  const game: Game = {
    map,
    pictures,
    state: () => state,
    restart,
    run(on) {
      last = 0;
      film.cut();
      renderer.setAnimationLoop(on ? tick : null);
    },
    setWeather(next) {
      weather = next;
      applySky();
    },
    setTime(next) {
      time = next;
      applySky();
    },
    setAdvanced: (on) => (advanced = on),
    setView(view) {
      rig.view = view;
      film.cut();
    },
    look: rig.look,
    latLon: () => toLatLon(map.info.center, state.position.x, state.position.z),
    dispose() {
      renderer.setAnimationLoop(null);
      watcher.disconnect();
      trees.geometry.dispose();
      trees.material.uniforms.uTrees.value.dispose();
      trees.material.uniforms.uFacing.value.dispose();
      trees.material.dispose();
      shade.dispose();
      grove.dispose();
      town.dispose();
      landmarks.dispose();
      roads.dispose();
      hills.dispose();
      land.dispose();
      jet.dispose();
      rain.lines.geometry.dispose();
      rain.lines.material.dispose();
      air.lines.geometry.dispose();
      air.lines.material.dispose();
      sky.dispose();
      film.dispose();
      debris.dispose();
      rubble.dispose();
      wreck.dispose();
      renderer.dispose();
    },
  };
  return game;
}
