/**
 * Rotating glowing Sky Rings telemetry gates and speed-reactive wind streaks.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import { SKY_RINGS } from "./track.ts";
import type { AircraftState, SkyRingState } from "./types.ts";

interface RingVisual {
  id: string;
  outerMat: MeshBasicMaterial;
  innerMesh: Mesh;
  innerMat: MeshBasicMaterial;
  pulseMesh: Mesh;
  pulseMat: MeshBasicMaterial;
  burst: number;
  wasCleared: boolean;
}

export interface SkyRingsRig {
  group: Group;
  update(rings: readonly SkyRingState[], aircraft: AircraftState, dt: number, reducedMotion: boolean): void;
}

function seeded(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function buildSkyRingsAndStreaks(colors: ThreeDriveColors): SkyRingsRig {
  const group = new Group();
  const ringMap = new Map<string, RingVisual>();

  for (const seed of SKY_RINGS) {
    const holder = new Group();
    holder.position.set(seed.x, seed.y, seed.z);
    holder.rotation.y = seed.yaw;

    const outerMat = new MeshBasicMaterial({
      color: colors.lateriteGlow,
      transparent: true,
      opacity: 0.9,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    holder.add(new Mesh(new TorusGeometry(seed.radius, 0.24, 10, 36), outerMat));

    const innerMat = new MeshBasicMaterial({
      color: colors.ink,
      transparent: true,
      opacity: 0.72,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const innerMesh = new Mesh(new TorusGeometry(seed.radius * 0.84, 0.085, 8, 30), innerMat);
    holder.add(innerMesh);

    const pulseMat = new MeshBasicMaterial({
      color: colors.ink,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const pulseMesh = new Mesh(new TorusGeometry(seed.radius * 1.02, 0.14, 8, 32), pulseMat);
    holder.add(pulseMesh);

    group.add(holder);
    ringMap.set(seed.id, {
      id: seed.id,
      outerMat,
      innerMesh,
      innerMat,
      pulseMesh,
      pulseMat,
      burst: 0,
      wasCleared: false,
    });
  }

  // Speed-reactive wind streaks wrapped in a box centered on the aircraft
  const streakCount = 64;
  const streakPositions = new Float32Array(streakCount * 6);
  const streakOffsets: Vector3[] = [];
  for (let i = 0; i < streakCount; i++) {
    streakOffsets.push(
      new Vector3(
        (seeded(i * 7 + 1) - 0.5) * 34,
        (seeded(i * 7 + 2) - 0.5) * 18,
        (seeded(i * 7 + 3) - 0.5) * 44,
      ),
    );
  }
  const streakGeo = new BufferGeometry();
  const streakAttr = new BufferAttribute(streakPositions, 3);
  streakGeo.setAttribute("position", streakAttr);

  const windMat = new LineBasicMaterial({
    color: colors.creamLine,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const streaks = new LineSegments(streakGeo, windMat);
  streaks.frustumCulled = false;
  group.add(streaks);

  return {
    group,
    update(rings: readonly SkyRingState[], a: AircraftState, dt: number, reducedMotion: boolean) {
      for (const ringState of rings) {
        const vis = ringMap.get(ringState.id);
        if (!vis) continue;
        if (ringState.cleared && !vis.wasCleared) vis.burst = 1;
        vis.wasCleared = ringState.cleared;

        if (!reducedMotion) {
          vis.innerMesh.rotation.z += dt * (ringState.cleared ? 0.4 : 1.4);
        }
        vis.outerMat.opacity = ringState.cleared ? 0.24 : 0.88;
        vis.innerMat.opacity = ringState.cleared ? 0.16 : 0.72;

        if (vis.burst > 0) {
          vis.burst = Math.max(0, vis.burst - dt * 1.9);
          vis.pulseMesh.scale.setScalar(1 + (1 - vis.burst) * 0.55);
          vis.pulseMat.opacity = vis.burst * 0.9;
        } else {
          vis.pulseMat.opacity = 0;
        }
      }

      const speedNorm = Math.max(0, (a.speed - 24) / 34);
      if (reducedMotion || speedNorm <= 0.02) {
        streaks.visible = false;
        return;
      }
      streaks.visible = true;
      windMat.opacity = Math.min(0.62, speedNorm * 0.65);

      const invSpeed = 1 / Math.max(a.speed, 1);
      const dx = a.vx * invSpeed;
      const dy = a.vy * invSpeed;
      const dz = a.vz * invSpeed;
      const streakLen = 1.6 + speedNorm * 4.4;

      for (let i = 0; i < streakCount; i++) {
        const o = streakOffsets[i];
        o.x -= a.vx * dt * 1.35;
        o.y -= a.vy * dt * 1.35;
        o.z -= a.vz * dt * 1.35;
        if (o.x > 17) o.x -= 34; else if (o.x < -17) o.x += 34;
        if (o.y > 9) o.y -= 18; else if (o.y < -9) o.y += 18;
        if (o.z > 22) o.z -= 44; else if (o.z < -22) o.z += 44;

        const px = a.x + o.x;
        const py = a.y + o.y;
        const pz = a.z + o.z;
        const base = i * 6;
        streakPositions[base] = px;
        streakPositions[base + 1] = py;
        streakPositions[base + 2] = pz;
        streakPositions[base + 3] = px - dx * streakLen;
        streakPositions[base + 4] = py - dy * streakLen;
        streakPositions[base + 5] = pz - dz * streakLen;
      }
      streakAttr.needsUpdate = true;
    },
  };
}
