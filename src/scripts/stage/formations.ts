/**
 * Point formations for the work stage. Each one draws a project's real
 * system as a cloud of POINTS points, so the scene can morph between them.
 *
 * Every formation returns three parallel arrays:
 *   position  x,y,z per point
 *   order     0..1 per point: the sequence the system works in (a scan, a
 *             send, a write). The shader runs its activity wave along it.
 *   role      0 = structure, 1 = a unit of work, 2 = the core (the phone,
 *             PID 1, the repository contract)
 *
 * Pure functions with a seeded random, so every build draws the same picture.
 */

export const POINTS = 3200;
export const GROUPS = 150;

export type FormationId = "senderrr" | "tiffin" | "fastapi" | "optiflow" | "nebuladb" | "jarvis";

export interface Formation {
  position: Float32Array;
  order: Float32Array;
  role: Float32Array;
}

type Vec = [number, number, number];

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Collects up to POINTS points, then pads by repeating them so every formation is the same length. */
class Builder {
  private pts: Vec[] = [];
  private ord: number[] = [];
  private rol: number[] = [];

  add(p: Vec, order: number, role: number): void {
    if (this.pts.length >= POINTS) throw new Error(`formation needs more than ${POINTS} points`);
    this.pts.push(p);
    this.ord.push(order);
    this.rol.push(role);
  }

  build(): Formation {
    const n = this.pts.length;
    if (n === 0) throw new Error("formation has no points");
    const position = new Float32Array(POINTS * 3);
    const order = new Float32Array(POINTS);
    const role = new Float32Array(POINTS);
    for (let i = 0; i < POINTS; i++) {
      const j = i < n ? i : i % n;
      position.set(this.pts[j], i * 3);
      order[i] = this.ord[j];
      role[i] = this.rol[j];
    }
    return { position, order, role };
  }
}

function jitter(rand: () => number, r: number): Vec {
  return [(rand() - 0.5) * r, (rand() - 0.5) * r, (rand() - 0.5) * r];
}

function addVec(a: Vec, b: Vec): Vec {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/** Points spread evenly over a sphere (Fibonacci lattice). */
export function fibonacciSphere(count: number, radius: number): Vec[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    return [Math.cos(t) * r * radius, y * radius, Math.sin(t) * r * radius] as Vec;
  });
}

function roundedRect(b: Builder, count: number, w: number, h: number, centre: Vec, role: number): void {
  // Walk the perimeter at even spacing; corners are cut at 45° for the phone's rounded look.
  const c = Math.min(w, h) * 0.18;
  const corners: [number, number][] = [
    [-w / 2 + c, h / 2], [w / 2 - c, h / 2], [w / 2, h / 2 - c], [w / 2, -h / 2 + c],
    [w / 2 - c, -h / 2], [-w / 2 + c, -h / 2], [-w / 2, -h / 2 + c], [-w / 2, h / 2 - c],
  ];
  const lens = corners.map((p, i) => {
    const q = corners[(i + 1) % corners.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = lens.reduce((s, l) => s + l, 0);
  for (let k = 0; k < count; k++) {
    let d = (k / count) * total;
    let i = 0;
    while (d > lens[i]) d -= lens[i++];
    const p = corners[i];
    const q = corners[(i + 1) % corners.length];
    const t = d / lens[i];
    b.add([centre[0] + p[0] + (q[0] - p[0]) * t, centre[1] + p[1] + (q[1] - p[1]) * t, centre[2]], 0, role);
  }
}

/** Senderrr: one phone at the centre, 150 WhatsApp groups around it. The order is the fan-out. */
function senderrr(): Formation {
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

/** tiffin: the canteen's meal register as a grid, one cell per meal per day, scanned once in order. */
function tiffin(): Formation {
  const b = new Builder();
  const cols = 64;
  const rows = 44;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c / (cols - 1) - 0.5) * 2.8;
      const z = (r / (rows - 1) - 0.5) * 2.1;
      b.add([x, -0.35, z], (r * cols + c) / (rows * cols - 1), 1);
    }
  }
  // The phone hotspot the register runs off: a ring above the grid.
  for (let k = 0; k < 360; k++) {
    const t = (k / 180) * Math.PI * 2;
    const ring = Math.floor(k / 180) + 1;
    b.add([Math.cos(t) * 0.16 * ring, 0.75, Math.sin(t) * 0.16 * ring], 0, 2);
  }
  return b.build();
}

/** FastAPI Boilerplate: one repository contract above four databases. */
function fastapi(): Formation {
  const b = new Builder();
  for (let k = 0; k < 320; k++) b.add([(k / 319 - 0.5) * 2.9, 0.95, (k % 2) * 0.02], 0, 2);
  for (let db = 0; db < 4; db++) {
    const x = (db - 1.5) * 0.95;
    for (let k = 0; k < 70; k++) b.add([x, 0.95 - (k / 69) * 0.5, 0], k / 69, 1);
    const rings = 12;
    for (let r = 0; r < rings; r++) {
      for (let k = 0; k < 48; k++) {
        const t = (k / 48) * Math.PI * 2;
        b.add([x + Math.cos(t) * 0.26, 0.3 - (r / (rings - 1)) * 0.9, Math.sin(t) * 0.26], r / (rings - 1), 0);
      }
    }
  }
  return b.build();
}

/** OptiFlow: the clinic waiting room, people leaving through the door in their booked order. */
function optiflow(): Formation {
  const rand = seeded(7);
  const b = new Builder();
  const w = 2.4;
  const d = 1.7;
  for (let k = 0; k < 640; k++) {
    const s = (k / 640) * (2 * w + 2 * d);
    let p: Vec;
    if (s < w) p = [-w / 2 + s, -0.4, -d / 2];
    else if (s < w + d) p = [w / 2, -0.4, -d / 2 + (s - w)];
    else if (s < 2 * w + d) p = [w / 2 - (s - w - d), -0.4, d / 2];
    else p = [-w / 2, -0.4, d / 2 - (s - 2 * w - d)];
    if (p[0] > w / 2 - 0.01 && Math.abs(p[2]) < 0.25) continue; // the door
    b.add(p, 0, 0);
  }
  const people = 30;
  for (let i = 0; i < people; i++) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    const centre: Vec = [-0.95 + col * 0.36, -0.15, -0.6 + row * 0.3];
    for (let k = 0; k < 62; k++) b.add(addVec(centre, [(rand() - 0.5) * 0.1, rand() * 0.34, (rand() - 0.5) * 0.1]), 1 - i / (people - 1), 1);
  }
  // The consulting room beyond the door.
  for (let k = 0; k < 640; k++) b.add(addVec([1.75, 0.05, 0], jitter(rand, 0.3)), 0, 2);
  return b.build();
}

/** NebulaDB: a custom storage engine, drawn as pages stacked in the order they are written. */
function nebuladb(): Formation {
  const b = new Builder();
  const pages = 7;
  const side = 21;
  for (let p = 0; p < pages; p++) {
    for (let r = 0; r < side; r++) {
      for (let c = 0; c < side; c++) {
        const x = (c / (side - 1) - 0.5) * 1.5;
        const z = (r / (side - 1) - 0.5) * 1.5;
        b.add([x + p * 0.06, -0.9 + p * 0.3, z - p * 0.06], (p * side * side + r * side + c) / (pages * side * side - 1), p === pages - 1 ? 2 : 1);
      }
    }
  }
  return b.build();
}

/** JARVIS: PID 1 at the centre, seven agents on their own orbits around it. */
function jarvis(): Formation {
  const b = new Builder();
  fibonacciSphere(1240, 0.36).forEach((p) => b.add(p, 0, 2));
  const agents = 7;
  for (let a = 0; a < agents; a++) {
    const tilt = (a / agents) * Math.PI;
    const radius = 0.85 + (a % 3) * 0.3;
    const at = (a / agents) * Math.PI * 2;
    const onOrbit = (t: number): Vec => {
      const x = Math.cos(t) * radius;
      const y = Math.sin(t) * radius;
      return [x, y * Math.cos(tilt), y * Math.sin(tilt)];
    };
    for (let k = 0; k < 160; k++) b.add(onOrbit((k / 160) * Math.PI * 2), 0, 0);
    const centre = onOrbit(at);
    fibonacciSphere(120, 0.1).forEach((p) => b.add(addVec(centre, p), a / (agents - 1), 1));
  }
  return b.build();
}

const builders: Record<FormationId, () => Formation> = { senderrr, tiffin, fastapi, optiflow, nebuladb, jarvis };

export const FORMATION_IDS = Object.keys(builders) as FormationId[];

export function buildFormation(id: FormationId): Formation {
  return builders[id]();
}
