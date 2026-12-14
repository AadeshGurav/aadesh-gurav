/**
 * Sculpted Konkan Twin-Tail Interceptor / Experimental Jet mesh
 * with articulated control surfaces and dynamic afterburners.
 */

import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Points,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { createAircraftTrail } from "./aircraft-trail.ts";
import type { ThreeDriveColors } from "./palette.ts";
import type { AircraftState } from "./types.ts";

export interface AircraftRig {
  root: Group;
  trail: Points;
  sync(state: AircraftState, elapsed: number, dt: number, reducedMotion: boolean): void;
}

function buildDeltaWingGeo(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-0.34, -0.58);
  shape.lineTo(-1.96, 0.64);
  shape.lineTo(-1.96, 1.02);
  shape.lineTo(-0.42, 1.12);
  shape.lineTo(0.42, 1.12);
  shape.lineTo(1.96, 1.02);
  shape.lineTo(1.96, 0.64);
  shape.lineTo(0.34, -0.58);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildTailFinGeo(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.68, 0);
  shape.lineTo(0.84, 0.68);
  shape.lineTo(0.46, 0.68);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.018, 0, -0.32);
  return geo;
}

export function createAircraftRig(colors: ThreeDriveColors, pixelRatio = 1): AircraftRig {
  const root = new Group();
  root.rotation.order = "YXZ";
  const airframe = new Group();
  root.add(airframe);

  const slateMat = new MeshStandardMaterial({ color: colors.paper3, roughness: 0.28, metalness: 0.66 });
  const darkHullMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.38, metalness: 0.58 });
  const ivoryMat = new MeshStandardMaterial({ color: colors.ink, roughness: 0.34, metalness: 0.24 });
  const trimMat = new MeshStandardMaterial({
    color: colors.accent,
    emissive: colors.accent,
    emissiveIntensity: 0.42,
    roughness: 0.3,
    metalness: 0.35,
  });
  const canopyMat = new MeshPhysicalMaterial({
    color: colors.paper3,
    emissive: colors.paper2,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glowLateriteMat = new MeshBasicMaterial({ color: colors.lateriteGlow });
  const glowCreamMat = new MeshBasicMaterial({ color: colors.ink });

  // Faceted sea-slate fuselage & pointed nose (-Z forward)
  const forwardBody = new Mesh(new CylinderGeometry(0.18, 0.34, 1.82, 6), slateMat);
  forwardBody.rotation.x = Math.PI / 2;
  forwardBody.scale.set(1.24, 1, 0.72);
  forwardBody.position.set(0, 0.02, -0.34);

  const noseCone = new Mesh(new ConeGeometry(0.18, 0.88, 6), darkHullMat);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.scale.set(1.2, 1, 0.72);
  noseCone.position.set(0, 0.02, -1.68);

  const noseTrim = new Mesh(new TorusGeometry(0.185, 0.022, 6, 12), glowLateriteMat);
  noseTrim.scale.set(1.18, 0.72, 1);
  noseTrim.position.set(0, 0.02, -1.24);

  const aftHull = new Mesh(new BoxGeometry(0.76, 0.32, 1.36), darkHullMat);
  aftHull.position.set(0, 0.02, 0.76);

  const spine = new Mesh(new BoxGeometry(0.24, 0.14, 1.48), ivoryMat);
  spine.position.set(0, 0.2, 0.44);
  airframe.add(forwardBody, noseCone, noseTrim, aftHull, spine);

  // Dorsal speedbrake flap
  const airbrakePivot = new Group();
  airbrakePivot.position.set(0, 0.26, 0.36);
  const airbrakePanel = new Mesh(new BoxGeometry(0.32, 0.05, 0.52), trimMat);
  airbrakePanel.position.set(0, 0, 0.26);
  airbrakePivot.add(airbrakePanel);
  airframe.add(airbrakePivot);

  // Luminous cockpit canopy + glowing laterite rim
  const canopy = new Mesh(new SphereGeometry(0.24, 14, 10), canopyMat);
  canopy.scale.set(0.86, 0.62, 2.25);
  canopy.position.set(0, 0.22, -0.52);

  const canopyRim = new Mesh(new TorusGeometry(0.23, 0.02, 8, 20), glowLateriteMat);
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.scale.set(0.92, 2.15, 0.6);
  canopyRim.position.set(0, 0.18, -0.52);

  const deltaWings = new Mesh(buildDeltaWingGeo(), ivoryMat);
  deltaWings.position.set(0, 0.03, 0);
  airframe.add(canopy, canopyRim, deltaWings);

  const aileronGeo = new BoxGeometry(0.86, 0.04, 0.2);
  const leftAileron = new Mesh(aileronGeo, slateMat);
  leftAileron.position.set(-1.12, 0, 1.12);
  const rightAileron = new Mesh(aileronGeo, slateMat);
  rightAileron.position.set(1.12, 0, 1.12);

  const stabGeo = new BoxGeometry(0.56, 0.04, 0.32);
  const leftStab = new Mesh(stabGeo, slateMat);
  leftStab.position.set(-0.62, 0.04, 1.32);
  const rightStab = new Mesh(stabGeo, slateMat);
  rightStab.position.set(0.62, 0.04, 1.32);
  airframe.add(leftAileron, rightAileron, leftStab, rightStab);

  const tailFinGeo = buildTailFinGeo();
  const outerPlumes: Mesh[] = [];
  const innerPlumes: Mesh[] = [];
  const outerConeMat = new MeshBasicMaterial({
    color: new Color().copy(colors.lateriteGlow),
    transparent: true,
    opacity: 0.78,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const innerConeMat = new MeshBasicMaterial({
    color: new Color().copy(colors.ink),
    transparent: true,
    opacity: 0.92,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const intake = new Mesh(new BoxGeometry(0.24, 0.22, 0.86), slateMat);
    intake.position.set(side * 0.44, 0.02, -0.22);
    const intakeLip = new Mesh(new BoxGeometry(0.26, 0.24, 0.06), trimMat);
    intakeLip.position.set(side * 0.44, 0.02, -0.65);

    const navLight = new Mesh(new SphereGeometry(0.058, 8, 8), side < 0 ? glowLateriteMat : glowCreamMat);
    navLight.position.set(side * 1.96, 0.02, 0.84);

    const fin = new Mesh(tailFinGeo, ivoryMat);
    fin.position.set(side * 0.42, 0.14, 1.05);
    fin.rotation.z = -side * 0.36;
    const finTip = new Mesh(new BoxGeometry(0.05, 0.07, 0.36), trimMat);
    finTip.position.set(0, 0.69, 0.34);
    fin.add(finTip);

    const shroud = new Mesh(new CylinderGeometry(0.13, 0.16, 0.28, 12), slateMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(side * 0.23, 0.02, 1.5);

    const outerPlume = new Mesh(new ConeGeometry(0.12, 0.8, 10), outerConeMat);
    outerPlume.rotation.x = Math.PI / 2;
    outerPlume.position.set(side * 0.23, 0.02, 1.96);
    outerPlumes.push(outerPlume);

    const innerPlume = new Mesh(new ConeGeometry(0.07, 0.48, 8), innerConeMat);
    innerPlume.rotation.x = Math.PI / 2;
    innerPlume.position.set(side * 0.23, 0.02, 1.82);
    innerPlumes.push(innerPlume);

    airframe.add(intake, intakeLip, navLight, fin, shroud, outerPlume, innerPlume);
  }

  const trailRig = createAircraftTrail(colors, pixelRatio);

  return {
    root,
    trail: trailRig.points,
    sync(state: AircraftState, elapsed: number, dt: number, reducedMotion: boolean) {
      root.position.set(state.x, state.y, state.z);
      root.rotation.set(state.pitch, state.yaw, state.roll + state.barrelRoll, "YXZ");

      const bankNorm = state.roll / 1.15;
      leftAileron.rotation.x = bankNorm * 0.38 - state.pitch * 0.25;
      rightAileron.rotation.x = -bankNorm * 0.38 - state.pitch * 0.25;
      leftStab.rotation.x = -state.pitch * 0.35;
      rightStab.rotation.x = -state.pitch * 0.35;

      const targetBrake = state.airbraking ? -0.68 : 0;
      airbrakePivot.rotation.x += (targetBrake - airbrakePivot.rotation.x) * Math.min(1, dt * 12);

      const jitterAmp = reducedMotion ? 0 : state.isBoosting ? 0.022 : state.seaSkimming ? 0.014 : 0.004;
      airframe.rotation.z = Math.sin(elapsed * 28) * jitterAmp;
      airframe.position.y = Math.cos(elapsed * 19) * jitterAmp * 0.6;

      const thrustScale = state.isBoosting
        ? 1.55 + (reducedMotion ? 0 : Math.sin(elapsed * 42) * 0.22)
        : state.airbraking
          ? 0.35
          : 0.72 + (state.speed - 13) / 48;
      outerConeMat.opacity = state.isBoosting ? 0.92 : state.airbraking ? 0.28 : 0.66;
      innerConeMat.opacity = state.isBoosting ? 1.0 : state.airbraking ? 0.25 : 0.72;

      for (const cone of outerPlumes) {
        cone.scale.set(state.isBoosting ? 1.2 : 0.9, thrustScale, state.isBoosting ? 1.2 : 0.9);
        cone.position.z = 1.62 + 0.36 * thrustScale;
      }
      for (const cone of innerPlumes) {
        cone.scale.set(1, thrustScale * 0.92, 1);
        cone.position.z = 1.6 + 0.22 * thrustScale;
      }

      trailRig.update(root, state, dt, reducedMotion);
    },
  };
}
