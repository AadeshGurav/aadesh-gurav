import type { TimelineEntry } from "./types";

/**
 * Chronological engineering timeline grounded in shipped and active systems.
 */
export const timeline: TimelineEntry[] = [
  {
    id: "termux-roots",
    period: "2019",
    title: "Termux roots — Android phones as Unix boxes",
    summary:
      "Started making Android phones do things they weren't designed for, publishing an open-source Termux tutorial series on GitHub. That resource-constrained systems habit stuck — years later, an Android handset was lined up to host a client's production gateway.",
    highlights: [
      "Published an open-source Termux tutorial series for running Unix and shell workflows on Android.",
      "Built the resource-constrained systems mindset behind pocket-sized deployment targets.",
    ],
    tags: ["Android", "Termux", "Shell"],
    projectIds: ["termux"],
  },
  {
    id: "production-platforms",
    period: "2025",
    title: "Civic platforms, automation & reusable backends",
    summary:
      "Delivered resilient production systems across civic tax administration, high-volume WhatsApp dispatch, reusable FastAPI architecture, and Rust storage internals.",
    highlights: [
      "GPOSR (Gram Panchayat Tax Portal): Ratnagiri District Administration property and water tax platform serving thousands of registered citizens with per-village Google Sheets ledgers and OCR + human approval.",
      "Senderrr: paced OpenWA and BullMQ WhatsApp dispatcher across 175–200 groups, cutting operators from 6 to 1 (83% labor reduction) with zero account suspensions.",
      "FastAPI Foundation: RFC 9457 errors, RBAC, session-bound JWT rotation, TOTP, passkeys, swappable PostgreSQL/MongoDB/Redis/S3 storage, and 300+ tests in ~15s.",
      "NebulaDB: experimental Rust document database with write-ahead log (WAL), compressed block storage, and CLI/HTTP/gRPC front ends.",
    ],
    tags: ["Python", "FastAPI", "NestJS", "TypeScript", "PostgreSQL", "Redis", "Rust", "Docker"],
    projectIds: ["panchayat-tax", "senderrr", "fast-api-boilerplate", "nebuladb"],
  },
  {
    id: "applied-ai-and-distributed",
    period: "2026–Present",
    title: "Local AI and offline apps",
    summary:
      "Building document search that runs offline, testing a paper trading prototype and piloting QR coupons for a school canteen.",
    highlights: [
      "RAG Document Assistant: local Ollama retrieval-augmented Q&A and summarisation workflow running completely offline.",
      "AlphaForge: fail-closed quant + dual-brain LLM decision gate (Ollama + Claude capped at 5 setups/day) with 381 Python tests and 120s human plan-hash confirmation.",
    ],
    tags: ["Claude", "Ollama", "Python", "DuckDB", "Flutter", "Firebase"],
    projectIds: ["rag-document-assistant", "alphaforge", "tiffin"],
  },
];
