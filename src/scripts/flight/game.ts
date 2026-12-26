/** Puts the map, sky, jet, camera and flying together and runs the frame loop. */

import { ACESFilmicToneMapping, Scene, Vector3, WebGLRenderer } from "three";
import { isSoftwareWebGL } from "../landing/webgl-guard.ts";
import { createFlightCamera, type View } from "./camera.ts";
import { WHEEL_HEIGHT, createFlight, stepFlight, type FlightState } from "./flight.ts";
import type { FlightInput } from "./input.ts";
import { createJet } from "./jet.ts";
import { createLand, type LandQuality } from "./land.ts";
import { groundHeight, loadMap, type MapData } from "./map-data.ts";
import { createRain, createRushingAir } from "./rain.ts";
import { createSky, type TimeOfDay } from "./sky.ts";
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
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", reversedDepthBuffer: true });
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

  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  const sky = createSky(renderer, scene);
  const rain = createRain();
  const air = createRushingAir();
  const jet = createJet(small);
  const quality: LandQuality = small
    ? { ringCells: 80, cell: 12, anisotropy: 2, treesAcross: 104, treeSpacing: 13, lite: true }
    : { ringCells: 128, cell: 10, anisotropy: 8, treesAcross: 200, treeSpacing: 11, lite: false };
  const land = createLand(map, sky, quality);
  const trees = createTrees(map, land.uniforms, quality);
  const rig = createFlightCamera(renderer.capabilities.reversedDepthBuffer ? 0.6 : 2);
  scene.add(jet.group, trees, land.mesh, rain.lines, air.lines);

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

  let weather = CLEAR_MORNING;
  let time: TimeOfDay = "morning";
  let assist = true;
  let state: FlightState;
  let elapsed = 0;
  let last = 0;
  let frame = 0;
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
    rig.snap();
  };
  restart("air");

  const applySky = () => {
    sky.set(time, weather);
    const to = ((weather.windFrom + 180) * Math.PI) / 180;
    rain.set(weather.rain, Math.sin(to) * weather.wind, -Math.cos(to) * weather.wind);
    renderer.toneMappingExposure = sky.exposure;
  };
  applySky();

  // Sharpness follows speed: fewer pixels when frames run long, more again when there is room.
  const sharpest = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  let ratio = sharpest;
  let slowness = 0;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    rig.camera.aspect = w / h;
    rig.camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  const tune = (ms: number) => {
    slowness += (ms - slowness) * 0.04;
    if (++frame % 50) return;
    const next = slowness > 22 ? ratio * 0.86 : slowness < 17.2 ? ratio * 1.06 : ratio;
    const kept = Math.min(sharpest, Math.max(0.65, next));
    if (Math.abs(kept - ratio) > 0.02) {
      ratio = kept;
      resize();
    }
  };

  const draw = (dt: number) => {
    rig.update(state, dt, ground, options.calm);
    jet.group.visible = rig.view === "chase";
    jet.group.position.copy(state.position);
    jet.group.quaternion.copy(state.attitude);
    jet.update(elapsed, dt, state);
    const eye = rig.camera.position;
    sky.update(elapsed, dt, eye, state.position);
    land.update(eye);
    nose.set(0, 0, -1).applyQuaternion(state.attitude);
    land.uniforms.uJet.value.copy(state.position);
    land.uniforms.uJetNose.value.set(nose.x, nose.z).normalize();
    trees.visible = state.position.y < 2200;
    rain.update(dt, velocity.copy(nose).multiplyScalar(state.speed));
    air.update(velocity, options.calm ? 0 : state.speed, state.afterburner);
    renderer.render(scene, rig.camera);
    options.onFrame(state, (Math.atan2(nose.x, -nose.z) * 180) / Math.PI, state.position.y - ground(state.position.x, state.position.z) - WHEEL_HEIGHT);
  };

  const tick = (now: number) => {
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    elapsed += dt;
    const input = options.readInput();
    const steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) stepFlight(state, input, dt / steps, assist, ground, onRunway);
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
    setView: (view) => (rig.view = view),
    look: rig.look,
    latLon: () => toLatLon(map.info.center, state.position.x, state.position.z),
    dispose() {
      renderer.setAnimationLoop(null);
      watcher.disconnect();
      trees.geometry.dispose();
      trees.material.uniforms.uTrees.value.dispose();
      trees.material.uniforms.uFacing.value.dispose();
      trees.material.dispose();
      land.dispose();
      jet.dispose();
      rain.lines.geometry.dispose();
      rain.lines.material.dispose();
      air.lines.geometry.dispose();
      air.lines.material.dispose();
      sky.dispose();
      renderer.dispose();
    },
  };
  return game;
}
