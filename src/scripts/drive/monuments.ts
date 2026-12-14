/**
 * Distinct low-poly 3D monuments and glowing ground pads for each portfolio station.
 */

import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  RingGeometry,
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
  labelAnchor: Vector3;
}

function buildMonumentSculpture(
  station: TrackStation,
  accentMat: MeshStandardMaterial,
  inkMat: MeshStandardMaterial,
  darkMat: MeshStandardMaterial,
  glowMat: MeshBasicMaterial,
): Group {
  const g = new Group();
  const base = new Mesh(new CylinderGeometry(1.15, 1.3, 0.35, 12), darkMat);
  base.position.y = 0.175;
  g.add(base);

  switch (station.kind) {
    case "senderrr": {
      const mast = new Mesh(new CylinderGeometry(0.16, 0.28, 2.5, 8), inkMat);
      mast.position.y = 1.45;
      g.add(mast);
      for (const [r, y] of [[0.72, 1.55], [0.54, 2.05], [0.36, 2.55]]) {
        const ring = new Mesh(new TorusGeometry(r, 0.06, 8, 24), accentMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        g.add(ring);
      }
      break;
    }
    case "fastapi": {
      const core = new Mesh(new CylinderGeometry(0.38, 0.38, 2.0, 12), accentMat);
      core.position.y = 1.3;
      g.add(core);
      for (const [r, tilt] of [[0.85, 0.45], [1.05, -0.55]]) {
        const ring = new Mesh(new TorusGeometry(r, 0.07, 8, 28), inkMat);
        ring.position.y = 1.6;
        ring.rotation.x = tilt;
        g.add(ring);
      }
      break;
    }
    case "panchayat": {
      const slab = new Mesh(new BoxGeometry(1.35, 1.9, 0.26), inkMat);
      slab.position.y = 1.3;
      g.add(slab);
      const badge = new Mesh(new BoxGeometry(0.75, 0.75, 0.32), accentMat);
      badge.position.y = 1.45;
      g.add(badge);
      break;
    }
    case "alphaforge": {
      const gate = new Mesh(new TorusGeometry(0.9, 0.08, 6, 4), inkMat);
      gate.position.y = 1.55;
      g.add(gate);
      const gem = new Mesh(new OctahedronGeometry(0.55, 0), accentMat);
      gem.position.y = 1.55;
      g.add(gem);
      break;
    }
    case "polystore": {
      const row = new Mesh(new BoxGeometry(0.55, 0.55, 0.55), inkMat);
      row.position.set(-0.65, 1.2, 0);
      const doc = new Mesh(new CylinderGeometry(0.32, 0.32, 0.65, 10), accentMat);
      doc.position.set(0.65, 1.25, 0);
      const graph = new Mesh(new OctahedronGeometry(0.42, 0), glowMat);
      graph.position.set(0, 2.05, 0);
      g.add(row, doc, graph);
      break;
    }
    case "tiffin": {
      for (let i = 0; i < 3; i++) {
        const tier = new Mesh(
          new CylinderGeometry(0.52 - i * 0.05, 0.52 - i * 0.05, 0.42, 12),
          i === 1 ? accentMat : inkMat,
        );
        tier.position.y = 0.65 + i * 0.48;
        g.add(tier);
      }
      const handle = new Mesh(new TorusGeometry(0.44, 0.05, 6, 16, Math.PI), accentMat);
      handle.position.y = 1.88;
      g.add(handle);
      break;
    }
    case "nebuladb": {
      for (let i = 0; i < 4; i++) {
        const block = new Mesh(new CylinderGeometry(0.68, 0.68, 0.34, 6), i % 2 === 0 ? accentMat : darkMat);
        block.position.y = 0.6 + i * 0.4;
        block.rotation.y = i * 0.35;
        g.add(block);
      }
      break;
    }
    case "beacon": {
      const tower = new Mesh(new CylinderGeometry(0.32, 0.62, 2.3, 10), inkMat);
      tower.position.y = 1.45;
      const lantern = new Mesh(new CylinderGeometry(0.36, 0.36, 0.42, 10), glowMat);
      lantern.position.y = 2.75;
      const cap = new Mesh(new ConeGeometry(0.46, 0.48, 10), accentMat);
      cap.position.y = 3.2;
      g.add(tower, lantern, cap);
      break;
    }
  }

  return g;
}

export function buildStationVisuals(colors: ThreeDriveColors): {
  group: Group;
  stations: StationVisual[];
} {
  const group = new Group();
  const accentMat = new MeshStandardMaterial({ color: colors.accent, roughness: 0.4, metalness: 0.22 });
  const inkMat = new MeshStandardMaterial({ color: colors.ink, roughness: 0.45, metalness: 0.15 });
  const darkMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.65, metalness: 0.2 });
  const glowMat = new MeshBasicMaterial({ color: colors.accent });

  const stations: StationVisual[] = [];

  for (const station of TRACK_STATIONS) {
    const stationGroup = new Group();
    stationGroup.position.set(station.x, 0, station.z);

    const padRingMat = new MeshBasicMaterial({
      color: colors.accent,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const outerRing = new Mesh(new RingGeometry(station.padRadius - 0.24, station.padRadius, 40), padRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    stationGroup.add(outerRing);

    const innerDisc = new Mesh(
      new RingGeometry(station.monumentRadius + 0.12, station.padRadius - 0.3, 40),
      new MeshBasicMaterial({ color: colors.accent, transparent: true, opacity: 0.08, depthWrite: false }),
    );
    innerDisc.rotation.x = -Math.PI / 2;
    innerDisc.position.y = 0.025;
    stationGroup.add(innerDisc);

    const monument = buildMonumentSculpture(station, accentMat, inkMat, darkMat, glowMat);
    stationGroup.add(monument);
    group.add(stationGroup);

    stations.push({
      station,
      group: stationGroup,
      monument,
      padRingMat,
      labelAnchor: new Vector3(station.x, 3.3, station.z),
    });
  }

  return { group, stations };
}
