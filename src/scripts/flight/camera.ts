/** Chase and nose cameras. The chase view trails the jet a little, so turns and speed can be felt. */

import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import type { FlightState } from "./flight.ts";

export type View = "chase" | "nose";

export interface FlightCamera {
  camera: PerspectiveCamera;
  view: View;
  /** Turns the view while dragging; it drifts back once let go. */
  look(dx: number, dy: number, held: boolean): void;
  /** One hard knock, 0 to 1. */
  jolt(much: number): void;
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
  let left = 0; // seconds since the view was let go
  let fresh = true;
  let elapsed = 0;
  let lag = 0;
  let rush = 0;
  let wreck = 0;
  let knock = 0;

  /** Shakes the view: the burner's thump, air over the brakes, fast air near the ground. */
  const rattle = (s: FlightState, floor: (x: number, z: number) => number) => {
    const low = s.phase === "air" ? Math.max(0, 1 - (s.position.y - floor(s.position.x, s.position.z)) / 90) : 0;
    // The wing shakes the jet as it runs out of lift.
    const stall = s.phase === "air" ? Math.max(0, Math.min(1, (s.angle - 0.24) / 0.14)) : 0;
    const much = s.afterburner * 0.0032 + s.brake * 0.0036 + rush * rush * 0.0016 + low * rush * 0.0035 + (s.phase === "ground" ? Math.min(1, s.speed / 70) * 0.0014 : 0) + knock * 0.022 + stall * 0.0045;
    const t = elapsed;
    camera.rotateX((Math.sin(t * 71) + Math.sin(t * 43 + 1.3) * 0.8 + Math.sin(t * 113 + 0.4) * 0.5) * much);
    camera.rotateY((Math.sin(t * 59 + 2.1) + Math.sin(t * 97) * 0.6) * much * 0.7);
    camera.rotateZ((Math.sin(t * 37) + Math.sin(t * 83 + 0.9) * 0.6) * much);
  };

  return {
    camera,
    view: "chase",
    look(dx, dy, isHeld) {
      held = isHeld;
      yaw = Math.max(-3.1, Math.min(3.1, yaw - dx * 0.006));
      pitch = Math.max(-0.5, Math.min(1.1, pitch + dy * 0.005));
    },
    jolt: (much) => (knock = Math.max(knock, much)),
    snap() {
      fresh = true;
      knock = 0;
      yaw = pitch = 0;
    },
    update(s, dt, floor, calm) {
      elapsed += dt;
      knock *= Math.exp(-3.4 * dt);
      nose.set(0, 0, -1).applyQuaternion(s.attitude);
      top.set(0, 1, 0).applyQuaternion(s.attitude);
      // A turned view stays put while parked. In the air it waits a moment, then swings back behind the jet.
      left = held || s.speed < 15 ? 0 : left + dt;
      if (left > 1.5) {
        const back = Math.exp(-2.2 * dt);
        yaw *= back;
        pitch *= back;
      }
      // Speeding up leaves the camera behind and opens the view; braking throws it at the jet and closes the view in.
      rush = Math.max(0, Math.min(1, (s.speed - 110) / 290));
      const gentle = calm ? 0.35 : 1;
      const shove = Math.max(-4.5, Math.min(6.5, s.push * 0.115)) * gentle;
      lag = fresh ? 0 : lag + (shove - lag) * (1 - Math.exp(-5 * dt));
      const portrait = camera.aspect < 1;
      const fov = (portrait ? 72 : 54) + (rush * 14 + s.afterburner * 9 - s.brake * 4) * gentle;
      camera.fov = fresh ? fov : camera.fov + (fov - camera.fov) * (1 - Math.exp(-4.5 * dt));
      camera.updateProjectionMatrix();

      // After a crash the view backs off and climbs, to see what happened.
      wreck = s.phase === "crashed" && !fresh ? wreck + (1 - wreck) * (1 - Math.exp(-1.6 * dt)) : 0;
      if (this.view === "nose" && s.phase !== "crashed") {
        camera.position.copy(s.position).addScaledVector(nose, 6.6).addScaledVector(top, 0.55);
        camera.quaternion.copy(s.attitude).multiply(swing.setFromAxisAngle(UP, yaw));
        if (!calm) rattle(s, floor);
        fresh = true; // so the chase view starts cleanly when it comes back
        return;
      }

      // The chase view looks where the jet is going, not where its nose points: slow and nose-high, those differ.
      if (s.speed > 20 && s.phase === "air") nose.copy(s.velocity).normalize();
      const follow = fresh ? 1 : 1 - Math.exp(-5.5 * dt);
      trail.lerp(nose, follow).normalize();
      target.copy(top).multiplyScalar(0.62).addScaledVector(UP, top.y > -0.1 ? 0.38 : 0);
      roof.lerp(target, fresh ? 1 : 1 - Math.exp(-4.5 * dt)).normalize();
      fresh = false;

      const reach = (portrait ? 24 : 18.5) + rush * 2 + lag + wreck * 24;
      side.crossVectors(trail, roof).normalize();
      target.copy(trail).multiplyScalar(-1);
      target.applyQuaternion(swing.setFromAxisAngle(roof, yaw)).applyQuaternion(swing.setFromAxisAngle(side, -pitch));
      camera.position.copy(s.position).addScaledVector(target, reach).addScaledVector(roof, 4.4).addScaledVector(UP, wreck * 13);
      camera.position.y = Math.max(camera.position.y, floor(camera.position.x, camera.position.z) + 1.6);
      target.copy(s.position).addScaledVector(roof, 2.2).addScaledVector(trail, Math.abs(yaw) + Math.abs(pitch) > 0.05 ? 0 : 24);
      camera.up.copy(roof);
      camera.lookAt(target);
      if (!calm) rattle(s, floor);
    },
  };
}
