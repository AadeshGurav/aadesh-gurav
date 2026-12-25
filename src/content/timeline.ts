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
    id: "ssk-foundations",
    period: "2022–2026",
    title: "SSK Innovations — Workflow engines & industrial backends",
    summary:
      "Software Engineer at SSK Innovations (on-site and remote, Feb 2022 – Dec 2026), shipping enterprise workflow automation, CAE/CAD middleware, and costing engines, alongside client work like OptiFlow.",
    highlights: [
      "BPMN 2.0 workflow engine (SpiffWorkflow): cut workflow implementation time by 60% with deterministic execution and Win32/FastAPI IPC.",
      "Matplus GmbH CAE/CAD middleware: integrated Simufact and Abaqus simulation workflows into enterprise backends.",
      "Sparkline Equipments Industrial Crane Costing Engine: reduced manual estimation time by 70% with parametric engineering calculations.",
      "OptiFlow (2024): clinic appointment and patient manager pairing Flutter with FastAPI, MongoDB, WhatsApp, and maps.",
    ],
    tags: ["Python", "FastAPI", "SpiffWorkflow", "BPMN 2.0", "MongoDB", "Flutter"],
    projectIds: ["optiflow"],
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
    title: "Applied AI, multimodal pipelines & distributed platforms",
    summary:
      "Combining nearly five years of Python and distributed backend architecture with production Applied AI engineering — vision-LLM inspection, local RAG, fail-closed trading gates, and high-scale data platforms.",
    highlights: [
      "Auto-Ballooning: tiled Claude/Gemini vision-LLM engineering-drawing pipeline achieving 0.96 precision / 0.88 recall (early evaluation on 4 hand-ballooned customer drawings) and 800+ automated tests (mocked/stubbed).",
      "RAG Document Assistant: local Ollama retrieval-augmented Q&A and summarisation workflow running completely offline.",
      "AlphaForge: fail-closed quant + dual-brain LLM decision gate (Ollama + Claude capped at 5 setups/day) with 381 Python tests and 120s human plan-hash confirmation.",
      "PLM Lite & Clock App: PLM Lite load-tested at 2M parts / 6M attribute rows with sub-ms p95 queries; Clock App spanning 55 DocTypes, 300+ tests, and polystore routing across MariaDB, MongoDB, and Neo4j; plus Tiffin single-campus pilot.",
    ],
    tags: ["Claude", "Gemini", "Ollama", "Python", "FastAPI", "Celery", "PostgreSQL", "DuckDB", "Neo4j"],
    projectIds: [
      "auto-ballooning",
      "rag-document-assistant",
      "alphaforge",
      "plm-lite",
      "clock-app",
      "polystore",
      "tiffin",
    ],
  },
];
