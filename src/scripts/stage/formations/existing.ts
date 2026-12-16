/**
 * Existing verified formations kept intact from the initial work stage.
 */
import {
  Builder, GROUPS, addVec, fibonacciSphere, jitter, line, onRing, roundedRect, seeded,
  type Formation, type PartLabel, type Vec,
} from "./primitives.ts";

/** Senderrr: one phone at the centre, 150 WhatsApp groups around it. The order is the fan-out. */
export function senderrr(): Formation {
  const rand = seeded(150);
  const b = new Builder();
  roundedRect(b, 300, 0.34, 0.66, [0, 0, 0], 2);
  for (let k = 0; k < 60; k++) b.add([0, -0.24 + k * 0.008, 0], 0, 2); // the screen's one line
  const centres = groupCentres();
  centres.forEach((c, g) => {
    for (let k = 0; k < 18; k++) b.add(addVec(c, jitter(rand, 0.1)), g / (GROUPS - 1), 1);
  });
  return b.build();
}

/** The 150 group centres, shared with the packets that fly to them. Sorted by angle so the send sweeps round. */
export function groupCentres(): Vec[] {
  return fibonacciSphere(GROUPS, 1.55).sort((a, b) => Math.atan2(a[2], a[0]) - Math.atan2(b[2], b[0]));
}

/** FastAPI foundation: a request through the middleware stack, into one data service, out to swappable stores. */
export function fastapi(): Formation {
  const rand = seeded(9457);
  const b = new Builder();
  const layers = 8;
  for (let l = 0; l < layers; l++) {
    const x = -1.65 + l * 0.27;
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2;
      b.add([x, Math.cos(a) * 0.42, Math.sin(a) * 0.42], l / (layers - 1) * 0.6, 0);
    }
  }
  // The requests: a stream along the axis, each passing every layer in turn.
  for (let k = 0; k < 420; k++) {
    const t = k / 419;
    b.add([-1.85 + t * 2.3, (rand() - 0.5) * 0.14, (rand() - 0.5) * 0.14], t * 0.66, 1);
  }
  fibonacciSphere(220, 0.17).forEach((p) => b.add(addVec([0.62, 0, 0], p), 0.7, 2)); // the data service
  // Three interfaces, each with a store you swap by config: database, cache, files.
  [0.78, 0, -0.78].forEach((y) => {
    line(b, [0.8, 0, 0], [1.3, y, 0], 40, 1, 0.72, 0.85);
    for (let r = 0; r < 6; r++) {
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * Math.PI * 2;
        b.add([1.55 + Math.cos(a) * 0.22, y + 0.16 - r * 0.064, Math.sin(a) * 0.22], 0.86 + r * 0.028, 0);
      }
    }
  });
  return b.build();
}

/** Panchayat tax portal: a ledger per village (owners, demands, payments) around one human approval. */
export function panchayat(): Formation {
  const b = new Builder();
  const villages = 8;
  for (let v = 0; v < villages; v++) {
    const a = (v / villages) * Math.PI * 2;
    const centre = onRing(a, 1.38, 0);
    const across: Vec = [-Math.sin(a), 0, Math.cos(a)]; // the sheet faces the centre
    for (let tab = 0; tab < 3; tab++) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 9; c++) {
          const u = (c / 8 - 0.5) * 0.62;
          const y = 0.42 - tab * 0.34 - r * 0.042;
          b.add([centre[0] + across[0] * u, y, centre[2] + across[2] * u], (v / (villages - 1)) * 0.85, tab === 2 ? 1 : 0);
        }
      }
    }
    // A citizen's payment proof travels in from the sheet to be checked.
    line(b, onRing(a, 1.2, -0.3), onRing(a, 0.42, -0.3), 34, 1, (v / (villages - 1)) * 0.85, 0.95);
  }
  // The approval, last in the order: nothing is marked paid until a person says so.
  for (let k = 0; k < 260; k++) {
    const a = (k / 260) * Math.PI * 2;
    b.add(onRing(a, 0.34, -0.3), 1, 2);
  }
  fibonacciSphere(160, 0.12).forEach((p) => b.add(addVec([0, -0.3, 0], p), 1, 2));
  return b.build();
}

/** AlphaForge: a funnel. Wide market data in, a few setups through the gates, one human yes at the bottom. */
export function alphaforge(): Formation {
  const rand = seeded(120);
  const b = new Builder();
  // Market data: a wide disc of candidates.
  for (let k = 0; k < 900; k++) {
    const r = Math.sqrt(rand()) * 1.55;
    const a = rand() * Math.PI * 2;
    b.add(onRing(a, r, 1.0 + (rand() - 0.5) * 0.06), 0.1 * rand(), 0);
  }
  // The funnel wall.
  for (let k = 0; k < 520; k++) {
    const t = rand();
    const a = rand() * Math.PI * 2;
    b.add(onRing(a, 1.5 - t * 1.25, 1.0 - t * 1.6), 0.1 + t * 0.6, 0);
  }
  const gate = (y: number, r: number, count: number, order: number, role: number) => {
    for (let k = 0; k < count; k++) b.add(onRing((k / count) * Math.PI * 2, r, y), order, role);
  };
  gate(0.45, 1.0, 320, 0.3, 1); // deterministic scanners
  gate(-0.1, 0.62, 300, 0.55, 1); // the fail-closed risk gate
  // At most five setups a day reach the model's review.
  for (let s = 0; s < 5; s++) {
    const centre = onRing((s / 5) * Math.PI * 2, 0.3, -0.6);
    fibonacciSphere(70, 0.07).forEach((p) => b.add(addVec(centre, p), 0.8, 1));
  }
  // And one approval, by a person, against the plan's hash.
  fibonacciSphere(220, 0.13).forEach((p) => b.add(addVec([0, -1.05, 0], p), 1, 2));
  return b.build();
}

/** Where polystore's three stores stand: spread wide, none hiding the adapter at the centre. */
function polystoreStore(k: number): Vec {
  return onRing(Math.PI / 6 + (k * Math.PI * 2) / 3, 1.2, 0);
}

/** polystore: one record split three ways (a row, a document, graph edges) behind one adapter. */
export function polystore(): Formation {
  const rand = seeded(3);
  const b = new Builder();
  const at = polystoreStore;
  // MariaDB: rows.
  const row = at(0);
  for (let r = 0; r < 14; r++) for (let c = 0; c < 18; c++) b.add([row[0] + (c / 17 - 0.5) * 0.9, 0.55 - r * 0.08, row[2]], r / 13 * 0.3, r === 6 ? 1 : 0);
  // MongoDB: documents.
  const doc = at(1);
  for (let d = 0; d < 6; d++) {
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 7; c++) b.add([doc[0] + (c / 6 - 0.5) * 0.36 + d * 0.05, 0.42 - r * 0.07 - d * 0.04, doc[2] - d * 0.12], 0.3 + d * 0.06, d === 0 ? 1 : 0);
    }
  }
  // Neo4j: nodes and the edges between them.
  const graph = at(2);
  const nodes = fibonacciSphere(22, 0.55).map((p) => addVec(graph, p));
  nodes.forEach((n, i) => fibonacciSphere(26, 0.05).forEach((p) => b.add(addVec(n, p), 0.65 + (i / 21) * 0.3, 1)));
  for (let e = 0; e < 34; e++) {
    const i = Math.floor(rand() * nodes.length);
    const j = (i + 1 + Math.floor(rand() * 5)) % nodes.length;
    line(b, nodes[i], nodes[j], 14, 0, 0.7, 0.9);
  }
  // The adapter contract at the centre, and one record's thread to each store.
  fibonacciSphere(200, 0.16).forEach((p) => b.add(p, 0, 2));
  [row, doc, graph].forEach((s) => line(b, [0, 0, 0], s, 70, 2, 0, 1));
  return b.build();
}

/** tiffin: canteen phones that keep working offline, each syncing to one shared store. */
export function tiffin(): Formation {
  const b = new Builder();
  const phones = 6;
  for (let p = 0; p < phones; p++) {
    const a = (p / phones) * Math.PI * 2;
    const centre = onRing(a, 1.35, 0);
    const before = new Builder();
    roundedRect(before, 170, 0.3, 0.58, [0, 0, 0], 0);
    const outline = before.build();
    for (let k = 0; k < 170; k++) {
      const x = outline.position[k * 3];
      const y = outline.position[k * 3 + 1];
      b.add([centre[0] - Math.sin(a) * x, centre[1] + y, centre[2] + Math.cos(a) * x], (p / (phones - 1)) * 0.5, 0);
    }
    // The coupon QR on its screen.
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if ((r * 7 + c) % 3 === 1) continue;
        const x = (c / 6 - 0.5) * 0.18;
        b.add([centre[0] - Math.sin(a) * x, 0.06 - r * 0.03, centre[2] + Math.cos(a) * x], (p / (phones - 1)) * 0.5, 1);
      }
    }
    // The sync, after every scan in the order: queued scans go up when the network returns.
    line(b, onRing(a, 1.18, 0.1), onRing(a, 0.4, 0.1), 46, 1, 0.55, 0.95);
  }
  fibonacciSphere(640, 0.34).forEach((p) => b.add(addVec([0, 0.1, 0], p), 1, 2)); // Firestore, rules enforced
  return b.build();
}

export function existingLabels(id: "senderrr" | "fastapi" | "panchayat" | "alphaforge" | "polystore" | "tiffin"): PartLabel[] {
  switch (id) {
    case "senderrr":
      return [
        { at: [0, 0.36, 0], text: "One sender, one send-lock" },
        { at: groupCentres()[40], text: "WhatsApp group, 1 of 150" },
      ];
    case "fastapi":
      return [
        { at: [-1.38, 0.44, 0], text: "Middleware: CSRF, rate limit, idempotency, RBAC" },
        { at: [0.62, 0.2, 0], text: "Data service" },
        { at: [1.55, 1.0, 0], text: "PostgreSQL or MongoDB" },
        { at: [1.55, 0.22, 0], text: "Redis or memory" },
        { at: [1.55, -0.56, 0], text: "Disk or S3" },
      ];
    case "panchayat":
      return [
        { at: onRing(0, 1.38, 0.48), text: "A village's ledger, in Google Sheets" },
        { at: onRing(Math.PI, 0.8, -0.3), text: "Payment proof, read by OCR" },
        { at: [0, -0.02, 0], text: "A person approves" },
      ];
    case "alphaforge":
      return [
        { at: [1.45, 1.02, 0], text: "Market data in DuckDB" },
        { at: [1.0, 0.45, 0], text: "Deterministic scanners" },
        { at: [0.62, -0.1, 0], text: "Risk gate, fails closed" },
        { at: [0.36, -0.6, 0], text: "Model review, five a day at most" },
        { at: [0.14, -1.05, 0], text: "I approve the plan hash" },
      ];
    case "polystore":
      return [
        { at: addVec(polystoreStore(0), [0, 0.62, 0]), text: "MariaDB row" },
        { at: addVec(polystoreStore(1), [0, 0.5, 0]), text: "MongoDB document" },
        { at: addVec(polystoreStore(2), [0, 0.62, 0]), text: "Neo4j edges" },
        { at: [0, 0.24, 0], text: "One adapter contract" },
      ];
    case "tiffin":
      return [
        { at: onRing(0, 1.35, 0.33), text: "Scanner phone, works offline" },
        { at: onRing(Math.PI, 0.8, 0.1), text: "Syncs when the network returns" },
        { at: [0, 0.48, 0], text: "Firestore, roles enforced by rules" },
      ];
  }
}
