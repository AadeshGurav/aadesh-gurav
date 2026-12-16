import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
  {
    category: "Applied AI",
    items: [
      "LLM Integration",
      "Vision-Language Models",
      "Multimodal AI",
      "RAG",
      "Prompt Engineering",
      "Structured Generation",
    ],
  },
  {
    category: "LLM Engineering",
    items: [
      "Schema Validation",
      "Confidence-Based Validation",
      "Cross-Model Verification",
      "Human-in-the-Loop Workflows",
      "AI Evaluation",
    ],
  },
  {
    category: "AI Tools",
    items: ["Claude", "Gemini", "Ollama"],
  },
  {
    category: "Programming",
    items: ["Python", "TypeScript", "JavaScript", "Dart", "Rust", "SQL"],
  },
  {
    category: "Backend",
    items: ["FastAPI", "Django", "Frappe", "NestJS", "Celery"],
  },
  {
    category: "Databases",
    items: [
      "PostgreSQL",
      "MongoDB",
      "MariaDB",
      "Neo4j",
      "Redis",
      "DuckDB",
      "SQLite",
    ],
  },
  {
    category: "Infrastructure",
    items: ["Docker", "Docker Compose", "GitHub Actions", "CI/CD", "Pytest"],
  },
  {
    category: "Architecture",
    items: [
      "Distributed Systems",
      "Multi-Tenancy",
      "Polyglot Persistence",
      "Offline-First Architecture",
      "BPMN 2.0",
      "Transactional Outbox",
    ],
  },
];
