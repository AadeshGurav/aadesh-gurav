import type { Profile } from "./types";

export const profile: Profile = {
  name: "Aadesh Gurav",
  nameAliases: ["Adesh Gurav", "Aadesh", "Adesh", "AadeshGurav"],
  alternateNote:
    "If you searched for Adesh Gurav with one 'a', you are in the right place — I'm Aadesh Gurav, an Applied AI Engineer and Python backend engineer based in Ratnagiri / Mumbai.",
  role: "Applied AI Engineer",
  location: "Ratnagiri / Mumbai, India (Remote-Ready)",
  positioningLine: "Open to full-time roles, remote worldwide, hybrid, or on-site.",
  availabilityNote:
    "Open to full-time Applied AI Engineer, AI Engineer, LLM Engineer, Forward Deployed Engineer (FDE), Software Engineer (SDE), and AI Backend Engineer roles — remote worldwide, hybrid, or on-site.",
  tagline:
    "Applied AI Engineer with nearly 5 years of software engineering experience building multimodal LLM pipelines, RAG workflows, and resilient Python/distributed backend systems.",
  heroHeadline: "I engineer AI systems that work in the real world.",
  heroSummary:
    "Applied AI Engineer building LLM, multimodal, and RAG workflows on nearly five years of Python and distributed backend experience.",
  bio: [
    "I'm Aadesh, an Applied AI Engineer from Ratnagiri, on India's Konkan coast. I build the practical AI pipelines and backend infrastructure nobody sees and everybody depends on.",
    "My favourite problems don't come from textbooks. They come from an engineering drawing that needs vision-LLM inspection without silently hallucinating a tolerance, a school canteen still running on a paper register, or a client who needs one message delivered to 175–200 WhatsApp groups without WhatsApp noticing. I once had to intercept WhatsApp's own link-preview request at the Chrome DevTools level just to make a thumbnail show up. I enjoyed it more than I should admit.",
    "I've been making Android phones do things they weren't designed for since 2019, when I was writing Termux tutorials. Today one of those phones is being lined up to host a client's production gateway. The instinct stayed; the stakes got bigger.",
    "I work mostly in Python (FastAPI, Django, Celery) and TypeScript (NestJS), pairing applied AI engineering — schema-constrained multimodal extraction, confidence-gated cross-model verification, human-in-the-loop approval gates, and monthly spend controls — with the unglamorous backend fundamentals: idempotency, timezone-correct timestamps, and READMEs written for the person debugging at 11 PM without me. I care deeply about holistic, poetic code that reads like prose, and I over-deliver on test suites, user docs, dev docs, and ADRs as insurance against my own future amnesia. If a system can charge someone twice, send a message twice, or trust an unverified model output alone, I assume it will, and I design against that from the start.",
    "I've spent nearly 5 years in software and backend engineering building for SSK Innovations, district government teams, and clients with real operational constraints — and applying that backend discipline to production LLM and multimodal workflows. Off the keyboard you'll find me riding a Royal Enfield along the coast, arguing about F1 pit strategy, or, since getting married, at the vegetable market inspecting tomatoes with the same seriousness I give a production incident.",
    "I'm open to full-time Applied AI Engineer, AI Engineer, LLM Engineer, and AI Backend Engineer roles — remote worldwide, hybrid, or on-site — as well as select architecture consulting. A genuinely interesting problem will always get a reply. And I'm always open to a good conversation about science, astrology, God, cars, bikes, politics, or life in general. Fair warning: those rarely end on time.",
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/AadeshGurav", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/aadesh-gurav/", icon: "linkedin" },
    { label: "Instagram", href: "https://www.instagram.com/aadeshgurav99/", icon: "instagram" },
    // No icon: machine-readable only (JSON-LD sameAs, rel="me"). Pages pick links by icon.
    { label: "LeetCode", href: "https://leetcode.com/u/guravaadesh99/" },
    { label: "Himalayas", href: "https://himalayas.app/@aadeshgurav" },
    { label: "XING", href: "https://www.xing.com/profile/Aadesh_Gurav/" },
    { label: "Calendly", href: "https://calendly.com/guravaadesh99" },
  ],
  email: "guravaadesh99@gmail.com",
  phone: "+91 9158031972",
  avatarUrl: "/aadesh-gurav.jpg",
  resumeUrl: "/Aadesh_Gurav_AI_Engineer_v2.pdf",
};
