import type { EngagementModel, FaqEntry, ServiceArea, ServiceOffering } from "./types";

/**
 * Software engineering, AI systems, freelance delivery, and architecture consulting
 * offerings grounded strictly in Aadesh Gurav's shipped and active systems.
 */
export const services: ServiceOffering[] = [
  {
    id: "backend-engineering",
    title: "Backend & Software Engineering",
    shortTitle: "Backend & Systems",
    category: "Software Engineering",
    summary:
      "I build production APIs, background job pipelines, authentication, and multi-database backends engineered around idempotency, clear error contracts, and predictable operations.",
    deliverables: [
      "My FastAPI, Django, and NestJS services ship with REST and webhook contracts built to survive retries",
      "Idempotent task queues and rate-limited dispatchers I run on BullMQ, Redis, or DB-backed dead-letter jobs",
      "Session-bound JWT rotation, RBAC, TOTP, passkeys, and RFC 9457 error responses",
      "Cross-engine storage adapters, plus Rust or Flutter components when the workload calls for them",
    ],
    stack: ["Python", "FastAPI", "Django", "NestJS", "TypeScript", "PostgreSQL", "MongoDB", "Redis", "Rust", "Flutter"],
    proofProjectIds: ["fast-api-boilerplate", "senderrr", "polystore"],
    idealFor: "Teams and product owners who want me to build reliable backend services that never double-charge or double-send.",
    url: "/services/#backend-engineering",
  },
  {
    id: "ai-engineering",
    title: "AI Engineering & Applied LLM Systems",
    shortTitle: "AI & LLM Systems",
    category: "AI Engineering",
    summary:
      "I design applied Claude and OpenAI integrations, OCR document pipelines, and multi-agent systems wrapped in deterministic validation and explicit human approval gates.",
    deliverables: [
      "Claude and OpenAI workflows where I wrap untrusted inputs and enforce fail-closed checks on every output",
      "OCR receipt and document parsing pipelines I pair with mandatory human verification before state changes",
      "Deterministic evaluation harnesses, regression test suites, and capped daily model-review budgets",
      "Structured research pipelines (DuckDB, Python uv workspaces) backed by circuit-breaker data routing",
    ],
    stack: ["Python", "Claude API", "OpenAI API", "OCR", "DuckDB", "FastAPI", "pytest"],
    proofProjectIds: ["alphaforge", "panchayat-tax", "jarvis"],
    idealFor: "Organizations bringing LLMs or OCR into live operations that want safeguards so unverified model output never acts alone.",
    url: "/services/#ai-engineering",
  },
  {
    id: "freelance-mvp-delivery",
    title: "Freelance Software & MVP Delivery",
    shortTitle: "Freelance & MVPs",
    category: "Freelance & Product Delivery",
    summary:
      "If you need a product taken from problem discovery to tested production deployment, I handle the full build — including offline-first mobile apps, WhatsApp/API automation, and multilingual portals.",
    deliverables: [
      "Full-cycle MVPs where I pair FastAPI or NestJS backends with Flutter or React clients",
      "Offline-first field and campus workflows with Firestore security rules I test against local emulators",
      "WhatsApp, UPI QR, Google Sheets, and maps integrations I build around day-to-day operations",
      "Multilingual interfaces (English, Hindi, Marathi) deployed to cloud, local, or edge hardware",
    ],
    stack: ["FastAPI", "NestJS", "Flutter", "Firebase", "PostgreSQL", "MongoDB", "Docker"],
    proofProjectIds: ["senderrr", "tiffin", "optiflow", "panchayat-tax"],
    idealFor: "Founders, SMBs, clinics, schools, and local institutions across Ratnagiri, Maharashtra, or remotely who need one engineer owning the build end-to-end.",
    url: "/services/#freelance-mvp-delivery",
  },
  {
    id: "architecture-consulting",
    title: "Software & Architecture Consulting",
    shortTitle: "Architecture Consulting",
    category: "Technical & Architecture Consulting",
    summary:
      "I provide hands-on technical leadership for system design, data modeling, idempotency audits, test foundations, and documentation that keeps your team moving without bottlenecks.",
    deliverables: [
      "Architecture Decision Records (ADRs) where I document trade-offs and the alternatives I rejected",
      "Multi-database routing contracts and failure-mode / orphan-sweep analysis across SQL, document, and graph stores",
      "Contract and integration test suites I wire to real databases in CI (e.g., 300+ tests in ~15s)",
      "Production runbooks, security-rule test harnesses, and onboarding docs I write for 11 PM debugging",
    ],
    stack: ["Python", "TypeScript", "PostgreSQL", "MongoDB", "Redis", "Neo4j", "Docker", "GitHub Actions"],
    proofProjectIds: ["fast-api-boilerplate", "polystore", "tiffin"],
    idealFor: "Engineering teams who want my help modernizing brittle backends, untangling data stores, or hardening CI/CD.",
    url: "/services/#architecture-consulting",
  },
];

export const engagementModels: EngagementModel[] = [
  {
    id: "project-mvp",
    title: "Fixed-Scope Freelance & MVP Build",
    cadence: "Milestone-based · 2–8 weeks",
    summary:
      "I deliver a scoped product, automation pipeline, or internal tool end-to-end with written specs, automated tests, and a clean deployment handoff.",
    bestFor: "Best when you need to ship a new workflow or replace paper registers and spreadsheets without juggling multiple vendors.",
    deliverables: ["Written scope & architecture note I draft up front", "Tested backend and client repository", "Deployment & operator runbook"],
  },
  {
    id: "architecture-advisory",
    title: "Architecture & Reliability Consulting",
    cadence: "Sprint review or short advisory",
    summary:
      "I run focused design reviews, idempotency and failure-mode audits, AI safety-gate designs, and CI contract-test setups alongside your existing team.",
    bestFor: "Best when you need help fixing duplicate-send or double-charge bugs, multi-DB complexity, or unguarded LLM and OCR integrations.",
    deliverables: ["Architecture Decision Records (ADRs) I author with your team", "Prioritized reliability & security findings", "Reference implementation or CI test suite"],
  },
  {
    id: "contract-engineering",
    title: "Dedicated Remote Engineering",
    cadence: "Part-time or full-time · IST (UTC+5:30)",
    summary:
      "I join your team as an embedded backend or AI engineer, working asynchronously across time zones or with direct overlap in India, Europe, and APAC.",
    bestFor: "Best when you need sustained Python (FastAPI, Django), NestJS, or applied AI engineering capacity without a long ramp-up.",
    deliverables: ["Production PRs I back with automated tests", "Clear READMEs & system design docs", "Async status updates & handoff notes"],
  },
];

export const serviceAreas: ServiceArea[] = [
  {
    id: "ratnagiri",
    name: "Ratnagiri",
    type: "City",
    region: "Maharashtra",
    country: "IN",
    description: "My home base on India's Konkan coast; I meet in person for discovery with local businesses, schools, clinics, and civic organizations.",
  },
  {
    id: "mumbai",
    name: "Mumbai",
    type: "City",
    region: "Maharashtra",
    country: "IN",
    description: "I collaborate remotely and in person with startups, SMBs, and engineering teams across Mumbai on IST (UTC+5:30).",
  },
  {
    id: "konkan",
    name: "Konkan Coast",
    type: "Region",
    region: "Maharashtra",
    country: "IN",
    description: "I serve Ratnagiri, Sindhudurg, and Raigad with resilient software built for real-world networks and regional languages.",
  },
  {
    id: "maharashtra",
    name: "Maharashtra",
    type: "State",
    region: "Maharashtra",
    country: "IN",
    description: "I work with startups, SMBs, and district institutions across Mumbai, Pune, Ratnagiri, and regional Maharashtra.",
  },
  {
    id: "india",
    name: "India",
    type: "Country",
    country: "IN",
    description: "I deliver backend engineering, AI systems, and technical consulting across India on IST (UTC+5:30).",
  },
  {
    id: "remote-worldwide",
    name: "Remote Worldwide",
    type: "Global",
    description: "I work async-first with distributed teams worldwide while keeping direct overlap from IST.",
  },
];

export const serviceFaqs: FaqEntry[] = [
  {
    id: "identity-spelling",
    question: "Who is Aadesh Gurav (also searched as Adesh Gurav)?",
    answer:
      "I'm Aadesh Gurav — also searched with one 'a' as Adesh Gurav — a Software Engineer, AI Engineer, and Software Consultant with 4+ years of experience based in Ratnagiri, Maharashtra, India. I build resilient Python (FastAPI, Django), TypeScript (NestJS), Rust, Flutter, and applied LLM/OCR systems for local institutions and remote teams worldwide.",
    scope: "all",
  },
  {
    id: "services-offered",
    question: "What software engineering, AI, and consulting services do you offer?",
    answer:
      "I offer four core services: Backend & Software Engineering (FastAPI, Django, NestJS, PostgreSQL, Redis, Rust), AI Engineering & Applied LLM Systems (Claude/OpenAI integrations, OCR verification pipelines, fail-closed validation gates), Freelance Software & MVP Delivery (offline-first Flutter apps, WhatsApp/UPI QR automation), and Software & Architecture Consulting (ADRs, idempotency, multi-database routing, and CI test foundations).",
    scope: "all",
  },
  {
    id: "ai-reliability",
    question: "How do you build reliable AI and LLM systems for production?",
    answer:
      "Rather than trusting raw model output, I pair deterministic preprocessing with fail-closed validation gates, wrapped untrusted inputs, and explicit human sign-off. For example, AlphaForge caps my Claude reviews at five setups per day behind deterministic DuckDB scanners and a 120-second human plan-hash confirmation, while the Panchayat tax portal pairs OCR screenshot parsing with mandatory staff approval.",
    scope: "all",
  },
  {
    id: "location-and-remote",
    question: "Are you available as a freelance software engineer or consultant near Ratnagiri, Maharashtra, or remotely?",
    answer:
      "Yes — I'm based in Ratnagiri on India's Konkan coast (IST / UTC+5:30). I collaborate locally across Ratnagiri, Konkan, Mumbai, Pune, and Maharashtra, and I work remotely with teams across India and worldwide for freelance builds, consulting engagements, and remote engineering roles.",
    scope: "all",
  },
  {
    id: "shipped-systems",
    question: "What real-world systems have you built and shipped?",
    answer:
      "I've built and shipped systems including Senderrr (an idempotent 150-group WhatsApp dispatcher in NestJS and BullMQ), my FastAPI foundation (300+ tests, RBAC, passkeys, RFC 9457 errors), a Maharashtra Panchayat UPI QR tax portal with OCR and Marathi/Hindi/English pages, AlphaForge (fail-closed trading research with DuckDB and Claude), polystore (Frappe across MariaDB, MongoDB, and Neo4j), tiffin (offline-first school canteen coupons with 44 test files and 9 ADRs), OptiFlow, and NebulaDB.",
    scope: "all",
  },
  {
    id: "engagement-process",
    question: "How does a freelance or consulting engagement with you work?",
    answer:
      "Every engagement starts when you schedule a meet directly via Calendly (https://calendly.com/guravaadesh99), email me (guravaadesh99@gmail.com), or call (+91 9158031972) with a brief summary of your problem and stack. From there, I write a clear scope or Architecture Decision Record (ADR), build in testable milestones with idempotency and failure modes handled up front, and hand over automated tests, operator runbooks, and developer documentation.",
    scope: "all",
  },
];
