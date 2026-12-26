/** Puts the map, sky, jet, camera and flying together and runs the frame loop. */

import { AgXToneMapping, Scene, Vector3, WebGLRenderer } from "three";
import { isSoftwareWebGL } from "../landing/webgl-guard.ts";
import { createFlightCamera, type View } from "./camera.ts";
import { WHEEL_HEIGHT, createFlight, stepFlight, type FlightState } from "./flight.ts";
import type { FlightInput } from "./input.ts";
import { createJet } from "./jet.ts";
import { createLand, type LandQuality } from "./land.ts";
import { groundHeight, loadMap, type MapData } from "./map-data.ts";
import { createRain, createRushingAir } from "./rain.ts";
import { createRoads } from "./roads.ts";
import { createShade } from "./shade.ts";
import { createSky, type TimeOfDay } from "./sky.ts";
import { createDebris } from "./debris.ts";
import { createFilm } from "./film.ts";
import { createGrove } from "./grove.ts";
import { createHills } from "./hills.ts";
import { forBuildingsNear, gapTo } from "./town-data.ts";
import { createTown, type TownQuality } from "./town.ts";
import { createTrees } from "./trees.ts";
import { CLEAR_MORNING, type Weather } from "./weather.ts";

export type StartFrom = "runway" | "air";

export interface GameOptions {
  canvas: HTMLCanvasElement;
  small: boolean;
  calm: boolean;
  readInput(): FlightInput;
  onFrame(state: FlightState, heading: number, height: number): void;
  onProgress(done: number): void;
  /** Glass breaking near the jet, 0 to 1 for how loud. */
  onGlass(loud: number): void;
  /** The jet has hit land, or water if `wet`. */
  onCrash(wet: boolean): void;
  onLost(): void;
}

export interface Game {
  map: MapData;
  state(): FlightState;
  restart(from: StartFrom): void;
  run(on: boolean): void;
  setWeather(weather: Weather): void;
  setTime(time: TimeOfDay): void;
  setAssist(on: boolean): void;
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
  const debris = createDebris(land.uniforms, small);
  const trees = createTrees(map, land.uniforms, quality);
  const grove = createGrove(renderer, map, land.uniforms, (x, z) => groundHeight(map, x, z), small
    ? { reach: 110, spacing: quality.treeSpacing, tufts: 44, tuftGap: 2.4, anisotropy: 2 }
    : { reach: 190, spacing: quality.treeSpacing, tufts: 100, tuftGap: 1.7, anisotropy: 8 });
  const shade = createShade(renderer, land.uniforms, small ? { px: 1024, near: 110, wide: 480 } : { px: 2048, near: 200, wide: 1000 });
  for (const { casters } of [town, roads, grove]) shade.add(casters);
  const film = createFilm(renderer, small);
  const rig = createFlightCamera(renderer.capabilities.reversedDepthBuffer ? 0.6 : 2);
  scene.add(jet.group, town.group, roads.group, trees, grove.group, land.mesh, debris.mesh, rain.lines, air.lines);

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

  const sea = (x: number, z: number) => groundHeight(map, x, z) < 0.45;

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
      if (left <= 0 || !town.whole(i)) return;
      const [x, z, long, deep, turn] = map.town.boxes.subarray(i * 5, i * 5 + 5);
      const low = groundHeight(map, x, z);
      const top = low + map.town.height[i];
      const gap = Math.hypot(gapTo(map.town, i, px, pz), Math.max(0, state.position.y - top));
      if (gap > reach) return;
      left--;
      const wait = gap / 900;
      town.shatter(i, elapsed + wait);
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
        debris.glass(mx - (ux * wide) / 2, mz - (uz * wide) / 2, mx + (ux * wide) / 2, mz + (uz * wide) / 2, low, top, nx, nz, wait);
      }
    });
    if (loud > 0) options.onGlass(loud);
  };

  let weather = CLEAR_MORNING;
  let time: TimeOfDay = "morning";
  let assist = true;
  let state: FlightState;
  let elapsed = 0;
  let last = 0;
  let frame = 0;
  let wrecked = false;
  const velocity = new Vector3();
  const nose = new Vector3();

  const restart = (from: StartFrom) => {
    if (from === "runway") {
      const x = runway.a[0] + dir.x * 60;
      const z = runway.a[1] + dir.z * 60;
      state = createFlight(new Vector3(x, ground(x, z) + WHEEL_HEIGHT, z), runwayHeading, 0);
    } else {
      // Over the bay south of the lighthouse, with the headland, the fort and the town ahead.
      state = createFlight(new Vector3(-5500, 290, 7900), 0.24, 170);
    }
    town.repair();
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
    if (roads.update(elapsed, eye)) shade.refresh();
    land.uniforms.uJet.value.copy(state.position);
    land.uniforms.uJetNose.value.set(nose.x, nose.z).normalize();
    trees.visible = state.position.y < 2200;
    if (grove.update(eye, rig.camera)) shade.refresh();
    shade.update(eye, nose, ground);
    debris.update(elapsed, dt, state, ground, sea, onRunway);
    if (dt > 0) breakGlass();
    if (state.phase === "crashed" && !wrecked) options.onCrash(sea(state.position.x, state.position.z));
    wrecked = state.phase === "crashed";
    rain.update(dt, velocity.copy(nose).multiplyScalar(state.speed));
    air.update(velocity, options.calm ? 0 : state.speed, state.afterburner);
    film.render(scene, rig.camera, jet.group, dt, !options.calm, sky.air.uSunDir.value, sky.shafts, state.afterburner);
    options.onFrame(state, (Math.atan2(nose.x, -nose.z) * 180) / Math.PI, state.position.y - ground(state.position.x, state.position.z) - WHEEL_HEIGHT);
  };

  const tick = (now: number) => {
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    elapsed += dt;
    const input = options.readInput();
    const steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) stepFlight(state, input, dt / steps, assist, ground, onRunway, roof);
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
    setAssist: (on) => (assist = on),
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
      renderer.dispose();
    },
  };
  return game;
}
