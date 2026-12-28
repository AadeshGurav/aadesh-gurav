import type { EngagementModel, FaqEntry, ServiceArea, ServiceOffering } from "./types";

export const services: ServiceOffering[] = [
  {
    id: "ai-engineering",
    title: "AI for documents",
    category: "AI Engineering",
    summary: "I build search tools that answer questions about your files, even when your laptop is offline.",
    example: { label: "Local document search with Ollama", href: "/projects/rag-document-assistant/" },
    idealFor: "Teams reviewing documents by hand",
    url: "/services/#ai-engineering",
  },
  {
    id: "backend-engineering",
    title: "APIs and automation",
    category: "Software Engineering",
    summary: "I build Python and TypeScript APIs and fix queues that drop jobs. Or do them twice.",
    example: { label: "The double-send bug", href: "/projects/whatsapp-broadcast-automation/#duplicates" },
    idealFor: "Teams building APIs and background jobs",
    url: "/services/#backend-engineering",
  },
  {
    id: "architecture-consulting",
    title: "Architecture reviews",
    category: "Architecture Consulting",
    summary: "I trace a failing request across services and show you which fix to ship first.",
    example: { label: "How I test a FastAPI backend", href: "/projects/fast-api-boilerplate/" },
    idealFor: "Engineering teams reviewing system reliability",
    url: "/services/#architecture-consulting",
  },
  {
    id: "freelance-mvp-delivery",
    title: "Web and mobile apps",
    category: "Product Delivery",
    summary: "I build apps that save work offline and sync when the signal comes back.",
    example: { label: "The offline canteen pilot", href: "/projects/tiffin/" },
    idealFor: "Founders, schools and field teams",
    url: "/services/#freelance-mvp-delivery",
  },
];

export const engagementModels: EngagementModel[] = [
  {
    id: "contract-engineering",
    title: "Full-time",
    summary: "I join your team in applied AI or backend engineering.",
  },
  {
    id: "architecture-advisory",
    title: "Short review",
    summary: "We tackle one bug or design decision together.",
  },
  {
    id: "project-mvp",
    title: "Fixed project",
    summary: "Typically 2–8 weeks, including tests and deployment notes.",
  },
];

export const serviceAreas: ServiceArea[] = [
  { id: "ratnagiri", name: "Ratnagiri", type: "City", region: "Maharashtra", country: "IN" },
  { id: "mumbai", name: "Mumbai", type: "City", region: "Maharashtra", country: "IN" },
  { id: "konkan", name: "Konkan Coast", type: "Region", region: "Maharashtra", country: "IN" },
  { id: "maharashtra", name: "Maharashtra", type: "State", country: "IN" },
  { id: "india", name: "India", type: "Country", country: "IN" },
  { id: "remote-worldwide", name: "Remote Worldwide", type: "Global", description: "Remote from India (IST)." },
];

export const serviceFaqs: FaqEntry[] = [
  {
    id: "ai-reliability",
    question: "Can the AI run offline?",
    answer: "Yes. I can run document search and an Ollama model on your machine.",
  },
  {
    id: "location-and-remote",
    question: "Where do you work?",
    answer: "Ratnagiri and Mumbai, India (IST). Remote worldwide, hybrid or on-site. English, Marathi and Hindi.",
  },
  {
    id: "engagement-process",
    question: "What should I send first?",
    answer: "A sample input, the expected result and where it goes wrong. Dummy data is fine.",
  },
];
