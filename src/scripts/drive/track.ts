/**
 * Konkan Coast open-world archipelago layout, station beacons, islands, and sky rings.
 */

export type StationKind =
  | "senderrr"
  | "fastapi"
  | "panchayat"
  | "alphaforge"
  | "polystore"
  | "tiffin"
  | "nebuladb"
  | "beacon";

export type IslandKind = "plateau" | "cliff" | "cove" | "lighthouse" | "seastack";

export interface TrackStation {
  id: string;
  label: string;
  eyebrow: string;
  summary: string;
  detail: string;
  stack: string[];
  repoUrl: string;
  private?: boolean;
  status?: "wip" | "live";
  kind: StationKind;
  x: number;
  y: number;
  z: number;
  islandRadius: number;
  beaconRadius: number;
  padRadius: number;
  monumentRadius: number;
  approachHeading: number;
}

export interface IslandSpec {
  id: string;
  stationId: string | null;
  name: string;
  kind: IslandKind;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface SkyRingSeed {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
}

export const WORLD_HALF_X = 175;
export const WORLD_HALF_Z = 175;
export const MIN_ALTITUDE = 2.2;
export const MAX_ALTITUDE = 85;
export const SEA_SKIM_HEIGHT = 5.5;

export const START_SPAWN = {
  x: 0,
  y: 16,
  z: 142,
  yaw: 0,
} as const;

export const TRACK_STATIONS: readonly TrackStation[] = [
  {
    id: "senderrr",
    label: "Senderrr",
    eyebrow: "01 · Idempotent Broadcast",
    summary: "WhatsApp broadcasting for 150 groups with jitter, quiet hours, and idempotency keys so retries never double-send.",
    detail: "NestJS, TypeORM, and BullMQ queues on the way to running from a single Android phone.",
    stack: ["NestJS", "TypeScript", "PostgreSQL", "Redis", "BullMQ"],
    repoUrl: "https://github.com/AadeshGurav/Senderrr",
    kind: "senderrr",
    x: 78,
    y: 13,
    z: 76,
    islandRadius: 17,
    beaconRadius: 16,
    padRadius: 16,
    monumentRadius: 4.5,
    approachHeading: -Math.PI * 0.75,
  },
  {
    id: "fast-api-boilerplate",
    label: "FastAPI foundation",
    eyebrow: "02 · Middleware Rings",
    summary: "Production Python service template with body limits, CSRF, rate limits, bound JWTs, TOTP, passkeys, and RFC 9457 errors.",
    detail: "Swap MongoDB or PostgreSQL, Redis or memory, local disk or S3 by configuration with 300+ passing tests.",
    stack: ["Python", "FastAPI", "PostgreSQL", "MongoDB", "Redis"],
    repoUrl: "https://github.com/AadeshGurav/Fast-API-Boiler-Plate",
    kind: "fastapi",
    x: 118,
    y: 15,
    z: -8,
    islandRadius: 19,
    beaconRadius: 17,
    padRadius: 17,
    monumentRadius: 5.0,
    approachHeading: Math.PI / 2,
  },
  {
    id: "panchayat-tax",
    label: "Panchayat tax portal",
    eyebrow: "03 · Civic Ledger",
    summary: "Property tax collection for village councils in Maharashtra via UPI QR, OCR verification, and human approval.",
    detail: "FastAPI + Jinja in Marathi, Hindi, and English with four admin roles and Google Sheets village ledgers.",
    stack: ["Python", "FastAPI", "Google Sheets API", "OCR", "Docker"],
    repoUrl: "",
    private: true,
    kind: "panchayat",
    x: 74,
    y: 14,
    z: -88,
    islandRadius: 16,
    beaconRadius: 16,
    padRadius: 16,
    monumentRadius: 4.5,
    approachHeading: -Math.PI * 0.25,
  },
  {
    id: "alphaforge",
    label: "AlphaForge",
    eyebrow: "04 · Fail-Closed Risk Gate",
    summary: "Day-trading research workspace where deterministic DuckDB scanners narrow setups and a human confirms the plan hash in 120s.",
    detail: "Ten Python packages in a uv workspace with zero look-ahead, UTC invariants, and 22 defect regression tests.",
    stack: ["Python", "DuckDB", "uv", "Claude API", "pytest"],
    repoUrl: "",
    private: true,
    status: "wip",
    kind: "alphaforge",
    x: -74,
    y: 17,
    z: -92,
    islandRadius: 18,
    beaconRadius: 17,
    padRadius: 17,
    monumentRadius: 5.0,
    approachHeading: Math.PI * 0.25,
  },
  {
    id: "polystore",
    label: "polystore",
    eyebrow: "05 · Tri-Engine Adapter",
    summary: "One Frappe record stored across MariaDB rows, MongoDB documents, and Neo4j edges behind one contract.",
    detail: "Depth-capped cycle-refusing Cypher walks, orphan sweep, and crm-forge's idempotent paginated /v1 API.",
    stack: ["Python", "Frappe", "MariaDB", "MongoDB", "Neo4j"],
    repoUrl: "https://github.com/AadeshGurav/polystore",
    kind: "polystore",
    x: -116,
    y: 15,
    z: 4,
    islandRadius: 19,
    beaconRadius: 17,
    padRadius: 17,
    monumentRadius: 5.0,
    approachHeading: -Math.PI / 2,
  },
  {
    id: "tiffin",
    label: "tiffin",
    eyebrow: "06 · Offline-First Canteen",
    summary: "QR meal coupons for a school canteen running offline on phones and syncing to Firestore when signal returns.",
    detail: "Flutter + Firebase with emulator-tested security rules, 44 test files, and English/Hindi/Marathi parity checks.",
    stack: ["Flutter", "Dart", "Firebase", "Firestore"],
    repoUrl: "https://github.com/AadeshGurav/tiffin",
    status: "wip",
    kind: "tiffin",
    x: -76,
    y: 12,
    z: 82,
    islandRadius: 16,
    beaconRadius: 16,
    padRadius: 16,
    monumentRadius: 4.5,
    approachHeading: Math.PI * 0.75,
  },
  {
    id: "nebuladb",
    label: "NebulaDB",
    eyebrow: "07 · Storage Internals",
    summary: "Document database written in Rust to explore write-ahead logs, compressed block storage, and CLI/HTTP/gRPC front ends.",
    detail: "Learning what happens under the hood of the databases relied on in production.",
    stack: ["Rust", "WAL", "gRPC"],
    repoUrl: "https://github.com/AadeshGurav/NebulaDB",
    status: "wip",
    kind: "nebuladb",
    x: 34,
    y: 18,
    z: -18,
    islandRadius: 14,
    beaconRadius: 15,
    padRadius: 15,
    monumentRadius: 4.2,
    approachHeading: Math.PI * 0.4,
  },
  {
    id: "ratnagiri-beacon",
    label: "Ratnagiri Beacon",
    eyebrow: "08 · Konkan Coast · Contact",
    summary: "Built by Aadesh Gurav in Ratnagiri, Maharashtra (IST, UTC+5:30). Royal Enfield coastal rides, F1 pit strategy, and remote backend engineering.",
    detail: "Open to remote backend roles in Python, FastAPI, NestJS, and Rust. Reach out directly below.",
    stack: ["Ratnagiri", "Royal Enfield", "F1 Pit Strategy", "Remote IST"],
    repoUrl: "mailto:guravaadesh99@gmail.com?subject=Backend%20role%20at%20",
    kind: "beacon",
    x: -28,
    y: 19,
    z: 22,
    islandRadius: 15,
    beaconRadius: 16,
    padRadius: 16,
    monumentRadius: 4.5,
    approachHeading: -Math.PI * 0.4,
  },
];

const STATION_ISLAND_KINDS: Record<StationKind, IslandKind> = {
  senderrr: "cove",
  fastapi: "plateau",
  panchayat: "cove",
  alphaforge: "cliff",
  polystore: "plateau",
  tiffin: "cove",
  nebuladb: "cliff",
  beacon: "lighthouse",
};

export const ISLANDS: readonly IslandSpec[] = [
  ...TRACK_STATIONS.map((station) => ({
    id: `island-${station.id}`,
    stationId: station.id,
    name: station.label,
    kind: STATION_ISLAND_KINDS[station.kind],
    x: station.x,
    z: station.z,
    radius: station.islandRadius,
    height: Math.max(5, station.y - 6),
  })),
  { id: "konkan-stack-north", stationId: null, name: "Vijaydurg Sea Stack", kind: "seastack", x: 4, z: -115, radius: 11, height: 18 },
  { id: "konkan-stack-south", stationId: null, name: "Jaigad Arch Islet", kind: "seastack", x: 10, z: 106, radius: 9.5, height: 13 },
];

const RING_WAYPOINTS: readonly [number, number, number, number][] = [
  [0, 16, 122, 6.8],      // 01: Takeoff gate
  [36, 14, 102, 6.8],     // 02: Toward Jaigad / Senderrr
  [98, 17, 46, 6.6],      // 03: East coastal climb
  [114, 21, 18, 6.6],     // 04: FastAPI approach
  [104, 25, -48, 6.6],    // 05: High ridge east
  [88, 19, -72, 6.6],     // 06: Panchayat dive
  [42, 23, -104, 6.8],    // 07: North channel
  [2, 29, -115, 7.2],     // 08: Over Vijaydurg sea stack
  [-42, 24, -104, 6.8],   // 09: AlphaForge approach
  [-96, 20, -56, 6.6],    // 10: Northwest cliffs
  [-116, 14, -24, 6.6],   // 11: Polystore descent
  [-102, 11, 44, 6.8],    // 12: Low skim west bay
  [-54, 15, 86, 6.6],     // 13: Tiffin curve
  [-18, 12, 64, 6.8],     // 14: South inner lagoon
  [-24, 24, 20, 6.8],     // 15: Over Ratnagiri Beacon
  [6, 32, 0, 7.2],        // 16: High apex pass
  [32, 26, -16, 6.8],     // 17: Over NebulaDB spire
  [54, 38, 18, 7.2],      // 18: Thermal climb peak
  [28, 34, 66, 7.0],      // 19: Scenic descent
  [6, 10, 96, 7.2],       // 20: Low wave-skim sprint
];

function createSkyRings(): SkyRingSeed[] {
  return RING_WAYPOINTS.map(([x, y, z, radius], idx) => {
    const [nx, , nz] = RING_WAYPOINTS[(idx + 1) % RING_WAYPOINTS.length];
    return {
      id: `ring-${String(idx + 1).padStart(2, "0")}`,
      x,
      y,
      z,
      yaw: Math.atan2(-(nx - x), -(nz - z)),
      radius,
    };
  });
}

export const SKY_RINGS: readonly SkyRingSeed[] = createSkyRings();
