/**
 * Main Three.js Coastal Drive scene orchestrator:
 * renderer lifecycle, WebGL context recovery, floating labels, and disposal.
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
  type Object3D,
} from "three";
import { createCameraRig, type AxisMode } from "./camera-rig.ts";
import { buildStationVisuals } from "./monuments.ts";
import { toThreeColors, type DrivePalette } from "./palette.ts";
import { createWorldState, resetVehicle, stepWorld, warpToStation } from "./physics.ts";
import { buildCoastalScenery } from "./scenery.ts";
import type { DriveInput } from "./types.ts";
import { createVehicleRig } from "./vehicle-mesh.ts";

export interface DriveSnapshot {
  speedKmh: number;
  boostEnergy: number;
  activeStationId: string | null;
  visitedCount: number;
  knockCount: number;
  anglesDeg: { x: number; y: number; z: number };
}

export interface DriveWorld {
  setInput(next: Partial<DriveInput>): void;
  setActive(active: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setAxisMode(mode: AxisMode): void;
  applyAxisDrag(dx: number, dy: number, zTwistDelta?: number): void;
  resetCamera(): void;
  resetCar(): void;
  warpToStation(stationId: string): boolean;
  getSnapshot(): DriveSnapshot;
  dispose(): void;
}

export interface DriveCallbacks {
  onStationChange?: (stationId: string | null) => void;
  onSnapshot?: (snapshot: DriveSnapshot) => void;
}

function disposeSubtree(root: Object3D): void {
  root.traverse((obj) => {
    const meshObj = obj as { geometry?: { dispose?: () => void }; material?: unknown; dispose?: () => void };
    meshObj.geometry?.dispose?.();
    const mats = Array.isArray(meshObj.material) ? meshObj.material : [meshObj.material];
    for (const mat of mats) {
      if (!mat || typeof mat !== "object") continue;
      for (const val of Object.values(mat)) {
        if (val && typeof val === "object" && "isTexture" in val) {
          (val as { dispose?: () => void }).dispose?.();
        }
      }
      (mat as { dispose?: () => void }).dispose?.();
    }
    if (obj !== root) meshObj.dispose?.();
  });
}

export function createDriveWorld(
  canvas: HTMLCanvasElement,
  labelLayer: HTMLElement,
  palette: DrivePalette,
  initialReducedMotion: boolean,
  callbacks: DriveCallbacks = {},
): DriveWorld {
  const colors = toThreeColors(palette);
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const maxDpr = window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new Scene();
  scene.background = colors.paper;
  scene.fog = new FogExp2(colors.paper.getHex(), 0.0115);

  const hemiLight = new HemisphereLight(colors.ink, colors.paper, 0.95);
  const sunLight = new DirectionalLight(0xfff1dc, 1.85);
  sunLight.position.set(22, 34, 18);
  const rimLight = new DirectionalLight(colors.accent, 0.72);
  rimLight.position.set(-24, 14, -22);
  const carGlow = new PointLight(colors.accent, 2.2, 12, 1.6);
  scene.add(hemiLight, sunLight, rimLight, carGlow);

  const worldState = createWorldState();
  const scenery = buildCoastalScenery(colors);
  const { group: stationsGroup, stations } = buildStationVisuals(colors);
  const vehicleRig = createVehicleRig(colors);
  const cameraRig = createCameraRig();

  scene.add(scenery.group, stationsGroup, vehicleRig.root, cameraRig.pivot);

  const stationLabels = stations.map((item) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "drive-label";
    el.textContent = item.station.label;
    el.dataset.stationId = item.station.id;
    return { item, el };
  });
  labelLayer.replaceChildren(...stationLabels.map((l) => l.el));

  const projected = new Vector3();
  const input: DriveInput = { throttle: 0, steer: 0, boost: false, hop: false };
  let isActive = true;
  let reducedMotion = initialReducedMotion;
  let disposed = false;
  let contextLost = false;
  let lastTime = performance.now();
  let lastStationEmitted: string | null = null;
  let hudTick = 0;

  function buildSnapshot(): DriveSnapshot {
    return {
      speedKmh: Math.round(Math.abs(worldState.vehicle.speed) * 4.2),
      boostEnergy: worldState.vehicle.boostEnergy,
      activeStationId: worldState.activeStationId,
      visitedCount: worldState.visitedStations.length,
      knockCount: worldState.knockCount,
      anglesDeg: cameraRig.getAnglesDeg(),
    };
  }

  function updateLabels(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;

    for (const { item, el } of stationLabels) {
      projected.copy(item.labelAnchor).project(cameraRig.camera);
      const behind = projected.z > 1 || projected.z < -1;
      const x = ((projected.x + 1) * 0.5) * w;
      const y = ((1 - projected.y) * 0.5) * h;
      const offscreen = behind || x < -40 || x > w + 40 || y < -20 || y > h + 20;
      el.hidden = offscreen;
      if (!offscreen) {
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      const active = worldState.activeStationId === item.station.id;
      el.dataset.active = String(active);
      el.dataset.visited = String(worldState.visitedStations.includes(item.station.id));
    }
  }

  function resize(): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cameraRig.camera.aspect = w / h;
    cameraRig.camera.updateProjectionMatrix();
  }

  function frame(now: number): void {
    if (disposed || contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = stepWorld(worldState, input, dt);
    if (events.activeStationId !== lastStationEmitted) {
      lastStationEmitted = events.activeStationId;
      callbacks.onStationChange?.(events.activeStationId);
    }

    vehicleRig.sync(worldState.vehicle, dt, reducedMotion);
    scenery.syncProps(worldState.props);
    carGlow.position.set(worldState.vehicle.x, worldState.vehicle.y + 1.2, worldState.vehicle.z);

    if (!reducedMotion) {
      for (const s of stations) {
        const isCurrent = worldState.activeStationId === s.station.id;
        s.monument.rotation.y += dt * (isCurrent ? 1.15 : 0.35);
        s.padRingMat.opacity = isCurrent ? 0.92 : 0.42 + 0.1 * Math.sin(worldState.elapsed * 2.4);
      }
    }

    cameraRig.step(
      worldState.vehicle.x,
      worldState.vehicle.y,
      worldState.vehicle.z,
      cameraRig.camera.aspect,
      dt,
      reducedMotion,
    );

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
  cameraRig.step(worldState.vehicle.x, 0, worldState.vehicle.z, cameraRig.camera.aspect, 0.016, true);
  renderer.setAnimationLoop(frame);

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
        cameraRig.step(worldState.vehicle.x, worldState.vehicle.y, worldState.vehicle.z, cameraRig.camera.aspect, 0.016, true);
        renderer.render(scene, cameraRig.camera);
        updateLabels();
      }
      callbacks.onSnapshot?.(buildSnapshot());
    },
    resetCamera() {
      cameraRig.resetAngles();
      callbacks.onSnapshot?.(buildSnapshot());
    },
    resetCar() {
      resetVehicle(worldState);
      lastStationEmitted = worldState.activeStationId;
      callbacks.onStationChange?.(worldState.activeStationId);
      callbacks.onSnapshot?.(buildSnapshot());
    },
    warpToStation(stationId) {
      const ok = warpToStation(worldState, stationId);
      if (ok) {
        lastStationEmitted = worldState.activeStationId;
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
