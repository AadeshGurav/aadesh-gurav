/** The jet after it hits: its own parts come apart and tumble as solid blocks (physics.ts), scorched and burning. */

import { Box3, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from "three";
import type { FlightState } from "./flight.ts";
import { tumble, type Body } from "./physics.ts";

/** How heavy each part is, in kg. The parts are named in jet.ts. */
const WEIGHT: Record<string, number> = { nose: 700, front: 2200, rear: 3000, left: 700, right: 700, fin: 260, gear: 300 };

export function createWreck(jet: Group) {
  const group = new Group();
  group.visible = false;
  const burnt = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  const scorch = (from: MeshStandardMaterial) => {
    const known = burnt.get(from);
    if (known) return known;
    const made = from.clone();
    made.color.multiply(new Color(0.3, 0.28, 0.27));
    made.roughness = 1;
    made.metalness *= 0.4;
    burnt.set(from, made);
    return made;
  };

  // Copies share the jet's shapes, so this costs only the list of parts.
  jet.updateMatrixWorld(true);
  const home = jet.matrixWorld.clone().invert();
  const parts = new Map<string, Mesh[]>();
  jet.traverse((o) => {
    const part = o.userData.part as string | undefined;
    if (!(o instanceof Mesh) || !part || !(o.material instanceof MeshStandardMaterial)) return;
    const copy = new Mesh(o.geometry, scorch(o.material));
    copy.applyMatrix4(new Matrix4().multiplyMatrices(home, o.matrixWorld));
    copy.castShadow = true;
    parts.set(part, [...(parts.get(part) ?? []), copy]);
  });
  const pieces = [...parts].map(([name, meshes]) => {
    const holder = new Group();
    const box = new Box3();
    for (const mesh of meshes) box.expandByObject(mesh);
    const middle = box.getCenter(new Vector3());
    for (const mesh of meshes) {
      mesh.position.sub(middle);
      holder.add(mesh);
    }
    group.add(holder);
    const half = box.getSize(new Vector3()).multiplyScalar(0.5).clampScalar(0.12, 10);
    const body: Body = { half, mass: WEIGHT[name] ?? 300, position: new Vector3(), velocity: new Vector3(), turn: new Quaternion(), spin: new Vector3() };
    return { name, holder: holder as Object3D, middle, body };
  });
  const any = (much: number) => (Math.random() - 0.5) * 2 * much;

  return {
    group,
    /** Burning parts, for the fire and smoke. */
    burning: pieces.filter(({ name }) => name === "rear" || name === "front").map(({ body }) => body.position),
    /** Breaks the jet up where it is, moving at `velocity`. */
    start(s: FlightState, velocity: Vector3) {
      group.visible = true;
      for (const { middle, body } of pieces) {
        body.turn.copy(s.attitude);
        body.position.copy(middle).applyQuaternion(s.attitude);
        // The ground takes most of the speed; the blast throws the parts apart.
        body.velocity.copy(velocity).multiplyScalar(0.22 + Math.random() * 0.16);
        body.velocity.y = Math.abs(velocity.y) * 0.12;
        const throwOut = 7000 / (body.mass + 500);
        body.velocity.addScaledVector(body.position, throwOut * 0.35);
        body.velocity.y += 3 + throwOut * (0.6 + Math.random());
        body.spin.set(any(1), any(1), any(1)).multiplyScalar(1.4 + throwOut * 0.7);
        body.position.add(s.position);
      }
    },
    clear: () => (group.visible = false),
    update(dt: number, floor: (x: number, z: number, y: number) => number, wet: (x: number, z: number) => boolean) {
      if (!group.visible) return;
      for (const { holder, body } of pieces) {
        tumble(body, Math.min(dt, 0.05), floor, wet);
        holder.position.copy(body.position);
        holder.quaternion.copy(body.turn);
        holder.visible = body.position.y > -6;
      }
    },
    dispose() {
      for (const material of burnt.values()) material.dispose();
    },
  };
}
