/**
 * Main Three.js Konkan Sky World scene orchestrator:
 * renderer lifecycle, WebGL context recovery, floating station beacons, and disposal.
 */

import {
  ACESFilmicToneMapping,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { createAircraftRig } from "./aircraft-mesh.ts";
import { createCameraRig, type AxisMode } from "./camera-rig.ts";
import { buildStationVisuals } from "./monuments.ts";
import { toThreeColors, type DrivePalette } from "./palette.ts";
import { createWorldState, resetAircraft, stepFlight, warpToStation } from "./physics.ts";
import { buildCoastalScenery } from "./scenery.ts";
import type { FlightInput } from "./types.ts";
import {
  createDefaultFlightInput,
  createStationLabels,
  disposeSubtree,
  projectStationLabels,
} from "./world-dom.ts";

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
  activeStationId: string | null;
  visitedCount: number;
  anglesDeg: { x: number; y: number; z: number };
}

export interface DriveCallbacks {
  onStationChange?: (stationId: string | null) => void;
  onStationDiscovered?: (stationId: string) => void;
  onRingCleared?: (combo: number) => void;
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
  warpToStation(stationId: string): boolean;
  getSnapshot(): DriveSnapshot;
  dispose(): void;
}

export function createDriveWorld(
  canvas: HTMLCanvasElement,
  labelLayer: HTMLElement,
  palette: DrivePalette,
  initialReducedMotion: boolean,
  callbacks: DriveCallbacks = {},
): DriveWorld {
  const colors = toThreeColors(palette);
  const maxDpr = window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new Scene();
  scene.background = colors.paper;
  scene.fog = new FogExp2(colors.paper.getHex(), 0.0036);

  const hemiLight = new HemisphereLight(colors.ink, colors.deepSea, 1.05);
  const sunLight = new DirectionalLight(0xffe9cf, 2.0);
  sunLight.position.set(-48, 62, -54);
  const rimLight = new DirectionalLight(colors.lateriteGlow, 1.1);
  rimLight.position.set(54, 24, 48);
  const aircraftGlow = new PointLight(colors.lateriteGlow, 2.4, 18, 1.5);
  scene.add(hemiLight, sunLight, rimLight, aircraftGlow);

  const worldState = createWorldState();
  const scenery = buildCoastalScenery(colors, pixelRatio);
  const stationVisuals = buildStationVisuals(colors);
  const aircraftRig = createAircraftRig(colors, pixelRatio);
  const cameraRig = createCameraRig();

  scene.add(scenery.group, stationVisuals.group, aircraftRig.root, aircraftRig.trail, cameraRig.pivot);

  const stationLabels = createStationLabels(stationVisuals.stations, labelLayer);
  const projected = new Vector3();
  const input = createDefaultFlightInput();
  const discoveredStations = new Set<string>();

  let isActive = true;
  let reducedMotion = initialReducedMotion;
  let disposed = false;
  let contextLost = false;
  let lastTime = performance.now();
  let lastStationEmitted: string | null = null;
  let hudTick = 0;

  function buildSnapshot(): DriveSnapshot {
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
      activeStationId: worldState.activeStationId,
      visitedCount: worldState.visitedStations.length,
      anglesDeg: cameraRig.getAnglesDeg(),
    };
  }

  function updateLabels(): void {
    projectStationLabels(stationLabels, canvas, cameraRig.camera, worldState, projected);
  }

  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cameraRig.camera.aspect = w / h;
    cameraRig.camera.updateProjectionMatrix();
  }

  function syncScene(dt: number, forceSnapCamera: boolean): void {
    const a = worldState.aircraft;
    aircraftRig.sync(a, worldState.elapsed, dt, reducedMotion);
    scenery.update(worldState, dt, reducedMotion);
    stationVisuals.update(
      worldState.activeStationId,
      worldState.visitedStations,
      worldState.elapsed,
      dt,
      reducedMotion,
    );
    aircraftGlow.position.set(a.x, a.y + 0.6, a.z);
    aircraftGlow.intensity = a.isBoosting ? 4.2 : 2.3;
    cameraRig.step(a, cameraRig.camera.aspect, dt, reducedMotion || forceSnapCamera);
  }

  function frame(now: number): void {
    if (disposed || contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = stepFlight(worldState, input, dt);
    if (events.activeStationId !== lastStationEmitted) {
      lastStationEmitted = events.activeStationId;
      callbacks.onStationChange?.(events.activeStationId);
    }
    if (events.enteredStationId && !discoveredStations.has(events.enteredStationId)) {
      discoveredStations.add(events.enteredStationId);
      callbacks.onStationDiscovered?.(events.enteredStationId);
    }
    if (events.ringClearedId) callbacks.onRingCleared?.(events.combo);
    if (events.barrelRollStarted) callbacks.onBarrelRoll?.();

    syncScene(dt, false);
    renderer.render(scene, cameraRig.camera);
    updateLabels();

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
  updateLabels();
  renderer.setAnimationLoop(frame);

  const resetCurrentAircraft = () => {
    resetAircraft(worldState);
    lastStationEmitted = worldState.activeStationId;
    syncScene(0.016, true);
    callbacks.onStationChange?.(worldState.activeStationId);
    callbacks.onSnapshot?.(buildSnapshot());
  };

  return {
    setInput(next) {
      Object.assign(input, next);
    },
    setActive(active) {
      isActive = active;
      if (active && !contextLost && !disposed) {
        lastTime = performance.now();
        renderer.setAnimationLoop(frame);
      } else {
        renderer.setAnimationLoop(null);
        renderer.render(scene, cameraRig.camera);
        updateLabels();
      }
    },
    setReducedMotion(reduced) {
      reducedMotion = reduced;
    },
    setAxisMode(mode) {
      cameraRig.setMode(mode);
    },
    applyAxisDrag(dx, dy, zTwistDelta) {
      cameraRig.applyDragDelta(dx, dy, zTwistDelta);
      if (!isActive) {
        cameraRig.step(worldState.aircraft, cameraRig.camera.aspect, 0.016, true);
        renderer.render(scene, cameraRig.camera);
        updateLabels();
      }
      callbacks.onSnapshot?.(buildSnapshot());
    },
    resetCamera() {
      cameraRig.resetAngles();
      callbacks.onSnapshot?.(buildSnapshot());
    },
    resetAircraft: resetCurrentAircraft,
    resetCar: resetCurrentAircraft,
    warpToStation(stationId) {
      const ok = warpToStation(worldState, stationId);
      if (ok) {
        lastStationEmitted = worldState.activeStationId;
        if (worldState.activeStationId && !discoveredStations.has(worldState.activeStationId)) {
          discoveredStations.add(worldState.activeStationId);
          callbacks.onStationDiscovered?.(worldState.activeStationId);
        }
        syncScene(0.016, true);
        callbacks.onStationChange?.(worldState.activeStationId);
        callbacks.onSnapshot?.(buildSnapshot());
      }
      return ok;
    },
    getSnapshot: buildSnapshot,
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      labelLayer.replaceChildren();
      disposeSubtree(scene);
      renderer.dispose();
    },
  };
}
