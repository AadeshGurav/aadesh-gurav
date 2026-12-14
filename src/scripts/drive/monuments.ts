/**
 * Distinct 3D monuments, plateau capture pads, and vertical sky light-beams
 * for each of the 8 Konkan portfolio island stations.
 */

import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  RingGeometry,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import { TRACK_STATIONS, type TrackStation } from "./track.ts";

export interface StationVisual {
  station: TrackStation;
  group: Group;
  monument: Group;
  padRingMat: MeshBasicMaterial;
  haloRingMat: MeshBasicMaterial;
  beamMat: ShaderMaterial;
  labelAnchor: Vector3;
}

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const BEAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity, uTime;
  varying vec2 vUv;
  void main() {
    float verticalFade = pow(1.0 - vUv.y, 1.85) * smoothstep(0.0, 0.08, vUv.y);
    float shimmer = 0.88 + 0.12 * sin(uTime * 2.2 - vUv.y * 8.0);
    float alpha = verticalFade * uIntensity * shimmer;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(uColor, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function buildMonumentSculpture(
  station: TrackStation,
  accentMat: MeshStandardMaterial,
  inkMat: MeshStandardMaterial,
  darkMat: MeshStandardMaterial,
  glowMat: MeshBasicMaterial,
): Group {
  const g = new Group();
  const base = new Mesh(new CylinderGeometry(1.25, 1.45, 0.4, 12), darkMat);
  base.position.y = 0.2;
  g.add(base);

  switch (station.kind) {
    case "senderrr": {
      const mast = new Mesh(new CylinderGeometry(0.16, 0.28, 2.5, 8), inkMat);
      mast.position.y = 1.45;
      g.add(mast);
      for (const [r, y] of [[0.78, 1.55], [0.58, 2.08], [0.38, 2.6]]) {
        const ring = new Mesh(new TorusGeometry(r, 0.065, 8, 24), accentMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        g.add(ring);
      }
      break;
    }
    case "fastapi": {
      const core = new Mesh(new CylinderGeometry(0.4, 0.4, 2.1, 12), accentMat);
      core.position.y = 1.35;
      g.add(core);
      for (const [r, tilt] of [[0.9, 0.45], [1.1, -0.55]]) {
        const ring = new Mesh(new TorusGeometry(r, 0.07, 8, 28), inkMat);
        ring.position.y = 1.65;
        ring.rotation.x = tilt;
        g.add(ring);
      }
      break;
    }
    case "panchayat": {
      const slab = new Mesh(new BoxGeometry(1.4, 1.95, 0.28), inkMat);
      slab.position.y = 1.32;
      const badge = new Mesh(new BoxGeometry(0.78, 0.78, 0.34), accentMat);
      badge.position.y = 1.48;
      g.add(slab, badge);
      break;
    }
    case "alphaforge": {
      const gate = new Mesh(new TorusGeometry(0.95, 0.09, 6, 4), inkMat);
      gate.position.y = 1.6;
      const gem = new Mesh(new OctahedronGeometry(0.58, 0), accentMat);
      gem.position.y = 1.6;
      g.add(gate, gem);
      break;
    }
    case "polystore": {
      const row = new Mesh(new BoxGeometry(0.58, 0.58, 0.58), inkMat);
      row.position.set(-0.68, 1.22, 0);
      const doc = new Mesh(new CylinderGeometry(0.34, 0.34, 0.68, 10), accentMat);
      doc.position.set(0.68, 1.28, 0);
      const graph = new Mesh(new OctahedronGeometry(0.45, 0), glowMat);
      graph.position.set(0, 2.1, 0);
      g.add(row, doc, graph);
      break;
    }
    case "tiffin": {
      for (let i = 0; i < 3; i++) {
        const tier = new Mesh(
          new CylinderGeometry(0.54 - i * 0.05, 0.54 - i * 0.05, 0.44, 12),
          i === 1 ? accentMat : inkMat,
        );
        tier.position.y = 0.68 + i * 0.48;
        g.add(tier);
      }
      const handle = new Mesh(new TorusGeometry(0.46, 0.055, 6, 16, Math.PI), accentMat);
      handle.position.y = 1.92;
      g.add(handle);
      break;
    }
    case "nebuladb": {
      for (let i = 0; i < 4; i++) {
        const block = new Mesh(new CylinderGeometry(0.72, 0.72, 0.36, 6), i % 2 === 0 ? accentMat : darkMat);
        block.position.y = 0.62 + i * 0.42;
        block.rotation.y = i * 0.35;
        g.add(block);
      }
      break;
    }
    case "beacon": {
      const tower = new Mesh(new CylinderGeometry(0.34, 0.64, 2.4, 10), inkMat);
      tower.position.y = 1.48;
      const lantern = new Mesh(new CylinderGeometry(0.38, 0.38, 0.46, 10), glowMat);
      lantern.position.y = 2.82;
      const cap = new Mesh(new ConeGeometry(0.48, 0.5, 10), accentMat);
      cap.position.y = 3.28;
      g.add(tower, lantern, cap);
      break;
    }
  }

  g.scale.setScalar(1.55);
  return g;
}

export function buildStationVisuals(colors: ThreeDriveColors): {
  group: Group;
  stations: StationVisual[];
  update(activeId: string | null, visitedIds: readonly string[], elapsed: number, dt: number, reducedMotion: boolean): void;
} {
  const group = new Group();
  const accentMat = new MeshStandardMaterial({
    color: colors.accent,
    emissive: colors.accent,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.28,
  });
  const inkMat = new MeshStandardMaterial({ color: colors.ink, roughness: 0.4, metalness: 0.2 });
  const darkMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.6, metalness: 0.25 });
  const glowMat = new MeshBasicMaterial({ color: colors.lateriteGlow });

  const beamGeo = new CylinderGeometry(0.85, 2.2, 76, 16, 1, true);
  beamGeo.translate(0, 38, 0);

  const stations: StationVisual[] = [];

  for (const station of TRACK_STATIONS) {
    const plateauY = Math.max(5, station.y - 6);
    const stationGroup = new Group();
    stationGroup.position.set(station.x, plateauY, station.z);

    const padRadius = Math.min(station.padRadius * 0.52, station.islandRadius * 0.47);
    const padRingMat = new MeshBasicMaterial({
      color: colors.lateriteGlow,
      transparent: true,
      opacity: 0.56,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const padRing = new Mesh(new RingGeometry(padRadius - 0.34, padRadius, 40), padRingMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.08;
    stationGroup.add(padRing);

    const haloRingMat = new MeshBasicMaterial({
      color: colors.ink,
      transparent: true,
      opacity: 0.44,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const haloRing = new Mesh(new TorusGeometry(station.beaconRadius * 0.72, 0.14, 8, 40), haloRingMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = station.y - plateauY;
    stationGroup.add(haloRing);

    const beamMat = new ShaderMaterial({
      uniforms: {
        uColor: { value: new Color().copy(colors.lateriteGlow) },
        uIntensity: { value: 0.38 },
        uTime: { value: 0 },
      },
      vertexShader: BEAM_VERT,
      fragmentShader: BEAM_FRAG,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    });
    const beam = new Mesh(beamGeo, beamMat);
    stationGroup.add(beam);

    const monument = buildMonumentSculpture(station, accentMat, inkMat, darkMat, glowMat);
    stationGroup.add(monument);
    group.add(stationGroup);

    stations.push({
      station,
      group: stationGroup,
      monument,
      padRingMat,
      haloRingMat,
      beamMat,
      labelAnchor: new Vector3(station.x, plateauY + 7.6, station.z),
    });
  }

  return {
    group,
    stations,
    update(activeId, visitedIds, elapsed, dt, reducedMotion) {
      for (const s of stations) {
        const isCurrent = activeId === s.station.id;
        const isVisited = visitedIds.includes(s.station.id);

        if (!reducedMotion) {
          s.monument.rotation.y += dt * (isCurrent ? 1.2 : 0.36);
          s.beamMat.uniforms.uTime.value = elapsed;
        }

        const pulse = reducedMotion ? 0 : Math.sin(elapsed * 2.5) * 0.08;
        s.padRingMat.opacity = isCurrent ? 0.94 : 0.5 + pulse;
        s.haloRingMat.opacity = isCurrent ? 0.85 : isVisited ? 0.32 : 0.48 + pulse;
        s.beamMat.uniforms.uIntensity.value = isCurrent ? 0.64 : isVisited ? 0.24 : 0.42;
        (s.beamMat.uniforms.uColor.value as Color).copy(
          isCurrent ? colors.ink : isVisited ? colors.muted : colors.lateriteGlow,
        );
      }
    },
  };
}
