# Services & Consulting — Aadesh Gurav (Adesh Gurav)

I'm **Aadesh Gurav (Adesh Gurav)** — a Software Engineer, AI Engineer, and Software Consultant with 4+ years of experience based in **Ratnagiri, Maharashtra, India** (IST / UTC+5:30). I build resilient Python (FastAPI, Django), TypeScript (NestJS), Rust, Flutter, and fail-closed LLM/OCR systems for local institutions across Konkan and Maharashtra and for remote teams worldwide.

**Last updated**: 2026-12-16
**HTML Services Page**: https://aadeshgurav.online/services/
**Book a Discovery Call**: https://aadeshgurav.online/book/
**Resume (PDF)**: [Aadesh Gurav — Software Engineer Resume (PDF)](https://aadeshgurav.online/resume.pdf) *(3-page PDF)*
**Full Technical Dossier**: https://aadeshgurav.online/llms-full.txt
**LLM Index**: https://aadeshgurav.online/llms.txt

---

## What I build

### 1. Backend & Software Engineering
- **URL**: https://aadeshgurav.online/services/#backend-engineering
- **Summary**: I build production APIs, background job pipelines, authentication, and multi-database backends engineered around idempotency, clear error contracts, and predictable operations.
- **Core Technologies**: Python (FastAPI, Django, Frappe), TypeScript (NestJS), Rust, Flutter, PostgreSQL, MongoDB, Redis, BullMQ, Neo4j, MariaDB, Docker, AWS.
- **Typical Deliverables**:
  - REST and webhook services in Python (FastAPI, Django) or TypeScript (NestJS).
  - Idempotent task queues and rate-limited dispatchers (BullMQ, Redis, DB-backed dead-letter jobs).
  - Session-bound JWT rotation, RBAC, TOTP, passkeys, and RFC 9457 error contracts.
  - Cross-engine storage adapters and Rust/Flutter components where workloads demand them.
- **Ideal For**: Teams and product owners who want me to build reliable backend services that never double-charge or double-send.
- **Proof Systems**:
  - [FastAPI foundation](https://github.com/AadeshGurav/Fast-API-Boiler-Plate) — 300+ tests in ~15s, swappable PostgreSQL/MongoDB/Redis/S3 storage, RFC 9457 errors, passkeys.
  - [Senderrr](https://github.com/AadeshGurav/Senderrr) — 150-group WhatsApp dispatcher on NestJS/BullMQ with 8 migrations, 17 CI spec files, and idempotency keys.
  - [polystore](https://github.com/AadeshGurav/polystore) — Single Frappe adapter routing records across MariaDB, MongoDB, and Neo4j.

### 2. AI Engineering & Applied LLM Systems
- **URL**: https://aadeshgurav.online/services/#ai-engineering
- **Summary**: I design applied Claude and OpenAI integrations, OCR document pipelines, and multi-agent systems wrapped in deterministic validation and explicit human approval gates.
- **Core Technologies**: Python, Claude API, OpenAI API, OCR, DuckDB, `uv`, pytest, FastAPI.
- **Typical Deliverables**:
  - Claude and OpenAI workflows where untrusted inputs are wrapped and outputs pass fail-closed checks.
  - OCR receipt and document parsing pipelines with mandatory human verification before state changes.
  - Deterministic evaluation harnesses, regression test suites, and capped model-review budgets.
  - Structured research pipelines (DuckDB, Python `uv` workspaces) with circuit-breaker data routing.
- **Ideal For**: Organizations bringing LLMs or OCR into live operations that want safeguards so unverified model output never acts alone.
- **Proof Systems**:
  - **AlphaForge** *(private, WIP)* — 10-package `uv` Python workspace with DuckDB, deterministic scanners, fail-closed risk gate, Claude reviewing max 5 setups/day, 120s human plan-hash confirmation, and 22 regression tests.
  - **Panchayat tax portal** *(private client work)* — UPI QR tax portal with OCR payment-proof parsing and mandatory human approval across 4 admin roles.
  - [JARVIS](https://github.com/AadeshGurav/JARVIS) *(WIP)* — Multi-agent (7-agent) Alpine Linux PID 1 OS architecture and draft PRD.

### 3. Freelance Software & MVP Delivery
- **URL**: https://aadeshgurav.online/services/#freelance-mvp-delivery
- **Summary**: If you need a product taken from problem discovery to tested production deployment, I handle the full build — including offline-first mobile apps, WhatsApp/API automation, and multilingual portals.
- **Core Technologies**: FastAPI, NestJS, Flutter, Dart, Firebase, Firestore, PostgreSQL, MongoDB, Docker, GitHub Actions.
- **Typical Deliverables**:
  - Full-cycle MVPs combining FastAPI or NestJS backends with Flutter or React clients.
  - Offline-first field and campus workflows with emulator-tested Firestore security rules.
  - WhatsApp, UPI QR, Google Sheets, and maps integrations built for day-to-day operations.
  - Multilingual interfaces (English, Hindi, Marathi) and flexible cloud, local, or edge deployments.
- **Ideal For**: Founders, SMBs, clinics, schools, and local institutions across Ratnagiri, Maharashtra, or remotely who need one engineer owning the build end-to-end.
- **Proof Systems**:
  - [Senderrr](https://github.com/AadeshGurav/Senderrr) — Cloud, local, and Android-phone deployable client broadcasting platform.
  - [tiffin](https://github.com/AadeshGurav/tiffin) *(WIP)* — Offline-first Flutter/Firebase school canteen QR coupons with 44 test files, 9 ADRs, and English/Hindi/Marathi parity tests.
  - [OptiFlow](https://github.com/AadeshGurav/OptiFlow) — Clinic appointment and patient manager in Flutter, FastAPI, and MongoDB with WhatsApp and maps.
  - **Panchayat tax portal** *(private client work)* — Multi-village UPI tax portal with per-village Google Sheets ledgers and Marathi/Hindi/English pages.

### 4. Software & Architecture Consulting
- **URL**: https://aadeshgurav.online/services/#architecture-consulting
- **Summary**: I provide hands-on technical leadership for system design, data modeling, idempotency audits, test foundations, and documentation that keeps your team moving without bottlenecks.
- **Core Technologies**: Python, TypeScript, PostgreSQL, MongoDB, Redis, Neo4j, Docker, GitHub Actions.
- **Typical Deliverables**:
  - Architecture Decision Records (ADRs) documenting trade-offs and rejected alternatives.
  - Multi-database routing contracts and failure-mode / orphan-sweep analysis (SQL, document, graph).
  - Contract and integration test suites running against real databases in CI (e.g., 300+ tests in ~15s).
  - Production runbooks, security-rule test harnesses, and onboarding docs built for 11 PM debugging.
- **Ideal For**: Engineering teams who want my help modernizing brittle backends, untangling data stores, or hardening CI/CD.
- **Proof Systems**:
  - [FastAPI foundation](https://github.com/AadeshGurav/Fast-API-Boiler-Plate) — Reference security, idempotency, and storage-abstraction architecture.
  - [polystore](https://github.com/AadeshGurav/polystore) — Documented cross-store consistency model and orphan-sweep design.
  - [tiffin](https://github.com/AadeshGurav/tiffin) — 9 ADRs and emulator-tested Firestore security rule boundaries.

---

## How I work

Every engagement starts when you book a discovery call at [aadeshgurav.online/book/](https://aadeshgurav.online/book/) (or directly via Calendly at `https://calendly.com/guravaadesh99`), email me (`guravaadesh99@gmail.com`), or call (`+91 9158031972`) with a brief summary of your problem and stack. From there, I write a clear scope or Architecture Decision Record (ADR), build in testable milestones with idempotency and failure modes handled up front, and hand over automated tests, operator runbooks, and developer documentation.

| Engagement Model | Cadence | Summary | Best For |
|---|---|---|---|
| **Fixed-Scope Freelance & MVP Build** | Milestone-based · 2–8 weeks | I deliver a scoped product, automation pipeline, or internal tool end-to-end with written specs, automated tests, and a clean deployment handoff. | Best when you need to ship a new workflow or replace paper registers and spreadsheets without juggling multiple vendors. |
| **Architecture & Reliability Consulting** | Sprint review or short advisory | I run focused design reviews, idempotency and failure-mode audits, AI safety-gate designs, and CI contract-test setups alongside your existing team. | Best when you need help fixing duplicate-send or double-charge bugs, multi-DB complexity, or unguarded LLM and OCR integrations. |
| **Dedicated Remote Engineering** | Part-time or full-time · IST (UTC+5:30) | I join your team as an embedded backend or AI engineer, working asynchronously across time zones or with direct overlap in India, Europe, and APAC. | Best when you need sustained Python (FastAPI, Django), NestJS, or applied AI engineering capacity without a long ramp-up. |

---

## Where I work

I work in English, Hindi, and Marathi from Ratnagiri, Maharashtra, India (IST / UTC+5:30):

- **Ratnagiri** (City, Maharashtra, India) — My home base on India's Konkan coast; I meet in person for discovery with local businesses, schools, clinics, and civic organizations.
- **Konkan Coast** (Region, Maharashtra, India — Ratnagiri, Sindhudurg, Raigad) — I serve Ratnagiri, Sindhudurg, and Raigad with resilient software built for real-world networks and regional languages.
- **Maharashtra** (State, India — Mumbai, Pune, Ratnagiri, regional institutions) — I work with startups, SMBs, and district institutions across Mumbai, Pune, Ratnagiri, and regional Maharashtra.
- **India** (Country — IST / UTC+5:30) — I deliver backend engineering, AI systems, and technical consulting across India on IST (UTC+5:30).
- **Remote Worldwide** (Global) — I work async-first with distributed teams worldwide while keeping direct overlap from IST.

---

## Frequently Asked Questions

- **Who is Aadesh Gurav (also searched as Adesh Gurav)?** I'm Aadesh Gurav — also searched with one 'a' as Adesh Gurav — a Software Engineer, AI Engineer, and Software Consultant with 4+ years of experience based in Ratnagiri, Maharashtra, India. I build resilient Python (FastAPI, Django), TypeScript (NestJS), Rust, Flutter, and applied LLM/OCR systems for local institutions and remote teams worldwide.
- **What software engineering, AI, and consulting services do you offer?** I offer four core services: Backend & Software Engineering (FastAPI, Django, NestJS, PostgreSQL, Redis, Rust), AI Engineering & Applied LLM Systems (Claude/OpenAI integrations, OCR verification pipelines, fail-closed validation gates), Freelance Software & MVP Delivery (offline-first Flutter apps, WhatsApp/UPI QR automation), and Software & Architecture Consulting (ADRs, idempotency, multi-database routing, and CI test foundations).
- **How do you build reliable AI and LLM systems for production?** Rather than trusting raw model output, I pair deterministic preprocessing with fail-closed validation gates, wrapped untrusted inputs, and explicit human sign-off. For example, AlphaForge caps my Claude reviews at five setups per day behind deterministic DuckDB scanners and a 120-second human plan-hash confirmation, while the Panchayat tax portal pairs OCR screenshot parsing with mandatory staff approval.
- **Are you available as a freelance software engineer or consultant near Ratnagiri, Maharashtra, or remotely?** Yes — I'm based in Ratnagiri on India's Konkan coast (IST / UTC+5:30). I collaborate locally across Ratnagiri, Konkan, Mumbai, Pune, and Maharashtra, and I work remotely with teams across India and worldwide for freelance builds, consulting engagements, and remote engineering roles.
- **What real-world systems have you built and shipped?** I've built and shipped systems including Senderrr (an idempotent 150-group WhatsApp dispatcher in NestJS and BullMQ), my FastAPI foundation (300+ tests, RBAC, passkeys, RFC 9457 errors), a Maharashtra Panchayat UPI QR tax portal with OCR and Marathi/Hindi/English pages, AlphaForge (fail-closed trading research with DuckDB and Claude), polystore (Frappe across MariaDB, MongoDB, and Neo4j), tiffin (offline-first school canteen coupons with 44 test files and 9 ADRs), OptiFlow, and NebulaDB.
- **How does a freelance or consulting engagement with you work?** Every engagement starts when you book a discovery call at [aadeshgurav.online/book/](https://aadeshgurav.online/book/) (or directly via Calendly at `https://calendly.com/guravaadesh99`), email me (`guravaadesh99@gmail.com`), or call (`+91 9158031972`) with a brief summary of your problem and stack. From there, I write a clear scope or Architecture Decision Record (ADR), build in testable milestones with idempotency and failure modes handled up front, and hand over automated tests, operator runbooks, and developer documentation.

---

## Contact & Resume

- **Resume (PDF)**: [Aadesh Gurav — Software Engineer Resume (PDF)](https://aadeshgurav.online/resume.pdf) *(3-page PDF, downloadable as `Aadesh-Gurav-Software-Engineer.pdf`)*
- **Book a Discovery Call**: https://aadeshgurav.online/book/ *(on-site scheduling; direct Calendly: https://calendly.com/guravaadesh99)*
- **Email**: [guravaadesh99@gmail.com](mailto:guravaadesh99@gmail.com)
- **Phone / WhatsApp**: +91 9158031972
- **Services Page**: https://aadeshgurav.online/services/
- **Portfolio Home**: https://aadeshgurav.online/
- **GitHub**: https://github.com/AadeshGurav
- **LinkedIn**: https://www.linkedin.com/in/aadesh-gurav/
