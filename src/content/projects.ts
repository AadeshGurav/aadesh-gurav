import type { Project } from "./types";

/**
 * The full project list. Toggle `show` to feature/hide a project; `order`
 * controls display order (lower = first). New entries default to
 * `show: false` until real content is written for them — see README.md.
 */
export const projects: Project[] = [
  {
    id: "ssk-auto-ballooning",
    name: "SSK Auto-Ballooning",
    category: "applied-ai",
    deploymentLabel: "In-house Product",
    description:
      "Multimodal engineering-drawing inspection pipeline that parses PDFs, scans, DXF, and DWG files into tiled vision-LLM prompts, enforces strict schema-only text references, and routes low-confidence items through cross-model verification and mandatory human review.",
    longDescription:
      "Built at SSK Innovations with Python, FastAPI, Celery, PostgreSQL, Redis, and MinIO. Multi-format ingestion handles PDF, raster scans via Tesseract OCR, DXF via ezdxf, and DWG-to-DXF via ezdwg. Overlapping 1536px/1024px tiles use a strict TILE_SCHEMA with text_id-only outputs so coordinates stay anchored to verified extraction, paired with pattern-signature memory recall, secondary Gemini/Claude cross-verification below 0.7 confidence, deterministic sanity checks, mandatory human approval and audit trails, and monthly AI spend caps (HTTP 402 gate). Also supports DXF dimension cross-checks, revision comparisons, CMM .xlsx imports with ISO 2768-1 OK / Not OK verdicts, and AS9102 / PPAP / customer Excel exports. Early evaluation on 4 hand-ballooned customer drawings measured 0.96 precision / 0.88 recall (not a production benchmark), alongside 800+ automated tests (874 Python + 308 Playwright E2E with mocked/stubbed gateways and APIs).",
    stack: [
      "Python",
      "FastAPI",
      "Celery",
      "PostgreSQL",
      "Redis",
      "MinIO",
      "Claude",
      "Gemini",
    ],
    metrics: [
      "0.96 precision / 0.88 recall (early evaluation)",
      "800+ automated tests (mocked/stubbed)",
    ],
    repoUrl: "",
    private: true,
    caseStudyUrl: "/projects/ssk-auto-ballooning/",
    show: true,
    order: 1,
    media: { kind: "gradient", value: "185", alt: "SSK Auto-Ballooning preview" },
  },
  {
    id: "rag-document-assistant",
    name: "RAG Document Assistant",
    category: "applied-ai",
    deploymentLabel: "Personal Project",
    description:
      "Local Retrieval-Augmented Generation pipeline powered by Ollama for private document question-answering and summarisation with zero cloud dependency.",
    longDescription:
      "Local Ollama-based document Q&A and summarisation workflow designed to keep document ingestion, retrieval, and answer generation completely offline without external LLM API calls.",
    stack: ["Python", "Ollama", "RAG", "LLM Integration"],
    repoUrl: "",
    private: true,
    show: true,
    order: 2,
    media: { kind: "gradient", value: "215", alt: "RAG Document Assistant preview" },
  },
  {
    id: "alphaforge",
    name: "AlphaForge",
    category: "applied-ai",
    deploymentLabel: "Prototype",
    description:
      "AI-assisted day-trading research and fail-closed risk-gating system where deterministic quant scanners evaluate setups, a constrained dual-brain LLM council critiques them, and a human confirms every plan hash.",
    longDescription:
      "A 10-member uv Python workspace enforcing no look-ahead and UTC-everywhere invariants. Deterministic quant scanners, a DuckDB market/news store, OSINT shock scoring, and local FinBERT/NFKC untrusted-text fencing feed a constrained dual-brain review council (local Ollama / free cascade plus claude -p capped at 5 setups/day, fail-closed on quota). A fail-closed risk gate requires single-use 120s human plan-hash confirmation (YES <TICKER> <HASH_6>), remaining strictly on paper trading until clearing a 150-trade statistical graduation gate. Backed by 381 Python tests and 35 resolved defect fixes (IF-01–IF-35).",
    stack: ["Python", "DuckDB", "uv", "Claude", "Ollama", "Pytest"],
    metrics: [
      "10 workspace members",
      "381 Python tests",
      "35 defect fixes (IF-01–IF-35)",
    ],
    repoUrl: "",
    private: true,
    show: true,
    order: 3,
    status: "wip",
    media: { kind: "gradient", value: "120", alt: "AlphaForge preview" },
  },
  {
    id: "fast-api-boilerplate",
    name: "FastAPI Foundation",
    category: "backend-distributed",
    deploymentLabel: "Open Source",
    description:
      "The backend I start every service from, built once and tested hard. Every request passes a middleware stack: body limit, CSRF, timeout, rate limit, idempotency, RBAC, and errors as RFC 9457 problem details. Sessions are bound JWTs with refresh rotation and theft detection, plus TOTP and passkeys.",
    longDescription:
      "Storage sits behind interfaces, so MongoDB or PostgreSQL, Redis or memory, local disk or S3 swap by configuration. Background jobs live in the database with retries and a dead-letter view, so there is no broker to run. More than 300 tests run in about 15 seconds, and a real-DB contract suite proves identical behaviour on MongoDB, PostgreSQL, and Redis in CI.",
    stack: ["Python", "FastAPI", "PostgreSQL", "MongoDB", "Redis", "S3"],
    metrics: ["300+ tests in ~15s", "Real-DB CI contract suite"],
    repoUrl: "https://github.com/AadeshGurav/Fast-API-Boiler-Plate",
    show: true,
    order: 4,
    media: { kind: "gradient", value: "165", alt: "FastAPI Foundation preview" },
  },
  {
    id: "plm-lite",
    name: "PLM Lite",
    category: "backend-distributed",
    deploymentLabel: "In-house Product",
    description:
      "Metadata-driven Product Lifecycle Management backend handling parts, revisions, multi-level BOMs, and BPMN 2.0 change approvals across PostgreSQL, MongoDB, and Neo4j.",
    longDescription:
      "Built with Python, FastAPI, React, SpiffWorkflow, and bpmn-js for ECR/ECO/ECN approval flows. Uses PostgreSQL row-level security (RLS) alongside a transactional outbox syncing MongoDB search projections and Neo4j graph views. ADR-0021 load-test benchmarks verified 2M parts / 6M attribute rows with sub-ms p95 list and lookup queries while planning capacity toward 100M records.",
    stack: [
      "Python",
      "FastAPI",
      "React",
      "PostgreSQL",
      "MongoDB",
      "Neo4j",
      "SpiffWorkflow",
    ],
    metrics: [
      "2M parts / 6M attribute rows (load-tested)",
      "Sub-ms p95 list & lookup queries",
    ],
    repoUrl: "",
    private: true,
    show: true,
    order: 5,
    media: { kind: "gradient", value: "245", alt: "PLM Lite preview" },
  },
  {
    id: "clock-app",
    name: "Clock App",
    category: "backend-distributed",
    deploymentLabel: "In-house Product",
    description:
      "Multi-tenant enterprise operations platform built on Frappe and Vue 3 across 55 DocTypes, routing records simultaneously across MariaDB, MongoDB, and Neo4j.",
    longDescription:
      "Backed by 300+ automated tests and powered by the open-source polystore adapter (github.com/AadeshGurav/polystore) so relational rows in MariaDB, flexible documents in MongoDB, and graph edges in Neo4j stay synchronized behind a single contract.",
    stack: ["Python", "Frappe", "Vue 3", "MariaDB", "MongoDB", "Neo4j"],
    metrics: ["55 DocTypes", "300+ automated tests"],
    repoUrl: "",
    private: true,
    show: true,
    order: 6,
    media: { kind: "gradient", value: "285", alt: "Clock App preview" },
  },
  {
    id: "panchayat-tax",
    name: "GPOSR — Gram Panchayat Tax Portal",
    category: "backend-distributed",
    deploymentLabel: "Government Partnership",
    description:
      "Property and water tax digitization platform for Ratnagiri District Administration serving thousands of registered citizens with UPI QR payments, OCR receipt reading, and mandatory human approval.",
    longDescription:
      "FastAPI with Jinja pages localized in Marathi, Hindi, and English. Each village maintains its ledger in its own Google Sheet wrapped by the backend with caching, retries, and a heartbeat. Citizens upload UPI payment screenshots; OCR reads the proof and a human reviewer must approve before anything is marked paid. Four admin roles (super, village, taluka, district), PBKDF2 passwords, signed sessions, rate limits, and a council registry adding villages without redeployment.",
    stack: ["Python", "FastAPI", "Google Sheets API", "OCR", "Docker"],
    metrics: [
      "Ratnagiri District Administration",
      "Thousands of registered citizens",
    ],
    repoUrl: "",
    private: true,
    liveUrl: "https://gposr.in",
    show: true,
    order: 7,
    media: { kind: "gradient", value: "45", alt: "GPOSR Gram Panchayat Tax Portal preview" },
  },
  {
    id: "senderrr",
    name: "Senderrr",
    category: "backend-distributed",
    deploymentLabel: "Client Deployment",
    description:
      "WhatsApp broadcasting for a client publishing news and ads to 150 groups, cutting manual operators from 6 to 1 (83% labor reduction) with zero account suspensions.",
    longDescription:
      "NestJS and TypeScript on the open-source OpenWA engine, with TypeORM entities for tasks, attempts and worker sessions, eight migrations, and BullMQ queues with a guarded Bull Board. A scraper feeds a scheduler, and a dispatcher paces every send with jitter, quiet hours, rate limiting, and idempotency keys so retries never send twice. 17 spec files run in CI, with one deployment switch supporting cloud, local, or a single Android phone.",
    stack: [
      "NestJS",
      "TypeScript",
      "PostgreSQL",
      "Redis",
      "BullMQ",
      "Puppeteer",
      "React",
    ],
    metrics: [
      "150 WhatsApp groups",
      "6 → 1 operators (83% labor reduction)",
      "Zero account suspensions",
    ],
    repoUrl: "https://github.com/AadeshGurav/Senderrr",
    show: true,
    order: 8,
    media: { kind: "gradient", value: "200", alt: "Senderrr preview" },
  },
  {
    id: "tiffin",
    name: "tiffin",
    category: "open-source-experimental",
    deploymentLabel: "Single-Campus Pilot",
    description:
      "Meal coupons for a school canteen that still ran on a paper register, built for a single-campus pilot. Each phone scans QR coupons offline and syncs to Firestore when the network returns. Security rules, not app code, decide what an admin, a counter or a scanner may do, and the rules have their own emulator tests.",
    longDescription:
      "Flutter with Firebase, 44 test files, and nine architecture decision records that keep the alternatives I rejected. A parity test fails the build if any English, Hindi or Marathi string is missing.",
    stack: ["Flutter", "Dart", "Firebase", "Firestore"],
    metrics: ["44 test files", "9 ADRs", "EN/HI/MR parity test"],
    repoUrl: "https://github.com/AadeshGurav/tiffin",
    show: true,
    order: 9,
    status: "wip",
    media: { kind: "gradient", value: "45", alt: "tiffin coupon system preview" },
  },
  {
    id: "polystore",
    name: "polystore",
    category: "open-source-experimental",
    deploymentLabel: "Open Source",
    description:
      "One Frappe record stored three ways: the row in MariaDB, its flexible fields as a MongoDB document, and its links as Neo4j edges, all behind one adapter contract. Routing is configuration, every Cypher query lives in one module, and graph walks are depth-capped and refuse cycles by naming the path.",
    longDescription:
      "There is no transaction across three engines, and the README says so. The row is written first, a failed secondary write raises a named error, and a sweep reports orphans. crm-forge, a CRM built on it, adds an idempotent, paginated /v1 API and hierarchy-based record visibility.",
    stack: ["Python", "Frappe", "MariaDB", "MongoDB", "Neo4j"],
    repoUrl: "https://github.com/AadeshGurav/polystore",
    show: true,
    order: 10,
    media: { kind: "gradient", value: "140", alt: "polystore adapter routing preview" },
  },
  {
    id: "nebuladb",
    name: "NebulaDB",
    category: "open-source-experimental",
    deploymentLabel: "Experimental",
    description:
      "A document database in Rust, started to learn what happens under the databases I use every day: a write-ahead log, block storage with compression, and CLI, HTTP and gRPC front ends.",
    stack: ["Rust"],
    repoUrl: "https://github.com/AadeshGurav/NebulaDB",
    show: true,
    order: 11,
    status: "wip",
    media: { kind: "gradient", value: "20", alt: "NebulaDB storage engine preview" },
  },
  {
    id: "optiflow",
    name: "OptiFlow",
    category: "open-source-experimental",
    deploymentLabel: "Client Deployment",
    description:
      "A 2024 clinic appointment and patient manager: Flutter with FastAPI and MongoDB, with WhatsApp and maps integrations.",
    stack: ["Python", "FastAPI", "MongoDB", "Dart"],
    repoUrl: "https://github.com/AadeshGurav/OptiFlow",
    show: false,
    order: 12,
    media: { kind: "gradient", value: "340", alt: "OptiFlow preview" },
  },
  {
    id: "jarvis",
    name: "JARVIS",
    category: "open-source-experimental",
    deploymentLabel: "Experimental",
    description:
      "A design for an AI operating system that boots as PID 1 on Alpine Linux, with seven agents. Early code and a draft PRD.",
    stack: ["Python", "Rust", "Alpine Linux"],
    repoUrl: "https://github.com/AadeshGurav/JARVIS",
    show: false,
    order: 13,
    status: "wip",
    media: { kind: "gradient", value: "265", alt: "JARVIS preview" },
  },
  {
    id: "termux",
    name: "Termux",
    category: "open-source-experimental",
    deploymentLabel: "Open Source",
    description: "A tutorial series on using Termux on Android.",
    stack: ["Shell"],
    repoUrl: "https://github.com/AadeshGurav/Termux",
    show: false,
    order: 14,
    media: { kind: "gradient", value: "120", alt: "Termux tutorial preview" },
  },
];
