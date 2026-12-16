/**
 * HTML part labels overlaid on the WebGL stage canvas, projected from 3D formation anchors.
 */
import { Vector3, type Camera, type Object3D } from "three";
import { partLabels, type FormationId } from "./formations";

export interface StageLabelOverlay {
  set(id: FormationId): void;
  place(visible: boolean, canvas: HTMLCanvasElement, world: Object3D, camera: Camera): void;
  clear(): void;
}

export function createLabelOverlay(labelLayer: HTMLElement): StageLabelOverlay {
  const anchor = new Vector3();
  const centre = new Vector3();
  let labels: { at: Vector3; el: HTMLElement }[] = [];

  return {
    set(id) {
      labels = partLabels(id).map(({ at, text }) => {
        const el = document.createElement("span");
        el.className = "stage__label";
        el.textContent = text;
        return { at: new Vector3(...at), el };
      });
      labelLayer.replaceChildren(...labels.map((l) => l.el));
    },
    place(visible, canvas, world, camera) {
      labelLayer.dataset.visible = String(visible);
      if (!visible) return;
      const { clientWidth: w, clientHeight: h } = canvas;
      centre.setFromMatrixPosition(world.matrixWorld).project(camera);
      for (const { at, el } of labels) {
        anchor.copy(at).applyMatrix4(world.matrixWorld).project(camera);
        const x = ((anchor.x + 1) / 2) * w;
        const y = ((1 - anchor.y) / 2) * h;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.dataset.side = x > w * 0.62 ? "left" : "right";
        el.dataset.back = String(anchor.z > centre.z + 0.0005); // turned away: recede
      }
    },
    clear() {
      labels = [];
      labelLayer.replaceChildren();
    },
  };
}
