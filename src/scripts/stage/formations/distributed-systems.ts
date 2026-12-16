/**
 * Distributed systems formations:
 *   plmlite:  metadata-driven BPMN 2.0 core + Transactional Outbox -> PostgreSQL (SoR), MongoDB (search), Neo4j (graph)
 *   clockapp: Workspace->Space->Folder->List->Task hierarchy + 55 DocTypes & time-tracking core -> MariaDB, MongoDB, Neo4j
 */
import {
  Builder, addVec, fibonacciSphere, line, onRing, rectXY, rectYZ, seeded,
  type Formation, type PartLabel, type Vec,
} from "./primitives.ts";

function plmliteStore(k: number): Vec {
  return onRing(Math.PI / 6 + (k * Math.PI * 2) / 3, 1.28, -0.78);
}

/** PLM Lite: BPMN 2.0 approval core + Transactional Outbox -> PostgreSQL (SoR), MongoDB (search), Neo4j (graph). */
export function plmlite(): Formation {
  const rand = seeded(2026);
  const b = new Builder();

  // 1. Top tier: Metadata-driven BPMN 2.0 workflow loop + approval core (y = +0.76).
  const states = 6;
  const loopY = 0.76;
  const loopR = 0.78;
  for (let s = 0; s < states; s++) {
    const a0 = (s / states) * Math.PI * 2;
    const a1 = ((s + 1) / states) * Math.PI * 2;
    const node = onRing(a0, loopR, loopY);
    const next = onRing(a1, loopR, loopY);
    const ord = (s / states) * 0.34;
    fibonacciSphere(42, 0.09).forEach((p) => b.add(addVec(node, p), ord, 1));
    line(b, node, next, 38, 0, ord, ord + 0.05);
  }
  fibonacciSphere(230, 0.19).forEach((p) => b.add(addVec([0, loopY, 0], p), 0.36, 2));

  // 2. Middle tier: Transactional Outbox relay hub (y = +0.04).
  const outboxPos: Vec = [0, 0.04, 0];
  line(b, [0, loopY - 0.2, 0], [0, 0.24, 0], 70, 1, 0.38, 0.45);
  for (let k = 0; k < 150; k++) {
    const a = (k / 150) * Math.PI * 2;
    b.add(onRing(a, 0.34, 0.04), 0.48 + (k / 150) * 0.08, 2);
  }
  fibonacciSphere(130, 0.14).forEach((p) => b.add(addVec(outboxPos, p), 0.52, 2));

  // 3. Bottom tier: Transactional Outbox fan-out to PostgreSQL (SoR), MongoDB (search), Neo4j (graph).
  const pg = plmliteStore(0);
  const mongo = plmliteStore(1);
  const neo = plmliteStore(2);

  line(b, outboxPos, addVec(pg, [0, 0.34, 0]), 65, 1, 0.58, 0.72);
  line(b, outboxPos, addVec(mongo, [0, 0.32, 0]), 65, 1, 0.62, 0.76);
  line(b, outboxPos, addVec(neo, [0, 0.32, 0]), 65, 1, 0.66, 0.8);

  // PostgreSQL (SoR): relational ledger tables.
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 15; c++) {
      b.add([pg[0] + (c / 14 - 0.5) * 0.72, pg[1] + 0.26 - r * 0.06, pg[2]], 0.74 + (r / 10) * 0.14, r === 5 ? 1 : 0);
    }
  }

  // MongoDB (search projection): indexed document cards.
  for (let d = 0; d < 5; d++) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 6; c++) {
        b.add([
          mongo[0] + (c / 5 - 0.5) * 0.34 + d * 0.04,
          mongo[1] + 0.22 - r * 0.065 - d * 0.02,
          mongo[2] - d * 0.09,
        ], 0.78 + d * 0.04, d === 0 ? 1 : 0);
      }
    }
  }

  // Neo4j (lineage graph): nodes and dependency edges.
  const nodes = fibonacciSphere(16, 0.4).map((p) => addVec(neo, p));
  nodes.forEach((n, i) => fibonacciSphere(20, 0.048).forEach((p) => b.add(addVec(n, p), 0.82 + (i / 15) * 0.18, 1)));
  for (let e = 0; e < 24; e++) {
    const i = Math.floor(rand() * nodes.length);
    const j = (i + 1 + Math.floor(rand() * 4)) % nodes.length;
    line(b, nodes[i], nodes[j], 12, 0, 0.86, 0.98);
  }
  return b.build();
}

/** Clock App: 5-tier hierarchy + 55 DocTypes & time-tracking core synced across MariaDB, MongoDB, Neo4j. */
export function clockapp(): Formation {
  const rand = seeded(55);
  const b = new Builder();

  // 1. Left cascading hierarchy: Workspace -> Space -> Folder -> List -> Task.
  const tiers: { x: number; y: number; count: number; w: number; h: number; role: number }[] = [
    { x: -1.48, y: 0.78, count: 1, w: 0.48, h: 0.32, role: 0 },
    { x: -1.2, y: 0.42, count: 2, w: 0.32, h: 0.22, role: 0 },
    { x: -0.92, y: 0.06, count: 3, w: 0.22, h: 0.16, role: 0 },
    { x: -0.64, y: -0.3, count: 4, w: 0.16, h: 0.11, role: 1 },
    { x: -0.36, y: -0.66, count: 5, w: 0.11, h: 0.08, role: 1 },
  ];
  tiers.forEach((tier, tIdx) => {
    const ord = tIdx * 0.09;
    for (let i = 0; i < tier.count; i++) {
      const z = (i - (tier.count - 1) / 2) * 0.32;
      rectXY(b, tier.x, tier.y, z, tier.w, tier.h, 12, tier.role, ord);
      if (tIdx < tiers.length - 1) {
        const next = tiers[tIdx + 1];
        const nz = ((i % next.count) - (next.count - 1) / 2) * 0.32;
        line(b, [tier.x + tier.w * 0.4, tier.y, z], [next.x - next.w * 0.4, next.y, nz], 16, 1, ord + 0.04, ord + 0.08);
      }
    }
  });
  line(b, [-0.28, -0.66, 0], [0.06, -0.14, 0], 55, 1, 0.44, 0.5);

  // 2. Centre: Time-tracking dial + 55 DocTypes orbital + core.
  const core: Vec = [0.22, 0, 0];
  for (let k = 0; k < 160; k++) {
    const a = (k / 160) * Math.PI * 2;
    b.add([core[0] + Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0], 0.52, 2);
  }
  for (let tick = 0; tick < 12; tick++) {
    const a = (tick / 12) * Math.PI * 2;
    line(b, [core[0] + Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0], [core[0] + Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0], 6, 2, 0.54, 0.54);
  }
  line(b, core, [core[0] + 0.24, 0.16, 0], 22, 2, 0.56, 0.58);
  fibonacciSphere(130, 0.12).forEach((p) => b.add(addVec(core, p), 0.6, 2));

  // 55 DocTypes orbiting the time-tracking core (5 points per DocType = 275 points).
  const docTypes = fibonacciSphere(55, 0.31);
  docTypes.forEach((dt, i) => {
    const anchor = addVec(core, dt);
    const ord = 0.55 + (i / 54) * 0.15;
    for (let k = 0; k < 5; k++) {
      b.add(addVec(anchor, [(rand() - 0.5) * 0.035, (rand() - 0.5) * 0.035, (rand() - 0.5) * 0.035]), ord, 1);
    }
  });

  // 3. Right: Synced across MariaDB, MongoDB, and Neo4j.
  const targets: Vec[] = [[1.44, 0.7, 0], [1.44, 0, 0], [1.44, -0.7, 0]];
  targets.forEach((t, idx) => line(b, [0.58, 0, 0], [t[0] - 0.28, t[1], 0], 54, 1, 0.7 + idx * 0.02, 0.8 + idx * 0.02));

  // MariaDB (rows)
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 14; c++) {
      b.add([1.44 + (c / 13 - 0.5) * 0.56, 0.88 - r * 0.048, (r % 2 - 0.5) * 0.06], 0.82 + (r / 8) * 0.14, r === 4 ? 1 : 0);
    }
  }
  // MongoDB (documents)
  for (let d = 0; d < 4; d++) {
    rectYZ(b, 1.38 + d * 0.05, 0, (d - 1.5) * 0.08, 0.42, 0.34, 12, d === 0 ? 1 : 0, 0.85 + d * 0.03);
  }
  // Neo4j (graph)
  const gCentre: Vec = [1.44, -0.7, 0];
  const gNodes = fibonacciSphere(12, 0.28).map((p) => addVec(gCentre, p));
  gNodes.forEach((n, i) => fibonacciSphere(14, 0.04).forEach((p) => b.add(addVec(n, p), 0.88 + (i / 11) * 0.12, 1)));
  for (let e = 0; e < 16; e++) {
    line(b, gNodes[e % gNodes.length], gNodes[(e + 3) % gNodes.length], 10, 0, 0.9, 1);
  }
  return b.build();
}

export function distributedSystemLabels(id: "plmlite" | "clockapp"): PartLabel[] {
  switch (id) {
    case "plmlite":
      return [
        { at: [0, 1.06, 0], text: "Metadata-driven BPMN 2.0 core" },
        { at: [0, 0.32, 0], text: "Transactional Outbox relay" },
        { at: addVec(plmliteStore(0), [0, 0.42, 0]), text: "PostgreSQL (System of Record)" },
        { at: addVec(plmliteStore(1), [0, 0.42, 0]), text: "MongoDB (search projection)" },
        { at: addVec(plmliteStore(2), [0, 0.42, 0]), text: "Neo4j (lineage graph)" },
      ];
    case "clockapp":
      return [
        { at: [-1.45, 1.05, 0], text: "Workspace->Space->Folder->List->Task" },
        { at: [0.22, 0.58, 0], text: "55 DocTypes & time-tracking core" },
        { at: [1.44, 1.02, 0], text: "MariaDB (relational)" },
        { at: [1.44, 0.28, 0], text: "MongoDB (documents)" },
        { at: [1.44, -0.34, 0], text: "Neo4j (hierarchy graph)" },
      ];
  }
}
