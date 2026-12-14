/**
 * Stylized low-poly Konkan Coastal Buggy / F1-inspired Rover mesh
 * with steering front knuckles, spinning wheels, suspension tilt, and boost particles.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  type Object3D,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import type { VehicleState } from "./types.ts";

export interface VehicleRig {
  root: Group;
  sync(state: VehicleState, dt: number, reducedMotion: boolean): void;
}

const PARTICLE_COUNT = 44;

export function createVehicleRig(colors: ThreeDriveColors): VehicleRig {
  const root = new Group();
  const chassis = new Group();
  root.add(chassis);

  const bodyMat = new MeshStandardMaterial({
    color: colors.accent,
    roughness: 0.36,
    metalness: 0.25,
  });
  const darkMat = new MeshStandardMaterial({
    color: colors.paper2,
    roughness: 0.55,
    metalness: 0.35,
  });
  const creamMat = new MeshStandardMaterial({
    color: colors.ink,
    roughness: 0.4,
    metalness: 0.15,
  });
  const tireMat = new MeshStandardMaterial({
    color: 0x10161a,
    roughness: 0.85,
    metalness: 0.08,
  });
  const glowMat = new MeshBasicMaterial({ color: colors.ink });
  const thrusterMat = new MeshBasicMaterial({ color: colors.accent });

  // Ground shadow disc
  const shadow = new Mesh(
    new CircleGeometry(1.18, 20),
    new MeshBasicMaterial({ color: 0x040a0e, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Lower chassis tub & nose
  const tub = new Mesh(new BoxGeometry(1.18, 0.34, 2.15), darkMat);
  tub.position.set(0, 0.42, 0.05);
  chassis.add(tub);

  const cowl = new Mesh(new BoxGeometry(0.92, 0.26, 1.55), bodyMat);
  cowl.position.set(0, 0.62, -0.05);
  chassis.add(cowl);

  const nose = new Mesh(new BoxGeometry(0.56, 0.2, 0.72), bodyMat);
  nose.position.set(0, 0.48, -1.06);
  nose.rotation.x = 0.12;
  chassis.add(nose);

  // Sidepods & intake stripe
  for (const side of [-1, 1]) {
    const pod = new Mesh(new BoxGeometry(0.28, 0.24, 1.15), creamMat);
    pod.position.set(side * 0.62, 0.48, 0.15);
    chassis.add(pod);
  }

  // Front aero wing
  const frontWing = new Mesh(new BoxGeometry(1.48, 0.08, 0.36), creamMat);
  frontWing.position.set(0, 0.28, -1.32);
  chassis.add(frontWing);

  // Roll hoop & cockpit visor
  const visor = new Mesh(new BoxGeometry(0.58, 0.2, 0.56), darkMat);
  visor.position.set(0, 0.78, 0.1);
  chassis.add(visor);

  const rollHoop = new Mesh(new BoxGeometry(0.68, 0.28, 0.12), creamMat);
  rollHoop.position.set(0, 0.88, 0.44);
  chassis.add(rollHoop);

  // Rear F1 wing
  const wingPylon = new Mesh(new BoxGeometry(0.2, 0.38, 0.16), darkMat);
  wingPylon.position.set(0, 0.76, 1.02);
  chassis.add(wingPylon);

  const rearWing = new Mesh(new BoxGeometry(1.5, 0.08, 0.42), bodyMat);
  rearWing.position.set(0, 0.98, 1.08);
  rearWing.rotation.x = -0.14;
  chassis.add(rearWing);

  // Headlights & twin boost nozzles
  for (const side of [-1, 1]) {
    const lamp = new Mesh(new BoxGeometry(0.18, 0.08, 0.08), glowMat);
    lamp.position.set(side * 0.36, 0.47, -1.26);
    chassis.add(lamp);

    const nozzle = new Mesh(new CylinderGeometry(0.09, 0.12, 0.22, 8), thrusterMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side * 0.24, 0.45, 1.18);
    chassis.add(nozzle);
  }

  // Four wheels (front two have steer pivots)
  const wheelGeo = new CylinderGeometry(0.35, 0.35, 0.26, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new CylinderGeometry(0.17, 0.17, 0.28, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const frontPivots: Object3D[] = [];
  const spinWheels: Object3D[] = [];

  const wheelOffsets: readonly { x: number; z: number; front: boolean }[] = [
    { x: -0.78, z: -0.78, front: true },
    { x: 0.78, z: -0.78, front: true },
    { x: -0.82, z: 0.78, front: false },
    { x: 0.82, z: 0.78, front: false },
  ];

  for (const offset of wheelOffsets) {
    const pivot = new Group();
    pivot.position.set(offset.x, 0.35, offset.z);
    const wheel = new Group();
    wheel.add(new Mesh(wheelGeo, tireMat));
    wheel.add(new Mesh(hubGeo, creamMat));
    pivot.add(wheel);
    chassis.add(pivot);
    if (offset.front) frontPivots.push(pivot);
    spinWheels.push(wheel);
  }

  // Exhaust / drift particle trail in world space (attached to parent scene by caller if desired, or root-local offset)
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const ages = new Float32Array(PARTICLE_COUNT);
  const vels = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) ages[i] = 1;

  const particleGeo = new BufferGeometry();
  const posAttr = new BufferAttribute(positions, 3);
  particleGeo.setAttribute("position", posAttr);
  const particleMat = new PointsMaterial({
    color: colors.accent,
    size: 0.32,
    transparent: true,
    opacity: 0.78,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const particles = new Points(particleGeo, particleMat);
  particles.frustumCulled = false;
  root.add(particles);

  let spawnCursor = 0;

  return {
    root,
    sync(state: VehicleState, dt: number, reducedMotion: boolean) {
      root.position.set(state.x, state.y, state.z);
      root.rotation.y = state.heading;

      chassis.rotation.x = state.pitch;
      chassis.rotation.z = state.roll;

      const shadowScale = Math.max(0.55, 1 - state.y * 0.14);
      shadow.position.y = Math.max(0.02, -state.y + 0.02);
      shadow.scale.set(shadowScale, shadowScale, 1);
      (shadow.material as MeshBasicMaterial).opacity = 0.42 * shadowScale;

      for (const pivot of frontPivots) {
        pivot.rotation.y = state.steerAngle;
      }
      for (const wheel of spinWheels) {
        wheel.rotation.x = -state.wheelSpin;
      }

      thrusterMat.color.copy(state.isBoosting ? colors.ink : colors.accent);

      if (reducedMotion) {
        particles.visible = false;
        return;
      }
      particles.visible = true;

      const emitActive = state.isBoosting || state.isDrifting || Math.abs(state.speed) > 12;
      if (emitActive) {
        const bursts = state.isBoosting ? 3 : 1;
        for (let b = 0; b < bursts; b++) {
          const i = spawnCursor;
          spawnCursor = (spawnCursor + 1) % PARTICLE_COUNT;
          const side = i % 2 === 0 ? -0.24 : 0.24;
          positions[i * 3] = side + (Math.random() - 0.5) * 0.18;
          positions[i * 3 + 1] = 0.42 + Math.random() * 0.12;
          positions[i * 3 + 2] = 1.25;
          vels[i * 3] = (Math.random() - 0.5) * 0.9;
          vels[i * 3 + 1] = 0.7 + Math.random() * 0.8;
          vels[i * 3 + 2] = 2.8 + Math.random() * 2.5;
          ages[i] = 0;
        }
      }

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (ages[i] >= 1) {
          positions[i * 3 + 1] = -999;
          continue;
        }
        ages[i] += dt * (state.isBoosting ? 2.6 : 1.9);
        positions[i * 3] += vels[i * 3] * dt;
        positions[i * 3 + 1] += vels[i * 3 + 1] * dt;
        positions[i * 3 + 2] += vels[i * 3 + 2] * dt;
      }
      posAttr.needsUpdate = true;
      particleMat.color.copy(state.isBoosting ? colors.accent : colors.muted);
    },
  };
}
