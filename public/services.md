# Services & Consulting — Aadesh Gurav (Adesh Gurav)

> Software Engineer, AI Engineer & Software Consultant in Ratnagiri, Maharashtra, India (IST / UTC+5:30) — available for local projects across Konkan/Maharashtra and remote engineering engagements worldwide.

**Last updated**: 2026-12-15
**HTML Services Page**: https://aadeshgurav.online/services/
**Full Technical Dossier**: https://aadeshgurav.online/llms-full.txt
**LLM Index**: https://aadeshgurav.online/llms.txt

---

## Core Services

### 1. Backend & Software Engineering
- **URL**: https://aadeshgurav.online/services/#backend-engineering
- **Summary**: Production APIs, worker queues, idempotent job execution, authentication/session security, and polyglot storage systems built for reliability under real-world failure modes.
- **Core Technologies**: Python (FastAPI, Django, Frappe), TypeScript (NestJS), Rust, PostgreSQL, MongoDB, Redis, BullMQ, Neo4j, MariaDB, Docker, AWS.
- **Typical Deliverables**:
  - Idempotent REST/RPC services with RFC 9457 error contracts and RBAC/JWT/TOTP/passkey auth.
  - Background job queues with retries, rate limits, quiet hours, and dead-letter handling.
  - Multi-database adapter contracts and real-database CI contract suites.
- **Proof Systems**:
  - [FastAPI foundation](https://github.com/AadeshGurav/Fast-API-Boiler-Plate) — 300+ tests in ~15s, swappable PostgreSQL/MongoDB/Redis/S3 storage, RFC 9457 errors, passkeys.
  - [Senderrr](https://github.com/AadeshGurav/Senderrr) — 150-group WhatsApp dispatcher on NestJS/BullMQ with 8 migrations, 17 CI spec files, and idempotency keys.
  - [polystore](https://github.com/AadeshGurav/polystore) — Single Frappe adapter routing records across MariaDB, MongoDB, and Neo4j.

### 2. AI Engineering & Applied LLM Systems
- **URL**: https://aadeshgurav.online/services/#ai-engineering
- **Summary**: Applied AI and LLM automation designed around fail-closed guardrails, deterministic pre-filtering, OCR verification, and mandatory human approval before irreversible actions.
- **Core Technologies**: Claude API, OpenAI API, OCR, Python, DuckDB, `uv`, pytest, FastAPI.
- **Typical Deliverables**:
  - Guardrailed LLM evaluation and triage pipelines with untrusted-input wrapping and volume caps.
  - OCR document/payment verification workflows with human-in-the-loop sign-off queues.
  - Defect-indexed regression suites and fail-closed risk gates.
- **Proof Systems**:
  - **AlphaForge** *(private, WIP)* — 10-package `uv` Python workspace with DuckDB, deterministic scanners, fail-closed risk gate, Claude reviewing max 5 setups/day, 120s human plan-hash confirmation, and 22 regression tests.
  - **Panchayat tax portal** *(private client work)* — UPI QR tax portal with OCR payment-proof parsing and mandatory human approval across 4 admin roles.
  - [JARVIS](https://github.com/AadeshGurav/JARVIS) *(WIP)* — Multi-agent (7-agent) Alpine Linux PID 1 OS architecture and draft PRD.

### 3. Freelance Software & MVP Delivery
- **URL**: https://aadeshgurav.online/services/#freelance-mvp-delivery
- **Summary**: End-to-end custom software delivery for founders, clinics, schools, civic bodies, and businesses — taking a problem from workflow discovery to tested, documented production software.
- **Core Technologies**: Python (FastAPI, Django), TypeScript (NestJS, React), Flutter, Dart, Firebase, Firestore, Docker, GitHub Actions.
- **Typical Deliverables**:
  - Complete backend + web/mobile MVP with CI/CD pipelines and automated tests.
  - Offline-first field apps with emulator-tested security rules and multi-language UI (English, Hindi, Marathi).
  - Clean handoff documentation (ADRs, setup guides, operator runbooks).
- **Proof Systems**:
  - [Senderrr](https://github.com/AadeshGurav/Senderrr) — Cloud, local, and Android-phone deployable client broadcasting platform.
  - [tiffin](https://github.com/AadeshGurav/tiffin) *(WIP)* — Offline-first Flutter/Firebase school canteen QR coupons with 44 test files, 9 ADRs, and English/Hindi/Marathi parity tests.
  - [OptiFlow](https://github.com/AadeshGurav/OptiFlow) — Clinic appointment and patient manager in Flutter, FastAPI, and MongoDB with WhatsApp and maps.
  - **Panchayat tax portal** *(private client work)* — Multi-village UPI tax portal with per-village Google Sheets ledgers and Marathi/Hindi/English pages.

### 4. Software & Architecture Consulting
- **URL**: https://aadeshgurav.online/services/#architecture-consulting
- **Summary**: High-leverage architecture reviews, reliability audits, and technical advisory for engineering teams tackling tricky data consistency, offline sync, security rules, or backend scaling challenges.
- **Core Technologies**: Distributed Systems, Idempotency, Polyglot Persistence, Security & Auth Architecture, CI Test Strategy.
- **Typical Deliverables**:
  - Architecture Decision Records (ADRs) documenting trade-offs and rejected alternatives.
  - Failure-mode, idempotency, and security-rule audits with prioritized remediation plans.
  - Practical reference implementations and test harnesses.
- **Proof Systems**:
  - [FastAPI foundation](https://github.com/AadeshGurav/Fast-API-Boiler-Plate) — Reference security, idempotency, and storage-abstraction architecture.
  - [polystore](https://github.com/AadeshGurav/polystore) — Documented cross-store consistency model and orphan-sweep design.
  - [tiffin](https://github.com/AadeshGurav/tiffin) — 9 ADRs and emulator-tested Firestore security rule boundaries.

---

## Engagement Models

| Model | Cadence | Ideal For |
|---|---|---|
| **Fixed-Scope Freelance & MVP Build** | Milestone-based · 2–8 weeks | Launching an MVP, client automation tool, institutional portal, or offline-first pilot with clear deliverables. |
| **Architecture & Reliability Consulting** | Sprint review or short advisory | Auditing existing backends, designing fail-closed AI/payment flows, or resolving storage/sync bottlenecks. |
| **Dedicated Remote Engineering** | Part-time or full-time · IST (UTC+5:30) | Embedding an experienced backend/AI engineer into a remote product team. |

---

## Service Areas & Timezone

- **Ratnagiri** (City, Maharashtra, India)
- **Konkan Coast** (Region, Maharashtra, India — Ratnagiri, Sindhudurg, Raigad)
- **Maharashtra** (State, India — Mumbai, Pune, Ratnagiri, regional institutions)
- **India** (Country — IST / UTC+5:30)
- **Remote Worldwide** (Global — async-first with IST overlap)

---

## Contact & Next Steps

- **Email**: [guravaadesh99@gmail.com](mailto:guravaadesh99@gmail.com)
- **Phone / WhatsApp**: +91 9158031972
- **Services Page**: https://aadeshgurav.online/services/
- **GitHub**: https://github.com/AadeshGurav
- **LinkedIn**: https://www.linkedin.com/in/aadesh-gurav/
