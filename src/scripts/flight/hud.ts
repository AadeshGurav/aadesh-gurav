/**
 * Head-up display for the nose view, drawn as a real jet shows it: the horizon and climb lines lie on the world outside,
 * and the small ring marks where the jet is really going. Put the ring on the runway and that is where it lands.
 */

import { Vector3, type PerspectiveCamera } from "three";
import type { FlightState } from "./flight.ts";

const RAD = Math.PI / 180;

export function createHud(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext("2d")!;
  const at = new Vector3();
  const ahead = new Vector3();
  const nose = new Vector3();
  let shown = false;

  /** Where a direction in the world falls on the screen, or null when it is behind or far to the side. */
  const place = (camera: PerspectiveCamera, dir: Vector3): [number, number] | null => {
    if (dir.dot(ahead) < 0.3) return null;
    at.copy(camera.position).addScaledVector(dir, 1000).project(camera);
    return [(at.x * 0.5 + 0.5) * canvas.clientWidth, (0.5 - at.y * 0.5) * canvas.clientHeight];
  };
  const dir = new Vector3();
  const toward = (heading: number, climb: number) => dir.set(Math.sin(heading) * Math.cos(climb), Math.sin(climb), -Math.cos(heading) * Math.cos(climb));

  return {
    draw(camera: PerspectiveCamera, s: FlightState, on: boolean) {
      if (!on) {
        if (shown) canvas.hidden = true;
        shown = false;
        return;
      }
      canvas.hidden = false;
      shown = true;
      const ratio = Math.min(2, devicePixelRatio);
      const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, w, h);
      camera.updateMatrixWorld();
      camera.getWorldDirection(ahead);
      nose.set(0, 0, -1).applyQuaternion(s.attitude);
      const heading = Math.atan2(nose.x, -nose.z);
      const climb = Math.asin(Math.max(-1, Math.min(1, nose.y)));

      const lines = new Path2D();
      const marks: [string, number, number][] = [];
      const stroke = (a: [number, number] | null, b: [number, number] | null) => {
        if (!a || !b) return;
        lines.moveTo(...a);
        lines.lineTo(...b);
      };
      const middle = Math.round(climb / RAD / 10) * 10;
      for (let step = middle - 20; step <= middle + 20; step += 10) {
        if (Math.abs(step) > 80) continue;
        const [inner, outer] = step ? [3, 7.5] : [3, 22];
        for (const side of [-1, 1]) {
          const wide = (degrees: number) => place(camera, toward(heading + (side * degrees * RAD) / Math.cos(step * RAD), step * RAD));
          const a = wide(inner);
          const b = wide(outer);
          stroke(a, b);
          if (step && side > 0 && b) marks.push([String(Math.abs(step)), b[0] + 6, b[1]]);
          // Small ticks point to the horizon.
          if (step) stroke(b, place(camera, toward(heading + (side * outer * RAD) / Math.cos(step * RAD), (step - Math.sign(step) * 0.9) * RAD)));
        }
      }
      // Coming in to land: the usual three-degree slope, dashed. Runway on the dashes, ring on the runway.
      if (s.gear > 0.5 && s.phase === "air" && Math.abs(climb) < 0.5) for (let k = -4; k < 4; k++) stroke(place(camera, toward(heading + (k * 1.6 + 0.4) * RAD, -3 * RAD)), place(camera, toward(heading + (k * 1.6 + 1.2) * RAD, -3 * RAD)));

      const cross = place(camera, nose);
      if (cross) {
        const [x, y] = cross;
        lines.moveTo(x - 14, y);
        lines.lineTo(x - 7, y + 6);
        lines.lineTo(x, y);
        lines.lineTo(x + 7, y + 6);
        lines.lineTo(x + 14, y);
      }
      const going = s.speed > 20 ? place(camera, dir.copy(s.velocity).normalize()) : null;
      if (going) {
        const [x, y] = going;
        lines.moveTo(x + 7, y);
        lines.arc(x, y, 7, 0, Math.PI * 2);
        for (const [a, b, c, d] of [[-19, 0, -7, 0], [7, 0, 19, 0], [0, -7, 0, -15]]) {
          lines.moveTo(x + a, y + b);
          lines.lineTo(x + c, y + d);
        }
      }
      pen.lineCap = "round";
      pen.font = "600 13px system-ui, sans-serif";
      pen.textBaseline = "middle";
      // A dark edge under the green keeps it readable against cloud and sea alike.
      for (const [color, wide] of [["rgb(4 20 12 / 0.55)", 4.5], ["#8dffb4", 1.8]] as const) {
        pen.strokeStyle = color;
        pen.lineWidth = wide;
        pen.stroke(lines);
        for (const [text, x, y] of marks) {
          pen.lineWidth = 3;
          if (wide > 2) pen.strokeText(text, x, y);
          else {
            pen.fillStyle = color;
            pen.fillText(text, x, y);
          }
        }
      }
    },
  };
}
