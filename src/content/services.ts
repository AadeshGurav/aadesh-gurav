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
      "Production APIs, background job pipelines, authentication, and multi-database backends engineered for idempotency, clear error contracts, and predictable operations.",
    deliverables: [
      "REST and webhook services in Python (FastAPI, Django) or TypeScript (NestJS)",
      "Idempotent task queues and rate-limited dispatchers (BullMQ, Redis, DB-backed dead-letter jobs)",
      "Session-bound JWT rotation, RBAC, TOTP, passkeys, and RFC 9457 error contracts",
      "Cross-engine storage adapters and Rust/Flutter components where workloads demand them",
    ],
    stack: ["Python", "FastAPI", "Django", "NestJS", "TypeScript", "PostgreSQL", "MongoDB", "Redis", "Rust", "Flutter"],
    proofProjectIds: ["fast-api-boilerplate", "senderrr", "polystore"],
    idealFor: "Teams and product owners who need reliable backend services that never double-charge or double-send.",
    url: "/services/#backend-engineering",
  },
  {
    id: "ai-engineering",
    title: "AI Engineering & Applied LLM Systems",
    shortTitle: "AI & LLM Systems",
    category: "AI Engineering",
    summary:
      "Applied Claude and OpenAI integrations, OCR document pipelines, and multi-agent architectures wrapped in deterministic validation and human approval gates.",
    deliverables: [
      "Claude and OpenAI workflows where untrusted inputs are wrapped and outputs pass fail-closed checks",
      "OCR receipt and document parsing pipelines with mandatory human verification before state changes",
      "Deterministic evaluation harnesses, regression test suites, and capped model-review budgets",
      "Structured research pipelines (DuckDB, Python uv workspaces) with circuit-breaker data routing",
    ],
    stack: ["Python", "Claude API", "OpenAI API", "OCR", "DuckDB", "FastAPI", "pytest"],
    proofProjectIds: ["alphaforge", "panchayat-tax", "jarvis"],
    idealFor: "Organizations adding LLMs or OCR to real operations without trusting unverified model output.",
    url: "/services/#ai-engineering",
  },
  {
    id: "freelance-mvp-delivery",
    title: "Freelance Software & MVP Delivery",
    shortTitle: "Freelance & MVPs",
    category: "Freelance & Product Delivery",
    summary:
      "End-to-end product engineering from problem discovery to tested production deployment — including offline-first mobile apps, WhatsApp/API automation, and multilingual portals.",
    deliverables: [
      "Full-cycle MVPs combining FastAPI or NestJS backends with Flutter or React clients",
      "Offline-first field and campus workflows with emulator-tested Firestore security rules",
      "WhatsApp, UPI QR, Google Sheets, and maps integrations built for day-to-day operations",
      "Multilingual interfaces (English, Hindi, Marathi) and flexible cloud, local, or edge deployments",
    ],
    stack: ["FastAPI", "NestJS", "Flutter", "Firebase", "PostgreSQL", "MongoDB", "Docker"],
    proofProjectIds: ["senderrr", "tiffin", "optiflow", "panchayat-tax"],
    idealFor: "Founders, SMBs, clinics, schools, and local institutions across Ratnagiri, Maharashtra, or remotely.",
    url: "/services/#freelance-mvp-delivery",
  },
  {
    id: "architecture-consulting",
    title: "Software & Architecture Consulting",
    shortTitle: "Architecture Consulting",
    category: "Technical & Architecture Consulting",
    summary:
      "Practical technical leadership for system design, data modeling, idempotency audits, test foundations, and documentation that keeps teams productive without bottlenecks.",
    deliverables: [
      "Architecture Decision Records (ADRs) documenting trade-offs and rejected alternatives",
      "Multi-database routing contracts and failure-mode / orphan-sweep analysis (SQL, document, graph)",
      "Contract and integration test suites running against real databases in CI (e.g., 300+ tests in ~15s)",
      "Production runbooks, security-rule test harnesses, and onboarding docs built for 11 PM debugging",
    ],
    stack: ["Python", "TypeScript", "PostgreSQL", "MongoDB", "Redis", "Neo4j", "Docker", "GitHub Actions"],
    proofProjectIds: ["fast-api-boilerplate", "polystore", "tiffin"],
    idealFor: "Engineering teams modernizing brittle backends, untangling data stores, or hardening CI/CD.",
    url: "/services/#architecture-consulting",
  },
];

export const engagementModels: EngagementModel[] = [
  {
    id: "project-mvp",
    title: "Fixed-Scope Freelance & MVP Build",
    cadence: "Milestone-based · 2–8 weeks",
    summary:
      "End-to-end delivery of a scoped product, automation pipeline, or internal tool with written specs, automated tests, and deployment handoff.",
    bestFor: "Businesses, civic bodies, and founders shipping a new workflow or replacing paper/spreadsheet processes.",
    deliverables: ["Written scope & architecture note", "Tested backend/client repository", "Deployment & operator runbook"],
  },
  {
    id: "architecture-advisory",
    title: "Architecture & Reliability Consulting",
    cadence: "Sprint review or short advisory",
    summary:
      "Focused design reviews, idempotency and failure-mode audits, AI safety-gate design, and CI contract-test setups for existing teams.",
    bestFor: "Teams facing duplicate-send/charge bugs, multi-DB complexity, or unguarded LLM/OCR integrations.",
    deliverables: ["Architecture Decision Records (ADRs)", "Prioritized reliability & security findings", "Reference implementation or test suite"],
  },
  {
    id: "contract-engineering",
    title: "Dedicated Remote Engineering",
    cadence: "Part-time or full-time · IST (UTC+5:30)",
    summary:
      "Embedded senior-mindset backend or AI engineer working asynchronously across time zones or with direct overlap in India, Europe, and APAC.",
    bestFor: "Product teams needing sustained Python (FastAPI/Django), NestJS, or applied AI capacity.",
    deliverables: ["Production PRs with test coverage", "Clear READMEs & system design docs", "Async status & handoff notes"],
  },
];

export const serviceAreas: ServiceArea[] = [
  {
    id: "ratnagiri",
    name: "Ratnagiri",
    type: "City",
    region: "Maharashtra",
    country: "IN",
    description: "Home base on India's Konkan coast; available for in-person discovery with local businesses, schools, clinics, and civic organizations.",
  },
  {
    id: "konkan",
    name: "Konkan Coast",
    type: "Region",
    region: "Maharashtra",
    country: "IN",
    description: "Serving Ratnagiri, Sindhudurg, and Raigad with resilient software built for real-world networks and regional languages.",
  },
  {
    id: "maharashtra",
    name: "Maharashtra",
    type: "State",
    region: "Maharashtra",
    country: "IN",
    description: "Working with startups, SMBs, and district institutions across Mumbai, Pune, Ratnagiri, and regional Maharashtra.",
  },
  {
    id: "india",
    name: "India",
    type: "Country",
    country: "IN",
    description: "Backend engineering, AI systems, and technical consulting across India on IST (UTC+5:30).",
  },
  {
    id: "remote-worldwide",
    name: "Remote Worldwide",
    type: "Global",
    description: "Async-first remote software engineering and consulting for distributed teams worldwide with IST overlap.",
  },
];

export const serviceFaqs: FaqEntry[] = [
  {
    id: "identity-spelling",
    question: "Who is Aadesh Gurav (also searched as Adesh Gurav)?",
    answer:
      "Aadesh Gurav — frequently searched with one 'a' as Adesh Gurav — is a Software Engineer, AI Engineer, and Software Consultant with 4+ years of experience based in Ratnagiri, Maharashtra, India. He builds resilient Python (FastAPI, Django), TypeScript (NestJS), Rust, Flutter, and applied LLM/OCR systems for local institutions and remote teams worldwide.",
    scope: "all",
  },
  {
    id: "services-offered",
    question: "What software engineering, AI, and consulting services does Aadesh Gurav offer?",
    answer:
      "Aadesh Gurav offers four core services: Backend & Software Engineering (FastAPI, Django, NestJS, PostgreSQL, Redis, Rust), AI Engineering & Applied LLM Systems (Claude/OpenAI integrations, OCR verification pipelines, fail-closed validation gates), Freelance Software & MVP Delivery (offline-first Flutter apps, WhatsApp/UPI QR automation), and Software & Architecture Consulting (ADRs, idempotency, multi-database routing, and CI test foundations).",
    scope: "all",
  },
  {
    id: "ai-reliability",
    question: "How does Aadesh Gurav build reliable AI and LLM systems for production?",
    answer:
      "Rather than trusting raw model output, Aadesh pairs deterministic preprocessing with fail-closed validation gates, wrapped untrusted inputs, and explicit human sign-off. For example, AlphaForge caps Claude reviews at five setups per day behind deterministic DuckDB scanners and a 120-second human plan-hash confirmation, while the Panchayat tax portal pairs OCR screenshot parsing with mandatory staff approval.",
    scope: "all",
  },
  {
    id: "location-and-remote",
    question: "Is Aadesh Gurav available as a freelance software engineer or consultant near Ratnagiri, Maharashtra, or remotely?",
    answer:
      "Yes. Aadesh is based in Ratnagiri on India's Konkan coast (IST / UTC+5:30) and collaborates locally across Ratnagiri, Konkan, Mumbai, Pune, and Maharashtra as well as remotely with teams across India and worldwide for freelance builds, consulting engagements, and remote engineering roles.",
    scope: "all",
  },
  {
    id: "shipped-systems",
    question: "What real-world systems has Aadesh Gurav (Adesh Gurav) built?",
    answer:
      "Shipped and active systems include Senderrr (idempotent 150-group WhatsApp dispatcher in NestJS and BullMQ), FastAPI foundation (300+ tests, RBAC, passkeys, RFC 9457 errors), a Maharashtra Panchayat UPI QR tax portal with OCR and Marathi/Hindi/English pages, AlphaForge (fail-closed trading research with DuckDB and Claude), polystore (Frappe across MariaDB, MongoDB, and Neo4j), tiffin (offline-first school canteen coupons with 44 test files and 9 ADRs), OptiFlow, and NebulaDB.",
    scope: "all",
  },
  {
    id: "engagement-process",
    question: "How does a freelance or consulting engagement with Aadesh Gurav work?",
    answer:
      "Engagements start with a brief problem and stack summary by email (guravaadesh99@gmail.com) or phone (+91 9158031972). From there, Aadesh writes a clear scope or Architecture Decision Record (ADR), builds in testable milestones with idempotency and failure modes handled up front, and hands over automated tests, operator runbooks, and developer documentation.",
    scope: "all",
  },
];
