/**
 * Main Three.js Konkan Coastal Flight orchestrator:
 * PMREM IBL reflections, async Meshopt terrain + Jolt WASM physics + Recast patrols,
 * mobile-sharp DPR scaling, WebGL context recovery, and full GPU/WASM disposal.
 */

import {
  ACESFilmicToneMapping,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { createAircraftRig } from "./aircraft-mesh.ts";
import { createCameraRig, type AxisMode } from "./camera-rig.ts";
import { createJoltFlightEngine, type JoltFlightEngine } from "./jolt-sim.ts";
import { toThreeColors, type DrivePalette } from "./palette.ts";
import { createAircraftPbrMaps, disposePbrTextureSet } from "./pbr-textures.ts";
import { createWorldState, resetAircraft, stepFlight } from "./physics.ts";
import { createCoastalPatrolController } from "./recast-patrol.ts";
import { buildCoastalScenery } from "./scenery.ts";
import {
  TERRAIN_WORLD_SIZE,
  buildTerrainHeightfield,
  buildTerrainMeshBundle,
  sampleTerrainHeight,
  type TerrainMeshBundle,
} from "./terrain.ts";
import type { FlightInput, FlightStepEvents } from "./types.ts";
import { createTwilightEnvironment, disposeSubtree } from "./world-env.ts";

export interface DriveSnapshot {
  speedKts: number;
  altitudeM: number;
  boostEnergy: number;
  isBoosting: boolean;
  airbraking: boolean;
  seaSkimming: boolean;
  ringsCleared: number;
  totalRings: number;
  combo: number;
  anglesDeg: { x: number; y: number; z: number };
}

export interface DriveCallbacks {
  onRingCleared?: (combo: number) => void;
  onBuoyPopped?: () => void;
  onBarrelRoll?: () => void;
  onSnapshot?: (snapshot: DriveSnapshot) => void;
}

export interface DriveWorld {
  setInput(next: Partial<FlightInput>): void;
  setActive(active: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setAxisMode(mode: AxisMode): void;
  applyAxisDrag(dx: number, dy: number, zTwistDelta?: number): void;
  resetCamera(): void;
  resetAircraft(): void;
  resetCar(): void;
  getSnapshot(): DriveSnapshot;
  dispose(): void;
}

export function createDriveWorld(
  canvas: HTMLCanvasElement,
  palette: DrivePalette,
  initialReducedMotion: boolean,
  callbacks: DriveCallbacks = {},
): DriveWorld {
  const colors = toThreeColors(palette);
  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
  const pixelRatio = getDpr();

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const scene = new Scene();
  scene.background = colors.paper;
  scene.fog = new FogExp2(colors.paper.getHex(), 0.0013);

  const envBundle = createTwilightEnvironment(renderer, colors);
  scene.environment = envBundle.texture;
  scene.environmentIntensity = 0.85;

  const hemiLight = new HemisphereLight(colors.ink, colors.deepSea, 1.05);
  const sunLight = new DirectionalLight(0xffe9cf, 2.1);
  sunLight.position.set(-48, 62, -54);
  const rimLight = new DirectionalLight(colors.lateriteGlow, 1.15);
  rimLight.position.set(54, 24, 48);
  const aircraftGlow = new PointLight(colors.lateriteGlow, 2.4, 20, 1.5);
  scene.add(hemiLight, sunLight, rimLight, aircraftGlow);

  const worldState = createWorldState();
  const aircraftPbrMaps = createAircraftPbrMaps(maxAnisotropy);
  const aircraftRig = createAircraftRig(colors, pixelRatio, aircraftPbrMaps);
  const scenery = buildCoastalScenery(
    colors, pixelRatio, maxAnisotropy, sampleTerrainHeight, worldState,
  );
  const cameraRig = createCameraRig();
  cameraRig.camera.far = 2600;
  cameraRig.camera.updateProjectionMatrix();
  scene.add(scenery.group, aircraftRig.root, aircraftRig.trail, cameraRig.pivot);

  const input: FlightInput = {
    pitchUp: false, pitchDown: false, turnLeft: false, turnRight: false,
    boost: false, brake: false, rollLeft: false, rollRight: false,
    stickX: 0, stickY: 0,
  };
  let isActive = true;
  let reducedMotion = initialReducedMotion;
  let disposed = false;
  let contextLost = false;
  let lastTime = performance.now();
  let hudTick = 0;

  let terrainBundle: TerrainMeshBundle | null = null;
  let joltEngine: JoltFlightEngine | null = null;
  const patrolController = createCoastalPatrolController(sampleTerrainHeight);

  void buildTerrainMeshBundle(colors, maxAnisotropy)
    .then((bundle) => {
      if (disposed) { bundle.dispose(); return; }
      terrainBundle = bundle;
      scene.add(bundle.group);
      if (!isActive && !contextLost) renderer.render(scene, cameraRig.camera);
    })
    .catch((err) => console.warn("Terrain LOD build failed; continuing with ocean arena.", err));

  void createJoltFlightEngine(
    buildTerrainHeightfield(65, TERRAIN_WORLD_SIZE), 65, TERRAIN_WORLD_SIZE, worldState.buoys,
  )
    .then((engine) => {
      if (disposed) { engine.dispose(); return; }
      joltEngine = engine;
      joltEngine.resetAircraft(worldState);
    })
    .catch((err) => console.warn("Jolt WASM unavailable; using fallback aerodynamics.", err));

  const buildSnapshot = (): DriveSnapshot => {
    const a = worldState.aircraft;
    return {
      speedKts: Math.round(a.speed * 7.2),
      altitudeM: Math.max(0, Math.round(a.y)),
      boostEnergy: a.boostEnergy,
      isBoosting: a.isBoosting,
      airbraking: a.airbraking,
      seaSkimming: a.seaSkimming,
      ringsCleared: worldState.ringsCleared,
      totalRings: worldState.rings.length,
      combo: a.combo,
      anglesDeg: cameraRig.getAnglesDeg(),
    };
  };

  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    cameraRig.camera.aspect = w / h;
    cameraRig.camera.updateProjectionMatrix();
  }

  function syncScene(dt: number, snapCam: boolean, events?: Partial<FlightStepEvents>): void {
    const a = worldState.aircraft;
    aircraftRig.sync(a, worldState.elapsed, dt, reducedMotion, events);
    scenery.sync(worldState, dt, reducedMotion);
    aircraftGlow.position.set(a.x, a.y + 0.6, a.z);
    aircraftGlow.intensity = a.isBoosting ? 4.2 : 2.3;
    cameraRig.step(a, cameraRig.camera.aspect, dt, reducedMotion || snapCam);
  }

  function frame(now: number): void {
    if (disposed || contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    let events: FlightStepEvents;
    if (joltEngine?.ready) {
      events = joltEngine.step(worldState, input, dt, sampleTerrainHeight);
      patrolController.step(worldState.patrolBoats, dt);
    } else {
      events = stepFlight(worldState, input, dt, sampleTerrainHeight);
      if (patrolController.recastReady) patrolController.step(worldState.patrolBoats, 0.0001);
    }

    if (events.ringClearedId) callbacks.onRingCleared?.(events.combo);
    if (events.buoyClippedId) callbacks.onBuoyPopped?.();
    if (events.barrelRollStarted) callbacks.onBarrelRoll?.();

    syncScene(dt, false, events);
    renderer.render(scene, cameraRig.camera);

    hudTick += dt;
    if (hudTick >= 0.08) {
      hudTick = 0;
      callbacks.onSnapshot?.(buildSnapshot());
    }
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    renderer.setAnimationLoop(null);
  };
  const onContextRestored = () => {
    contextLost = false;
    lastTime = performance.now();
    resize();
    if (isActive) renderer.setAnimationLoop(frame);
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  resize();
  syncScene(0.016, true);
  renderer.render(scene, cameraRig.camera);
  renderer.setAnimationLoop(frame);

  const resetCurrentAircraft = () => {
    resetAircraft(worldState);
    joltEngine?.resetAircraft(worldState);
    syncScene(0.016, true);
    callbacks.onSnapshot?.(buildSnapshot());
  };

  return {
    setInput(next) { Object.assign(input, next); },
    setActive(active) {
      isActive = active;
      if (active && !contextLost && !disposed) {
        lastTime = performance.now();
        renderer.setAnimationLoop(frame);
      } else {
        renderer.setAnimationLoop(null);
        renderer.render(scene, cameraRig.camera);
      }
    },
    setReducedMotion(reduced) { reducedMotion = reduced; },
    setAxisMode(mode) { cameraRig.setMode(mode); },
    applyAxisDrag(dx, dy, zTwistDelta) {
      cameraRig.applyDragDelta(dx, dy, zTwistDelta);
      if (!isActive) {
        cameraRig.step(worldState.aircraft, cameraRig.camera.aspect, 0.016, true);
        renderer.render(scene, cameraRig.camera);
      }
      callbacks.onSnapshot?.(buildSnapshot());
    },
    resetCamera() { cameraRig.resetAngles(); callbacks.onSnapshot?.(buildSnapshot()); },
    resetAircraft: resetCurrentAircraft,
    resetCar: resetCurrentAircraft,
    getSnapshot: buildSnapshot,
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      joltEngine?.dispose();
      patrolController.dispose();
      terrainBundle?.dispose();
      scenery.dispose();
      aircraftRig.dispose();
      disposePbrTextureSet(aircraftPbrMaps);
      envBundle.dispose();
      disposeSubtree(scene);
      renderer.dispose();
    },
  };
}
