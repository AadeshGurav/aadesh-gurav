/** Chase and nose cameras. The chase view trails the jet a little, so turns and speed can be felt. */

import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { FlightState } from "./flight.ts";

export type View = "chase" | "nose";

export interface FlightCamera {
  camera: PerspectiveCamera;
  view: View;
  /** Turns the view while dragging; it drifts back once let go. */
  look(dx: number, dy: number, held: boolean): void;
  update(state: FlightState, dt: number, floor: (x: number, z: number) => number, calm: boolean): void;
  snap(): void;
}

const UP = new Vector3(0, 1, 0);

export function createFlightCamera(near: number): FlightCamera {
  const camera = new PerspectiveCamera(60, 1, near, 260_000);
  const nose = new Vector3();
  const top = new Vector3();
  const trail = new Vector3(0, 0, -1);
  const roof = new Vector3(0, 1, 0);
  const target = new Vector3();
  const side = new Vector3();
  const swing = new Quaternion();
  let yaw = 0;
  let pitch = 0;
  let held = false;
  let fresh = true;
  let elapsed = 0;

  return {
    camera,
    view: "chase",
    look(dx, dy, isHeld) {
      held = isHeld;
      yaw = Math.max(-3.1, Math.min(3.1, yaw - dx * 0.006));
      pitch = Math.max(-0.5, Math.min(1.1, pitch + dy * 0.005));
    },
    snap() {
      fresh = true;
      yaw = pitch = 0;
    },
    update(s, dt, floor, calm) {
      elapsed += dt;
      nose.set(0, 0, -1).applyQuaternion(s.attitude);
      top.set(0, 1, 0).applyQuaternion(s.attitude);
      if (!held) {
        const back = Math.exp(-2.2 * dt);
        yaw *= back;
        pitch *= back;
      }
      const rush = Math.max(0, Math.min(1, (s.speed - 120) / 300));
      const portrait = camera.aspect < 1;
      const fov = (portrait ? 74 : 56) + rush * 14;
      if (Math.abs(camera.fov - fov) > 0.05 || fresh) {
        camera.fov = fresh ? fov : camera.fov + (fov - camera.fov) * (1 - Math.exp(-3 * dt));
      }
      camera.updateProjectionMatrix();

      if (this.view === "nose") {
        camera.position.copy(s.position).addScaledVector(nose, 6.6).addScaledVector(top, 0.55);
        camera.quaternion.copy(s.attitude).multiply(swing.setFromAxisAngle(UP, yaw));
        fresh = true; // so the chase view starts cleanly when it comes back
        return;
      }

      const follow = fresh ? 1 : 1 - Math.exp(-5.5 * dt);
      trail.lerp(nose, follow).normalize();
      target.copy(top).multiplyScalar(0.62).addScaledVector(UP, top.y > -0.1 ? 0.38 : 0);
      roof.lerp(target, fresh ? 1 : 1 - Math.exp(-4.5 * dt)).normalize();
      fresh = false;

      const reach = (portrait ? 25 : 20) + rush * 5;
      side.crossVectors(trail, roof).normalize();
      target.copy(trail).multiplyScalar(-1);
      target.applyQuaternion(swing.setFromAxisAngle(roof, yaw)).applyQuaternion(swing.setFromAxisAngle(side, -pitch));
      camera.position.copy(s.position).addScaledVector(target, reach).addScaledVector(roof, 4.4);
      if (!calm && s.afterburner > 0.3) {
        const shake = s.afterburner * 0.035;
        camera.position.addScaledVector(side, Math.sin(elapsed * 61) * shake).addScaledVector(roof, Math.sin(elapsed * 47) * shake);
      }
      camera.position.y = Math.max(camera.position.y, floor(camera.position.x, camera.position.z) + 1.6);
      target.copy(s.position).addScaledVector(roof, 2.2).addScaledVector(trail, Math.abs(yaw) + Math.abs(pitch) > 0.05 ? 0 : 24);
      camera.up.copy(roof);
      camera.lookAt(target);
    },
  };
}
