/**
 * Numbered balloons over the stage, each on a leader to its part, the way an
 * inspection drawing is ballooned. The numbers match the list under the drawing.
 */
import { Vector3, type Camera, type Object3D } from "three";
import type { Part } from "./formations/primitives";

/** Pixels from a part to the centre of its balloon, and the balloon's own radius. */
const LEADER = 38;
const RADIUS = 12;
/** How close the pointer has to be to a part to mean it. */
const REACH = 96;

const clamp = (v: number, size: number) => Math.min(size - RADIUS - 2, Math.max(RADIUS + 2, v));

export function createBalloons(layer: HTMLElement) {
  const centre = new Vector3();
  let pins: { at: Vector3; el: HTMLElement; x: number; y: number; ndc: [number, number] }[] = [];

  return {
    set(parts: Part[]): void {
      pins = parts.map(({ at, order }, n) => {
        const el = document.createElement("span");
        el.className = "balloon";
        el.innerHTML = `<b>${n + 1}</b>`;
        el.style.setProperty("--wait", `${Math.round(450 + order * 700)}ms`);
        return { at: new Vector3(...at), el, x: 0, y: 0, ndc: [0, 0] };
      });
      layer.replaceChildren(...pins.map((p) => p.el));
    },

    place(canvas: HTMLCanvasElement, world: Object3D, camera: Camera, part: number): void {
      const { clientWidth: w, clientHeight: h } = canvas;
      pins.forEach((pin, n) => {
        centre.copy(pin.at).applyMatrix4(world.matrixWorld).project(camera);
        pin.ndc = [centre.x, centre.y];
        pin.x = ((centre.x + 1) / 2) * w;
        pin.y = ((1 - centre.y) / 2) * h;
        // Leaders lean outward and up, so balloons clear the drawing. None leaves the canvas.
        const out = Math.atan2(pin.y - h / 2 - h * 0.08, pin.x - w / 2);
        const x = clamp(pin.x + Math.cos(out) * LEADER, w) - pin.x;
        const y = clamp(pin.y + Math.sin(out) * LEADER, h) - pin.y;
        pin.el.style.transform = `translate(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px)`;
        pin.el.style.setProperty("--turn", `${Math.atan2(y, x).toFixed(3)}rad`);
        pin.el.style.setProperty("--lead", `${Math.max(0, Math.hypot(x, y) - RADIUS).toFixed(1)}px`);
        (pin.el.firstChild as HTMLElement).style.transform = `translate(calc(${x.toFixed(1)}px - 50%), calc(${y.toFixed(1)}px - 50%))`;
        pin.el.classList.toggle("is-lit", n === part);
      });
    },

    /** Where a part is on the canvas, in clip space. */
    where: (n: number): [number, number] => pins[n]?.ndc ?? [0, 0],

    nearest(x: number, y: number): number {
      const near = pins.map((p) => Math.hypot(p.x - x, p.y - y));
      const best = near.indexOf(Math.min(...near));
      return near[best] < REACH ? best : -1;
    },
  };
}
