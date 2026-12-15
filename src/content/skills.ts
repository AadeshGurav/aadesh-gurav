import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
  { category: "Languages", items: ["Python", "TypeScript", "Rust", "Dart"] },
  { category: "Backend", items: ["FastAPI", "Django", "NestJS", "Frappe", "BullMQ"] },
  { category: "AI & Automation", items: ["Claude API", "OpenAI API", "OCR", "Fail-Closed Gates"] },
  { category: "Data", items: ["PostgreSQL", "MongoDB", "Redis", "Neo4j", "MariaDB", "DuckDB"] },
  { category: "Infra", items: ["Docker", "Kubernetes", "AWS", "Firebase", "GitHub Actions"] },
  { category: "Front ends", items: ["React", "Flutter"] },
];
