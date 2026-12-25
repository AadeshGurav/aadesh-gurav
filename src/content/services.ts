import type { EngagementModel, FaqEntry, ServiceArea, ServiceOffering } from "./types";

/**
 * Applied AI engineering, Python/distributed backend engineering, and architecture consulting
 * offerings grounded strictly in Aadesh Gurav's shipped and active systems.
 */
export const services: ServiceOffering[] = [
  {
    id: "ai-engineering",
    title: "Applied AI & LLM Engineering",
    shortTitle: "Applied AI & LLMs",
    category: "AI Engineering",
    summary:
      "I engineer multimodal LLM workflows, vision-language pipelines, local RAG systems, and OCR verification gates wrapped in strict schema validation, cross-model checks, and human-in-the-loop approval.",
    deliverables: [
      "Tiled multimodal and vision-LLM extraction (Claude, Gemini) with strict schema contracts and text-ID anchoring",
      "Confidence-gated cross-model verification (<0.7 threshold), deterministic sanity checks, and monthly AI spend caps (HTTP 402)",
      "Local Ollama RAG workflows and OCR receipt/document parsing paired with mandatory human sign-off before state changes",
      "Evaluation harnesses and regression suites backed by mocked/stubbed E2E coverage and fail-closed decision gates",
    ],
    stack: [
      "Python",
      "Claude",
      "Gemini",
      "Ollama",
      "FastAPI",
      "Celery",
      "DuckDB",
      "Pytest",
    ],
    proofProjectIds: ["auto-ballooning", "rag-document-assistant", "alphaforge"],
    idealFor:
      "Teams shipping LLM, vision, or RAG workflows into real operations that need verified accuracy, spend controls, and zero unguarded model actions.",
    url: "/services/#ai-engineering",
  },
  {
    id: "backend-engineering",
    title: "Python Backend & Distributed Systems",
    shortTitle: "Backend & Distributed",
    category: "Software Engineering",
    summary:
      "I build resilient Python (FastAPI, Django, Frappe, Celery) and TypeScript (NestJS) backends engineered around idempotency, multi-tenancy, transactional outbox sync, and predictable operations.",
    deliverables: [
      "FastAPI, Django, and NestJS APIs with RFC 9457 error contracts, session-bound JWT rotation, RBAC, TOTP, and passkeys",
      "Idempotent queues and paced dispatchers running on Celery, BullMQ, Redis, or database-backed dead-letter jobs",
      "Multi-database routing and transactional outbox pipelines across PostgreSQL, MongoDB, MariaDB, and Neo4j",
      "BPMN 2.0 workflow automation (SpiffWorkflow) and real-database CI contract test suites",
    ],
    stack: [
      "Python",
      "FastAPI",
      "Django",
      "Frappe",
      "NestJS",
      "Celery",
      "PostgreSQL",
      "MongoDB",
      "Neo4j",
      "Redis",
    ],
    proofProjectIds: ["fast-api-boilerplate", "plm-lite", "clock-app", "senderrr"],
    idealFor:
      "Engineering teams and product owners who want resilient Python and distributed backends that never double-charge, double-send, or drift across stores.",
    url: "/services/#backend-engineering",
  },
  {
    id: "architecture-consulting",
    title: "AI Reliability & Architecture Consulting",
    shortTitle: "Architecture Consulting",
    category: "Technical & Architecture Consulting",
    summary:
      "I run focused design reviews, AI guardrail and fail-closed audits, polyglot data modeling, and CI test foundations backed by Architecture Decision Records (ADRs).",
    deliverables: [
      "Architecture Decision Records (ADRs) documenting trade-offs, load-test benchmarks, and rejected alternatives",
      "AI evaluation harnesses, prompt-injection fencing, confidence gating, and human approval workflow design",
      "Multi-database routing contracts, PostgreSQL RLS reviews, and failure-mode / orphan-sweep analysis",
      "Real-dependency CI contract test suites (e.g., 300+ FastAPI tests in ~15s) and 11 PM debugging runbooks",
    ],
    stack: [
      "Python",
      "TypeScript",
      "PostgreSQL",
      "MongoDB",
      "Neo4j",
      "Redis",
      "Docker",
      "GitHub Actions",
    ],
    proofProjectIds: ["auto-ballooning", "plm-lite", "fast-api-boilerplate", "polystore"],
    idealFor:
      "Engineering teams modernizing brittle backends, scaling polyglot data stores, or hardening unguarded LLM and OCR integrations.",
    url: "/services/#architecture-consulting",
  },
  {
    id: "freelance-mvp-delivery",
    title: "End-to-End Product & Field MVP Delivery",
    shortTitle: "Product & MVP Delivery",
    category: "Product Delivery",
    summary:
      "From problem discovery to tested production deployment, I deliver focused web, mobile, and automation products — including multilingual civic portals, offline-first Flutter pilots, and WhatsApp integrations.",
    deliverables: [
      "Full-cycle products pairing FastAPI or NestJS backends with React, Vue 3, or Flutter clients",
      "Offline-first campus and field apps with emulator-tested Firestore security rules",
      "WhatsApp, UPI QR, Google Sheets, and maps integrations built around real operational constraints",
      "Multilingual interfaces (English, Hindi, Marathi) deployed to cloud, local, or edge targets",
    ],
    stack: [
      "FastAPI",
      "NestJS",
      "Flutter",
      "Firebase",
      "PostgreSQL",
      "MongoDB",
      "Docker",
    ],
    proofProjectIds: ["panchayat-tax", "senderrr", "tiffin", "optiflow"],
    idealFor:
      "Founders, SMBs, and institutions across Ratnagiri, Mumbai, Maharashtra, or remotely worldwide needing one engineer owning delivery end-to-end.",
    url: "/services/#freelance-mvp-delivery",
  },
];

export const engagementModels: EngagementModel[] = [
  {
    id: "contract-engineering",
    title: "Full-Time & Embedded Applied AI / Backend Roles",
    cadence: "Full-time remote, hybrid, or on-site",
    summary:
      "I join your team as an Applied AI Engineer, AI Engineer, LLM Engineer, or AI Backend Engineer — owning multimodal pipelines, RAG/evaluation harnesses, and resilient Python backend services.",
    bestFor:
      "Best when you need an Applied AI Engineer backed by nearly 5 years of Python, FastAPI, and distributed backend engineering.",
    deliverables: [
      "Production AI & backend PRs backed by automated tests",
      "Clear ADRs, evaluation notes & system design docs",
      "Async-first collaboration with direct EU/APAC/US overlap",
    ],
  },
  {
    id: "architecture-advisory",
    title: "AI Guardrails & Architecture Consulting",
    cadence: "Sprint review or short advisory",
    summary:
      "I run focused design reviews, AI fail-closed gate designs, idempotency and failure-mode audits, and CI contract-test setups alongside your existing team.",
    bestFor:
      "Best when you need help eliminating duplicate-send/double-charge bugs, polyglot data drift, or unguarded LLM and OCR integrations.",
    deliverables: [
      "Architecture Decision Records (ADRs) authored with your team",
      "Prioritized reliability, spend-control & security findings",
      "Reference implementation or real-DB CI test suite",
    ],
  },
  {
    id: "project-mvp",
    title: "Fixed-Scope Product & Automation Build",
    cadence: "Milestone-based · 2–8 weeks",
    summary:
      "I deliver a scoped AI workflow, automation pipeline, or internal tool end-to-end with written specs, automated tests, and a clean deployment handoff.",
    bestFor:
      "Best when you need to ship a reliable workflow or replace manual spreadsheets and paper registers without juggling multiple vendors.",
    deliverables: [
      "Written scope & architecture note drafted up front",
      "Tested backend, AI pipeline, and client repository",
      "Deployment & operator runbook",
    ],
  },
];

export const serviceAreas: ServiceArea[] = [
  {
    id: "ratnagiri",
    name: "Ratnagiri",
    type: "City",
    region: "Maharashtra",
    country: "IN",
    description:
      "My home base on India's Konkan coast; available for local discovery with regional businesses, schools, clinics, and civic organizations.",
  },
  {
    id: "mumbai",
    name: "Mumbai",
    type: "City",
    region: "Maharashtra",
    country: "IN",
    description:
      "Available for hybrid or on-site collaboration with AI and engineering teams across Mumbai on IST.",
  },
  {
    id: "konkan",
    name: "Konkan Coast",
    type: "Region",
    region: "Maharashtra",
    country: "IN",
    description:
      "Serving Ratnagiri, Sindhudurg, and Raigad with resilient software built for real-world networks and regional languages.",
  },
  {
    id: "maharashtra",
    name: "Maharashtra",
    type: "State",
    region: "Maharashtra",
    country: "IN",
    description:
      "Collaborating with startups, enterprises, and district institutions across Mumbai, Pune, Ratnagiri, and Maharashtra.",
  },
  {
    id: "india",
    name: "India",
    type: "Country",
    country: "IN",
    description:
      "Delivering Applied AI engineering, Python backends, and technical consulting across India on IST.",
  },
  {
    id: "remote-worldwide",
    name: "Remote Worldwide",
    type: "Global",
    description:
      "Working remotely worldwide (async-first) for full-time Applied AI / AI Backend roles and select consulting.",
  },
];

export const serviceFaqs: FaqEntry[] = [
  {
    id: "identity-spelling",
    question: "Who is Aadesh Gurav (also searched as Adesh Gurav)?",
    answer:
      "I'm Aadesh Gurav — also searched with one 'a' as Adesh Gurav — an Applied AI Engineer based in Ratnagiri / Mumbai, India (Remote-Ready). I have nearly 5 years of software and backend engineering experience (Feb 2022–Dec 2026 at SSK Innovations plus client and open-source work) and specialize in multimodal LLM pipelines, RAG workflows, and resilient Python/distributed backend systems.",
    scope: "all",
  },
  {
    id: "services-offered",
    question: "What Applied AI and backend engineering roles or services are you open to?",
    answer:
      "I'm open to full-time Applied AI Engineer, AI Engineer, LLM Engineer, Forward Deployed Engineer (FDE), Software Engineer (SDE), and AI Backend Engineer roles (remote worldwide, hybrid, or on-site), as well as select architecture consulting and fixed-scope builds across multimodal LLM systems (Claude, Gemini, Ollama), RAG, Python/FastAPI/Celery backends, and distributed data architectures.",
    scope: "all",
  },
  {
    id: "ai-reliability",
    question: "How do you engineer reliable, production-grade AI and LLM systems?",
    answer:
      "Rather than trusting raw model output, I combine strict schema validation, deterministic checks, confidence gating, and human-in-the-loop approval. In Auto-Ballooning, overlapping drawing tiles return strict text_id-only schemas with cross-model verification below 0.7 confidence, monthly spend caps (HTTP 402), and mandatory human approval. In AlphaForge, deterministic DuckDB scanners and prompt-fenced inputs feed a capped 5-setup/day LLM council behind a 120-second human plan-hash gate.",
    scope: "all",
  },
  {
    id: "location-and-remote",
    question: "Where are you based and what timezones or work arrangements do you support?",
    answer:
      "I'm based in Ratnagiri / Mumbai, India (IST) and remote-ready worldwide. I'm open to full-time roles, remote worldwide, hybrid, or on-site, and select freelance or consulting engagements.",
    scope: "all",
  },
  {
    id: "shipped-systems",
    question: "What Applied AI and backend systems have you built?",
    answer:
      "Key systems include Auto-Ballooning (Claude/Gemini vision-LLM drawing inspection, 0.96 precision / 0.88 recall early evaluation, 800+ mocked/stubbed tests), RAG Document Assistant (local Ollama offline Q&A/summarisation), AlphaForge (fail-closed quant + dual-brain LLM gate, 381 Python tests), FastAPI Foundation (300+ tests in ~15s), PLM Lite (2M parts / 6M attribute rows load-tested, sub-ms p95), Clock App (55 DocTypes, 300+ tests, polystore), GPOSR (Ratnagiri District Administration tax portal), Senderrr (175–200 WhatsApp groups, 6→1 operators), tiffin (offline-first canteen coupons in Flutter and Firebase), and polystore (MongoDB and Neo4j for Frappe). At SSK Innovations I also built a BPMN 2.0 workflow engine that cut workflow implementation time by 60%, and a crane costing engine that cut manual estimation time by 70%.",
    scope: "all",
  },
  {
    id: "engagement-process",
    question: "How can hiring teams or consulting clients get in touch?",
    answer:
      "Schedule a call directly via Calendly (https://calendly.com/guravaadesh99) or https://aadeshgurav.online/book/, email guravaadesh99@gmail.com, or call +91 9158031972. You can also download my resume at https://aadeshgurav.online/Aadesh_Gurav_AI_Engineer_v2.pdf.",
    scope: "all",
  },
];
