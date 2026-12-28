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
    "Applied AI Engineer with nearly five years in software engineering. I build local AI tools, Python APIs and reliable background jobs.",
  heroHeadline: "I engineer AI systems that work in the real world.",
  heroSummary:
    "I build software for village offices and newsrooms, maintain open-source Python tools and make document search that works offline.",
  bio: [
    "I'm Aadesh, an Applied AI Engineer from Ratnagiri, on India's Konkan coast. I build the practical AI pipelines and backend infrastructure nobody sees and everybody depends on.",
    "A news editor needs to send one story to 175–200 groups. What happens when two workers pick up the same job? I used PostgreSQL to let only one worker claim it.",
    "I've been making Android phones do things they weren't designed for since 2019, when I was writing Termux tutorials. Today one of those phones is being lined up to host a client's production gateway. The instinct stayed; the stakes got bigger.",
    "I work mostly in Python and TypeScript. My FastAPI starter runs tests against real databases, and my document assistant runs locally with Ollama.",
    "Off the keyboard you'll find me riding a Royal Enfield along the coast, arguing about F1 pit strategy, or, since getting married, at the vegetable market inspecting tomatoes with the same seriousness I give a production incident.",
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
