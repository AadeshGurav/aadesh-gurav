/**
 * Procedural PMREM twilight IBL environment, Konkan coastal landmarks (lighthouses
 * & laterite cairns), 18 buoyant sky-targets, 4 patrol vessels, and cleanup helpers.
 */

import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import { SKY_FRAG, SKY_VERT } from "./scenery-shaders.ts";
import { LANDMARKS } from "./track.ts";
import type { BuoyState, PatrolBoatState, TerrainSampler } from "./types.ts";

export interface TwilightEnvBundle {
  texture: Texture;
  dispose(): void;
}

export interface CoastalPropsRig {
  group: Group;
  sync(
    buoys: readonly BuoyState[],
    boats: readonly PatrolBoatState[],
    elapsed: number,
    dt: number,
    reducedMotion: boolean,
  ): void;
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

/** Synthesizes a PMREM twilight Arabian Sea + warm Ratnagiri laterite IBL environment map. */
export function createTwilightEnvironment(
  renderer: WebGLRenderer,
  colors: ThreeDriveColors,
): TwilightEnvBundle {
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new Scene();

  const domeMat = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepSea: { value: colors.deepSea },
      uPaper: { value: colors.paper },
      uPaper2: { value: colors.paper2 },
      uHorizonGlow: { value: colors.horizonGlow },
      uAccent: { value: colors.lateriteGlow },
      uInk: { value: colors.ink },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: BackSide,
  });
  const sunMesh = new Mesh(
    new SphereGeometry(2.4, 12, 12),
    new MeshBasicMaterial({ color: colors.lateriteGlow.clone().multiplyScalar(2.6) }),
  );
  sunMesh.position.set(-18, 3.2, -19);

  const moonMesh = new Mesh(
    new SphereGeometry(1.8, 12, 12),
    new MeshBasicMaterial({ color: colors.ink.clone().multiplyScalar(1.9) }),
  );
  moonMesh.position.set(11, 16, 18);

  const seaBounce = new Mesh(
    new SphereGeometry(16, 16, 8),
    new MeshBasicMaterial({ color: colors.deepSea.clone().multiplyScalar(1.3), side: BackSide }),
  );
  seaBounce.position.set(0, -14, 0);

  envScene.add(new Mesh(new SphereGeometry(30, 24, 16), domeMat), sunMesh, moonMesh, seaBounce);
  const rt = pmrem.fromScene(envScene, 0.04);

  disposeSubtree(envScene);
  pmrem.dispose();

  return {
    texture: rt.texture,
    dispose() {
      rt.dispose();
    },
  };
}

export function buildCoastalProps(
  colors: ThreeDriveColors,
  sampleTerrainHeight: TerrainSampler,
  initialBuoys: readonly BuoyState[],
  initialBoats: readonly PatrolBoatState[],
): CoastalPropsRig {
  const group = new Group();

  // Scenic coastal lighthouses & stone cairns on LANDMARKS (no project labels)
  const stoneMat = new MeshStandardMaterial({ color: colors.paper3, roughness: 0.88, metalness: 0.08 });
  const towerMat = new MeshStandardMaterial({ color: colors.ink.clone().lerp(colors.muted, 0.25), roughness: 0.55, metalness: 0.15 });
  const accentMat = new MeshStandardMaterial({ color: colors.accent, roughness: 0.38, metalness: 0.35 });
  const beaconMat = new MeshBasicMaterial({ color: colors.lateriteGlow });
  const beamMat = new MeshBasicMaterial({ color: colors.lateriteGlow, transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });

  const lighthouseBeams: Group[] = [];
  const towerGeo = new CylinderGeometry(0.62, 1.15, 6.2, 10);
  const lanternGeo = new CylinderGeometry(0.68, 0.68, 0.9, 10);
  const capGeo = new ConeGeometry(0.86, 0.9, 10);
  const beamGeo = new ConeGeometry(2.6, 26, 12, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 13);
  const cairnGeo = new DodecahedronGeometry(1.1, 0);

  LANDMARKS.forEach((lm, idx) => {
    const baseY = sampleTerrainHeight(lm.x, lm.z) - 0.35;
    const holder = new Group();
    holder.position.set(lm.x, baseY, lm.z);

    if (lm.kind === "seastack" || lm.kind === "headland") {
      const plinth = new Mesh(new CylinderGeometry(1.5, 1.9, 1.1, 10), stoneMat);
      plinth.position.y = 0.55;
      const tower = new Mesh(towerGeo, towerMat);
      tower.position.y = 4.1;
      const lantern = new Mesh(lanternGeo, beaconMat);
      lantern.position.y = 7.6;
      const cap = new Mesh(capGeo, accentMat);
      cap.position.y = 8.5;

      const beamPivot = new Group();
      beamPivot.position.y = 7.6;
      beamPivot.rotation.y = idx * 1.1;
      const beamA = new Mesh(beamGeo, beamMat);
      const beamB = new Mesh(beamGeo, beamMat);
      beamB.rotation.y = Math.PI;
      beamPivot.add(beamA, beamB);
      lighthouseBeams.push(beamPivot);
      holder.add(plinth, tower, lantern, cap, beamPivot);
    } else {
      for (let tier = 0; tier < 3; tier++) {
        const rock = new Mesh(cairnGeo, stoneMat);
        const s = 1.4 - tier * 0.32;
        rock.scale.set(s * 1.2, s * 0.65, s);
        rock.position.y = 0.6 + tier * 1.05;
        rock.rotation.y = idx * 0.7 + tier * 0.9;
        holder.add(rock);
      }
      const crystal = new Mesh(new ConeGeometry(0.45, 1.2, 6), accentMat);
      crystal.position.y = 3.5;
      holder.add(crystal);
    }
    group.add(holder);
  });

  // 18 buoyant sky-targets (bounce under Jolt physics when clipped)
  const buoyGeo = new SphereGeometry(1, 18, 14);
  const buoyBandGeo = new TorusGeometry(1.18, 0.085, 8, 24);
  const buoyMaterials = [
    new MeshPhysicalMaterial({ color: colors.lateriteGlow, roughness: 0.22, metalness: 0.45, clearcoat: 0.85, emissive: colors.accent, emissiveIntensity: 0.25 }),
    new MeshPhysicalMaterial({ color: colors.ink, roughness: 0.2, metalness: 0.5, clearcoat: 0.9, emissive: colors.ink, emissiveIntensity: 0.16 }),
    new MeshPhysicalMaterial({ color: colors.muted, roughness: 0.25, metalness: 0.55, clearcoat: 0.8, emissive: colors.horizonGlow, emissiveIntensity: 0.22 }),
  ];
  const buoyMeshes = initialBuoys.map((b) => {
    const g = new Group();
    g.position.set(b.x, b.y, b.z);
    const matIdx = Math.min(2, Math.round(b.tone * 2));
    const sphere = new Mesh(buoyGeo, buoyMaterials[matIdx]);
    sphere.scale.setScalar(b.radius * 0.72);
    const band = new Mesh(buoyBandGeo, beaconMat);
    band.scale.setScalar(b.radius * 0.72);
    band.rotation.x = Math.PI / 2;
    g.add(sphere, band);
    group.add(g);
    return g;
  });

  // 4 autonomous Konkan coastal patrol vessels piloted by Recast NavMesh
  const hullMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.38, metalness: 0.62 });
  const deckMat = new MeshStandardMaterial({ color: colors.ink, roughness: 0.3, metalness: 0.75 });
  const wakeMat = new MeshBasicMaterial({ color: colors.creamLine, transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const hullGeo = new BoxGeometry(1.7, 0.72, 6.2);
  const bowGeo = new ConeGeometry(0.95, 2.2, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateX(-Math.PI / 2);
  const bridgeGeo = new BoxGeometry(1.15, 0.78, 2.1);
  const wakeGeo = new ConeGeometry(1.5, 9.5, 4, 1, true);
  wakeGeo.rotateX(Math.PI / 2);
  wakeGeo.scale(1, 0.05, 1);

  const boatMeshes = initialBoats.map((boat) => {
    const g = new Group();
    g.position.set(boat.x, boat.y, boat.z);
    g.rotation.y = boat.yaw;
    const hull = new Mesh(hullGeo, hullMat);
    hull.position.y = 0.28;
    const bow = new Mesh(bowGeo, hullMat);
    bow.position.set(0, 0.34, -4.1);
    const bridge = new Mesh(bridgeGeo, deckMat);
    bridge.position.set(0, 0.92, -0.3);
    const mastBeacon = new Mesh(new SphereGeometry(0.24, 8, 8), beaconMat);
    mastBeacon.position.set(0, 1.55, 0.1);
    const wake = new Mesh(wakeGeo, wakeMat);
    wake.position.set(0, 0.1, 7.2);
    g.add(hull, bow, bridge, mastBeacon, wake);
    group.add(g);
    return g;
  });

  return {
    group,
    sync(buoys, boats, elapsed, dt, reducedMotion) {
      if (!reducedMotion) {
        for (const beam of lighthouseBeams) beam.rotation.y += dt * 0.65;
      }
      for (let i = 0; i < buoys.length && i < buoyMeshes.length; i++) {
        const b = buoys[i];
        const m = buoyMeshes[i];
        m.position.set(b.x, b.y, b.z);
        if (b.popped) {
          m.rotation.x += dt * 7.5;
          m.rotation.z += dt * 5.2;
          const fade = Math.min(1, b.respawnTimer / 2.2);
          m.scale.setScalar(Math.max(0.18, fade * 0.9));
        } else {
          m.scale.setScalar(1);
          m.rotation.set(0, elapsed * 0.8 + i, Math.sin(elapsed * 1.3 + i) * 0.14);
        }
      }
      for (let i = 0; i < boats.length && i < boatMeshes.length; i++) {
        const boat = boats[i];
        const m = boatMeshes[i];
        m.position.set(boat.x, boat.y + (reducedMotion ? 0 : Math.sin(elapsed * 2.1 + i) * 0.12), boat.z);
        m.rotation.set(
          reducedMotion ? 0 : Math.sin(elapsed * 1.8 + i * 1.4) * 0.035,
          boat.yaw,
          reducedMotion ? 0 : Math.cos(elapsed * 2.3 + i) * 0.045,
          "YXZ",
        );
      }
    },
  };
}
