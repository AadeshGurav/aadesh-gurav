/**
 * DOM station beacon label projection, default flight input, and Three.js subtree disposal.
 */

import { type Camera, type Object3D, Vector3 } from "three";
import type { StationVisual } from "./monuments.ts";
import type { FlightInput, WorldState } from "./types.ts";

export interface StationLabelNode {
  item: StationVisual;
  el: HTMLButtonElement;
}

export function createDefaultFlightInput(): FlightInput {
  return {
    pitchUp: false,
    pitchDown: false,
    turnLeft: false,
    turnRight: false,
    boost: false,
    brake: false,
    rollLeft: false,
    rollRight: false,
    stickX: 0,
    stickY: 0,
  };
}

export function createStationLabels(
  stations: readonly StationVisual[],
  labelLayer: HTMLElement,
): StationLabelNode[] {
  const nodes = stations.map((item) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "drive-label";
    el.textContent = item.station.label;
    el.dataset.stationId = item.station.id;
    return { item, el };
  });
  labelLayer.replaceChildren(...nodes.map((n) => n.el));
  return nodes;
}

export function projectStationLabels(
  nodes: readonly StationLabelNode[],
  canvas: HTMLCanvasElement,
  camera: Camera,
  worldState: WorldState,
  scratch: Vector3,
): void {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;

  for (const { item, el } of nodes) {
    scratch.copy(item.labelAnchor).project(camera);
    const behind = scratch.z > 1 || scratch.z < -1;
    const x = (scratch.x + 1) * 0.5 * w;
    const y = (1 - scratch.y) * 0.5 * h;
    const offscreen = behind || x < -40 || x > w + 40 || y < -20 || y > h + 20;
    el.hidden = offscreen;
    if (!offscreen) {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
    el.dataset.active = String(worldState.activeStationId === item.station.id);
    el.dataset.visited = String(worldState.visitedStations.includes(item.station.id));
  }
}

export function disposeSubtree(root: Object3D): void {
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
