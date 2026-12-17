import type { SkillGroup } from "./types";

/** Tools a reader can scan. Techniques and patterns live in the project write-ups and structured data. */
export const skills: SkillGroup[] = [
  {
    category: "AI",
    items: ["Claude", "Gemini", "Ollama", "RAG", "Vision-Language Models", "Structured Generation", "AI Evaluation"],
  },
  {
    category: "Backend",
    items: ["Python", "FastAPI", "Django", "Celery", "TypeScript", "NestJS", "Frappe"],
  },
  {
    category: "Data",
    items: ["PostgreSQL", "MongoDB", "Redis", "Neo4j", "MariaDB", "DuckDB", "SQLite"],
  },
  {
    category: "Delivery",
    items: ["Docker", "GitHub Actions", "CI/CD", "Pytest"],
  },
  {
    category: "Also",
    items: ["Rust", "Dart", "JavaScript", "SQL"],
  },
];
