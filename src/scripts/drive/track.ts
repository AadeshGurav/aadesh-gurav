/**
 * Static track layout, station metadata, ramps, and initial prop placements
 * for Aadesh Gurav's Konkan coastal 3D playground.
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
  z: number;
  padRadius: number;
  monumentRadius: number;
  approachHeading: number;
}

export interface TrackRamp {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  /** Direction of ascent: "+x" | "-x" | "+z" | "-z". */
  direction: "+x" | "-x" | "+z" | "-z";
}

export type PropKind = "cone" | "crate";

export interface PropSeed {
  id: string;
  kind: PropKind;
  x: number;
  z: number;
  radius: number;
  mass: number;
}

export const ARENA_HALF_X = 42;
export const ARENA_HALF_Z = 34;

export const TRACK_LOOP_RADII = {
  rx: 27,
  rz: 19,
  width: 6.4,
} as const;

export const START_SPAWN = {
  x: 0,
  z: 19,
  heading: -Math.PI / 2,
} as const;

export const TRACK_RAMPS: readonly TrackRamp[] = [
  {
    id: "main-jump",
    x: 0,
    z: -19,
    width: 5.4,
    length: 7.2,
    height: 1.65,
    direction: "-x",
  },
  {
    id: "infield-kicker",
    x: -2,
    z: 0,
    width: 4.4,
    length: 5.6,
    height: 1.25,
    direction: "+x",
  },
];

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
    x: 19,
    z: 16,
    padRadius: 3.9,
    monumentRadius: 1.35,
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
    x: 31,
    z: 0,
    padRadius: 3.9,
    monumentRadius: 1.4,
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
    x: 19,
    z: -16,
    padRadius: 3.9,
    monumentRadius: 1.35,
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
    x: -18,
    z: -16,
    padRadius: 3.9,
    monumentRadius: 1.4,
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
    x: -31,
    z: -1,
    padRadius: 3.9,
    monumentRadius: 1.45,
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
    x: -19,
    z: 16,
    padRadius: 3.9,
    monumentRadius: 1.35,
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
    x: 11,
    z: 2,
    padRadius: 3.6,
    monumentRadius: 1.3,
    approachHeading: Math.PI * 0.5,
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
    x: -11,
    z: 3,
    padRadius: 3.8,
    monumentRadius: 1.3,
    approachHeading: -Math.PI * 0.5,
  },
];

function createInitialProps(): PropSeed[] {
  const props: PropSeed[] = [];

  // Pit-lane apex cones near the start straight and corners.
  const conePositions: readonly [number, number][] = [
    [-8, 15.5], [-6, 15.5], [-4, 15.5],
    [6, 15.5], [8, 15.5],
    [25, 11], [27, 8.5],
    [-25, 11], [-27, 8.5],
    [25, -11], [27, -8.5],
    [-25, -11], [-27, -8.5],
    [-7.5, -19], [-9.2, -17.8], [-9.2, -20.2],
  ];

  conePositions.forEach(([x, z], index) => {
    props.push({
      id: `cone-${index + 1}`,
      kind: "cone",
      x,
      z,
      radius: 0.45,
      mass: 0.7,
    });
  });

  // Knockable server-rack crates clustered near the infield and corners.
  const cratePositions: readonly [number, number][] = [
    [6, -6], [7.4, -6], [6.7, -7.3],
    [-8, -7], [-9.4, -7], [-8.7, -8.3],
    [24, -4], [25.3, -4],
    [-24, 5], [-25.3, 5],
  ];

  cratePositions.forEach(([x, z], index) => {
    props.push({
      id: `crate-${index + 1}`,
      kind: "crate",
      x,
      z,
      radius: 0.65,
      mass: 1.35,
    });
  });

  return props;
}

export const INITIAL_PROPS: readonly PropSeed[] = createInitialProps();
