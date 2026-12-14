/**
 * Articulated Konkan Twin-Tail Interceptor mesh with brushed-titanium &
 * carbon-composite PBR materials, Three.js AnimationMixer (turbine compressors
 * + gear/flaps), flight control surfaces, and Effekseer-style GLSL VFX.
 */

import {
  AnimationClip,
  AnimationMixer,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LoopRepeat,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NumberKeyframeTrack,
  Shape,
  SphereGeometry,
  Texture,
  TorusGeometry,
  Vector2,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import type { AircraftState, FlightStepEvents } from "./types.ts";
import { createVolumetricVfx, type VolumetricVfxRig } from "./vfx.ts";

export interface AircraftPbrMaps {
  map?: Texture;
  normalMap?: Texture;
  roughnessMap?: Texture;
  metalnessMap?: Texture;
  aoMap?: Texture;
}

export interface AircraftRig {
  root: Group;
  vfxGroup: Group;
  trail: Group;
  vfx: VolumetricVfxRig;
  mixer: AnimationMixer;
  sync(state: AircraftState, elapsed: number, dt: number, reducedMotion: boolean, events?: Partial<FlightStepEvents>): void;
  dispose(): void;
}

function buildExtrudedWing(pts: readonly [number, number][], depth: number, bevel: number): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
}

function buildTurbineRotor(name: string, bladeMat: MeshStandardMaterial): Group {
  const hub = new Group();
  hub.name = name;
  const spinner = new Mesh(new ConeGeometry(0.035, 0.08, 8), bladeMat);
  spinner.rotation.x = -Math.PI / 2;
  hub.add(spinner);
  const bladeGeo = new BoxGeometry(0.022, 0.09, 0.008);
  for (let i = 0; i < 6; i++) {
    const blade = new Mesh(bladeGeo, bladeMat);
    const angle = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.055, Math.sin(angle) * 0.055, 0);
    blade.rotation.set(0.35, 0, angle);
    hub.add(blade);
  }
  return hub;
}

function buildGearStrut(name: string, x: number, z: number, wheelR: number, strutMat: MeshStandardMaterial, tireMat: MeshPhysicalMaterial): Group {
  const g = new Group();
  g.name = name;
  g.position.set(x, -0.13, z);
  const strut = new Mesh(new CylinderGeometry(0.026, 0.026, 0.32, 8), strutMat);
  strut.position.y = -0.15;
  const wheel = new Mesh(new CylinderGeometry(wheelR, wheelR, 0.055, 10), tireMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.y = -0.31;
  g.add(strut, wheel);
  return g;
}

export function createAircraftRig(colors: ThreeDriveColors, pixelRatio = 1, pbrMaps?: AircraftPbrMaps): AircraftRig {
  const root = new Group();
  root.rotation.order = "YXZ";
  const airframe = new Group();
  root.add(airframe);

  const titaniumMat = new MeshStandardMaterial({
    color: colors.ink.clone().lerp(colors.muted, 0.22),
    map: pbrMaps?.map ?? null,
    normalMap: pbrMaps?.normalMap ?? null,
    normalScale: new Vector2(0.75, 0.75),
    roughnessMap: pbrMaps?.roughnessMap ?? null,
    metalnessMap: pbrMaps?.metalnessMap ?? null,
    aoMap: pbrMaps?.aoMap ?? null,
    roughness: pbrMaps?.roughnessMap ? 0.85 : 0.28,
    metalness: pbrMaps?.metalnessMap ? 0.92 : 0.84,
  });
  const carbonMat = new MeshPhysicalMaterial({
    color: colors.paper2,
    normalMap: pbrMaps?.normalMap ?? null,
    normalScale: new Vector2(0.55, 0.55),
    roughnessMap: pbrMaps?.roughnessMap ?? null,
    roughness: pbrMaps?.roughnessMap ? 0.75 : 0.34,
    metalness: 0.42,
    clearcoat: 0.38,
    clearcoatRoughness: 0.22,
  });
  const trimMat = new MeshStandardMaterial({ color: colors.accent, emissive: colors.accent, emissiveIntensity: 0.48, roughness: 0.28, metalness: 0.55 });
  const canopyMat = new MeshPhysicalMaterial({ color: colors.paper3, emissive: colors.paper2, emissiveIntensity: 0.3, roughness: 0.06, metalness: 0.28, clearcoat: 1.0, clearcoatRoughness: 0.04, iridescence: 0.65, iridescenceIOR: 1.35 });
  const glowLateriteMat = new MeshBasicMaterial({ color: colors.lateriteGlow });
  const glowCreamMat = new MeshBasicMaterial({ color: colors.ink });

  const forwardBody = new Mesh(new CylinderGeometry(0.18, 0.34, 1.82, 8), titaniumMat);
  forwardBody.rotation.x = Math.PI / 2;
  forwardBody.scale.set(1.24, 1, 0.72);
  forwardBody.position.set(0, 0.02, -0.34);

  const noseCone = new Mesh(new ConeGeometry(0.18, 0.88, 8), carbonMat);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.scale.set(1.2, 1, 0.72);
  noseCone.position.set(0, 0.02, -1.68);

  const noseTrim = new Mesh(new TorusGeometry(0.185, 0.022, 6, 14), glowLateriteMat);
  noseTrim.scale.set(1.18, 0.72, 1);
  noseTrim.position.set(0, 0.02, -1.24);

  const aftHull = new Mesh(new BoxGeometry(0.76, 0.32, 1.36), carbonMat);
  aftHull.position.set(0, 0.02, 0.76);
  const spine = new Mesh(new BoxGeometry(0.24, 0.14, 1.48), titaniumMat);
  spine.position.set(0, 0.2, 0.44);

  const airbrakePivot = new Group();
  airbrakePivot.position.set(0, 0.26, 0.36);
  const airbrakePanel = new Mesh(new BoxGeometry(0.32, 0.05, 0.52), trimMat);
  airbrakePanel.position.set(0, 0, 0.26);
  airbrakePivot.add(airbrakePanel);

  const canopy = new Mesh(new SphereGeometry(0.24, 16, 12), canopyMat);
  canopy.scale.set(0.86, 0.62, 2.25);
  canopy.position.set(0, 0.22, -0.52);
  const canopyRim = new Mesh(new TorusGeometry(0.23, 0.02, 8, 22), glowLateriteMat);
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.scale.set(0.92, 2.15, 0.6);
  canopyRim.position.set(0, 0.18, -0.52);

  const wingGeo = buildExtrudedWing([[-0.34, -0.58], [-1.96, 0.64], [-1.96, 1.02], [-0.42, 1.12], [0.42, 1.12], [1.96, 1.02], [1.96, 0.64], [0.34, -0.58]], 0.055, 0.016);
  wingGeo.rotateX(Math.PI / 2);
  const deltaWings = new Mesh(wingGeo, titaniumMat);
  deltaWings.position.set(0, 0.03, 0);

  const aileronGeo = new BoxGeometry(0.86, 0.04, 0.2);
  const leftAileron = new Mesh(aileronGeo, carbonMat);
  leftAileron.position.set(-1.12, 0, 1.12);
  const rightAileron = new Mesh(aileronGeo, carbonMat);
  rightAileron.position.set(1.12, 0, 1.12);

  const flapGeo = new BoxGeometry(0.46, 0.035, 0.22);
  const leftFlap = new Mesh(flapGeo, trimMat);
  leftFlap.name = "leftFlap";
  leftFlap.position.set(-0.56, -0.01, 1.14);
  const rightFlap = new Mesh(flapGeo, trimMat);
  rightFlap.name = "rightFlap";
  rightFlap.position.set(0.56, -0.01, 1.14);

  const stabGeo = new BoxGeometry(0.56, 0.04, 0.32);
  const leftStab = new Mesh(stabGeo, carbonMat);
  leftStab.position.set(-0.62, 0.04, 1.32);
  const rightStab = new Mesh(stabGeo, carbonMat);
  rightStab.position.set(0.62, 0.04, 1.32);

  const noseGear = buildGearStrut("noseGear", 0, -1.02, 0.08, titaniumMat, carbonMat);
  const leftGear = buildGearStrut("leftGear", -0.58, 0.38, 0.095, titaniumMat, carbonMat);
  const rightGear = buildGearStrut("rightGear", 0.58, 0.38, 0.095, titaniumMat, carbonMat);

  airframe.add(
    forwardBody, noseCone, noseTrim, aftHull, spine, airbrakePivot, canopy, canopyRim,
    deltaWings, leftAileron, rightAileron, leftFlap, rightFlap, leftStab, rightStab,
    noseGear, leftGear, rightGear,
  );

  const tailFinGeo = buildExtrudedWing([[0, 0], [0.68, 0], [0.84, 0.68], [0.46, 0.68]], 0.036, 0.01);
  tailFinGeo.rotateY(Math.PI / 2);
  tailFinGeo.translate(-0.018, 0, -0.32);
  const rudderGeo = new BoxGeometry(0.028, 0.44, 0.16);
  const rudders: Mesh[] = [];

  for (const side of [-1, 1]) {
    const intake = new Mesh(new BoxGeometry(0.24, 0.22, 0.86), carbonMat);
    intake.position.set(side * 0.44, 0.02, -0.22);
    const intakeLip = new Mesh(new BoxGeometry(0.26, 0.24, 0.06), trimMat);
    intakeLip.position.set(side * 0.44, 0.02, -0.65);
    const rotor = buildTurbineRotor(side < 0 ? "intakeRotorLeft" : "intakeRotorRight", titaniumMat);
    rotor.position.set(side * 0.44, 0.02, -0.56);
    const navLight = new Mesh(new SphereGeometry(0.058, 8, 8), side < 0 ? glowLateriteMat : glowCreamMat);
    navLight.position.set(side * 1.96, 0.02, 0.84);
    const fin = new Mesh(tailFinGeo, titaniumMat);
    fin.position.set(side * 0.42, 0.14, 1.05);
    fin.rotation.z = -side * 0.36;
    const finTip = new Mesh(new BoxGeometry(0.05, 0.07, 0.36), trimMat);
    finTip.position.set(0, 0.69, 0.34);
    const rudder = new Mesh(rudderGeo, carbonMat);
    rudder.position.set(0, 0.36, 0.46);
    rudders.push(rudder);
    fin.add(finTip, rudder);
    const shroud = new Mesh(new CylinderGeometry(0.13, 0.16, 0.28, 12), carbonMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(side * 0.23, 0.02, 1.5);
    airframe.add(intake, intakeLip, rotor, navLight, fin, shroud);
  }

  const mixer = new AnimationMixer(airframe);
  const turbineAction = mixer.clipAction(new AnimationClip("turbineSpin", 1, [
    new NumberKeyframeTrack("intakeRotorLeft.rotation[z]", [0, 1], [0, Math.PI * 2]),
    new NumberKeyframeTrack("intakeRotorRight.rotation[z]", [0, 1], [0, -Math.PI * 2]),
  ]));
  turbineAction.setLoop(LoopRepeat, Infinity).play();

  const gearAction = mixer.clipAction(new AnimationClip("gearFlaps", 1, [
    new NumberKeyframeTrack("noseGear.rotation[x]", [0, 1], [0, 1.48]),
    new NumberKeyframeTrack("leftGear.rotation[z]", [0, 1], [0, -1.45]),
    new NumberKeyframeTrack("rightGear.rotation[z]", [0, 1], [0, 1.45]),
    new NumberKeyframeTrack("leftFlap.rotation[x]", [0, 1], [-0.36, 0]),
    new NumberKeyframeTrack("rightFlap.rotation[x]", [0, 1], [-0.36, 0]),
  ]));
  gearAction.play();
  gearAction.paused = true;
  gearAction.time = 1;

  const vfx = createVolumetricVfx(colors, pixelRatio);
  airframe.add(vfx.afterburnerGroup);
  let gearRetract = 1;

  return {
    root,
    vfxGroup: vfx.worldGroup,
    trail: vfx.worldGroup,
    vfx,
    mixer,
    sync(state, elapsed, dt, reducedMotion, events) {
      root.position.set(state.x, state.y, state.z);
      root.rotation.set(state.pitch, state.yaw, state.roll + state.barrelRoll, "YXZ");

      const bankNorm = state.roll / 1.18;
      leftAileron.rotation.x = bankNorm * 0.42 - state.pitch * 0.25;
      rightAileron.rotation.x = -bankNorm * 0.42 - state.pitch * 0.25;
      leftStab.rotation.x = -state.pitch * 0.38;
      rightStab.rotation.x = -state.pitch * 0.38;
      for (const r of rudders) r.rotation.y = bankNorm * 0.32;

      const targetBrake = state.airbraking ? -0.72 : 0;
      airbrakePivot.rotation.x += (targetBrake - airbrakePivot.rotation.x) * Math.min(1, dt * 12);

      const targetGear = state.speed > 23 ? 1 : 0;
      gearRetract += (targetGear - gearRetract) * Math.min(1, dt * 3.5);
      gearAction.time = gearRetract;
      turbineAction.setEffectiveTimeScale(reducedMotion ? 0 : 1.4 + state.speed / 12);
      mixer.update(dt);

      const jitterAmp = reducedMotion ? 0 : state.isBoosting ? 0.022 : state.seaSkimming ? 0.014 : 0.004;
      airframe.rotation.z = Math.sin(elapsed * 28) * jitterAmp;
      airframe.position.y = Math.cos(elapsed * 19) * jitterAmp * 0.6;

      vfx.update(root, state, elapsed, dt, reducedMotion, events);
    },
    dispose() {
      mixer.stopAllAction();
      vfx.dispose();
    },
  };
}
