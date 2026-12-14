import type { TimelineEntry } from "./types";

/**
 * Chronological engineering timeline grounded in shipped and active systems.
 */
export const timeline: TimelineEntry[] = [
  {
    id: "termux-roots",
    period: "2019",
    title: "Android phones as Unix boxes",
    summary:
      "Started making Android phones do things they weren't designed for, publishing a Termux tutorial series on GitHub. That habit stuck — years later, an Android phone was lined up to host a client's production gateway.",
    highlights: [
      "Published an open-source Termux tutorial series for running Unix and shell workflows on Android.",
      "Built the resource-constrained systems mindset behind pocket-sized deployment targets.",
    ],
    tags: ["Android", "Termux", "Shell"],
    projectIds: ["termux"],
  },
  {
    id: "optiflow-clinic",
    period: "2024",
    title: "Clinic systems & applied FastAPI",
    summary:
      "Built OptiFlow, a clinic appointment and patient manager pairing a Flutter client with a FastAPI and MongoDB backend, integrated with WhatsApp and maps.",
    highlights: [
      "Designed patient and appointment APIs in Python (FastAPI) backed by MongoDB.",
      "Wired WhatsApp notifications and maps directly into day-to-day clinic queues.",
    ],
    tags: ["Python", "FastAPI", "MongoDB", "Dart", "Flutter"],
    projectIds: ["optiflow"],
  },
  {
    id: "production-platforms",
    period: "2025",
    title: "Resilient messaging, civic tax & backend foundations",
    summary:
      "Delivered production systems where retries, auditability, and human sign-off matter: idempotent WhatsApp broadcasting, district village property-tax collection, and a reusable FastAPI service foundation.",
    highlights: [
      "Senderrr: paced OpenWA and BullMQ WhatsApp dispatcher across 150 groups with jitter, quiet hours, rate limits, and idempotency keys.",
      "Panchayat tax portal: UPI QR tax collection across village-owned Google Sheets, OCR proof reading with human approval, and Marathi/Hindi/English pages.",
      "FastAPI foundation: RFC 9457 errors, RBAC, session-bound JWT rotation, TOTP, passkeys, swappable PostgreSQL/MongoDB/Redis/S3 storage, and 300+ CI tests.",
    ],
    tags: ["Python", "FastAPI", "NestJS", "TypeScript", "PostgreSQL", "Redis", "Docker"],
    projectIds: ["senderrr", "panchayat-tax", "fast-api-boilerplate"],
  },
  {
    id: "systems-and-edge",
    period: "Present",
    title: "Polyglot storage, offline-first pilots & Rust internals",
    summary:
      "Working remotely from Ratnagiri while pushing deeper into multi-store adapters, offline-first field apps, fail-closed trading research, and storage-engine fundamentals in Rust.",
    highlights: [
      "polystore: one Frappe adapter contract routing a record across MariaDB, MongoDB, and Neo4j with depth-capped, cycle-refusing Cypher walks.",
      "tiffin: offline-first QR meal coupons for a school canteen in Flutter and Firebase, backed by emulator-tested security rules, 44 test files, and 9 ADRs.",
      "AlphaForge & NebulaDB: a 10-package uv Python trading-research pipeline with DuckDB, fail-closed gates, and 120s human plan-hash confirmation, plus a Rust document database with WAL and block compression.",
    ],
    tags: ["Python", "Frappe", "Neo4j", "DuckDB", "Flutter", "Rust"],
    projectIds: ["polystore", "tiffin", "alphaforge", "nebuladb"],
  },
];
