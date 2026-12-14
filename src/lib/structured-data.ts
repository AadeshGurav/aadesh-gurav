import { allProjects, content } from "@/content";
import type { Project } from "@/content";

const ARCHITECTURE_TOPICS = [
  "Backend Engineering",
  "Distributed Systems",
  "Idempotency",
  "Offline-First Architecture",
  "WhatsApp Automation",
  "API Design",
  "Storage Engines",
];

const DEFAULT_ALTERNATE_NAMES = ["Adesh Gurav", "Aadesh", "Adesh", "AadeshGurav"];

const FEATURED_SOLUTION_IDS = [
  "senderrr",
  "fast-api-boilerplate",
  "panchayat-tax",
  "alphaforge",
  "polystore",
  "tiffin",
  "nebuladb",
  "optiflow",
] as const;

function formatSolutionLink(project: Project, siteUrl: string): string {
  const targetUrl = !project.private && project.repoUrl ? project.repoUrl : `${siteUrl}#${project.id}`;
  return `${project.name} (${targetUrl})`;
}

function buildFaqEntries(siteUrl: string, projectById: Map<string, Project>, alternateNote?: string) {
  const solutionRefs = FEATURED_SOLUTION_IDS.map((id) => projectById.get(id))
    .filter((project): project is Project => Boolean(project))
    .map((project) => formatSolutionLink(project, siteUrl));

  const spellingClarification =
    alternateNote ??
    "Whether searched as Aadesh Gurav or Adesh Gurav (with one 'a'), both refer to the same backend engineer based in Ratnagiri, India.";

  return [
    {
      "@type": "Question",
      name: "Who is Aadesh Gurav (Adesh Gurav)?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Aadesh Gurav (also searched as Adesh Gurav) is a backend software engineer with 4+ years of experience from Ratnagiri, Maharashtra, India, building resilient Python (FastAPI, Django), TypeScript (NestJS), and Rust systems. ${spellingClarification} Portfolio: ${siteUrl}`,
      },
    },
    {
      "@type": "Question",
      name: "What systems and backend solutions has Aadesh Gurav (Adesh Gurav) built?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Aadesh Gurav (Adesh Gurav) has built production and open-source backend systems including ${solutionRefs.join(", ")}. Explore architecture details at ${siteUrl}#work and the 3D coastal systems track at ${siteUrl}drive.`,
      },
    },
    {
      "@type": "Question",
      name: "Is Aadesh Gurav (Adesh Gurav) available for remote backend engineering roles?",
      acceptedAnswer: {
        "@type": "Answer",
        text: `Yes. Aadesh Gurav (Adesh Gurav) works remotely from Ratnagiri, India (IST / UTC+5:30) and is open to remote backend engineering roles in Python, TypeScript/NestJS, or Rust. Reach out via ${siteUrl}#contact, GitHub (https://github.com/AadeshGurav), or LinkedIn (https://www.linkedin.com/in/aadesh-gurav/).`,
      },
    },
  ];
}

/**
 * schema.org graph for the home page, generated from src/content so it
 * cannot drift from what the page shows. Raw email is deliberately omitted:
 * structured data is scraped wholesale.
 */
export function buildStructuredData(siteUrl: string) {
  const { profile, skills, projects } = content;
  const personId = `${siteUrl}#person`;
  const websiteId = `${siteUrl}#website`;
  const [firstName, ...rest] = profile.name.split(" ");
  const summary = profile.heroSummary ?? profile.tagline;
  const alternateNames = profile.nameAliases ?? DEFAULT_ALTERNATE_NAMES;
  const skillItems = skills.flatMap((group) => group.items);
  const knowsAbout = Array.from(new Set([...skillItems, ...ARCHITECTURE_TOPICS]));
  const projectById = new Map(allProjects.map((project) => [project.id, project]));

  const address = {
    "@type": "PostalAddress",
    addressLocality: "Ratnagiri",
    addressRegion: "Maharashtra",
    addressCountry: "IN",
  };

  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    alternateName: alternateNames,
    givenName: firstName,
    familyName: rest.join(" "),
    jobTitle: "Backend Engineer",
    description: summary,
    disambiguatingDescription:
      "Aadesh Gurav (also searched as Adesh Gurav) is a backend software engineer with 4+ years of experience shipping Python (FastAPI, Django), TypeScript/NestJS, and Rust systems from Ratnagiri, Maharashtra, India.",
    url: siteUrl,
    image: `${siteUrl}og-image.png`,
    address,
    homeLocation: {
      "@type": "Place",
      name: profile.location,
      address,
    },
    knowsAbout,
    sameAs: profile.socials.map((social) => social.href),
    hasOccupation: {
      "@type": "Occupation",
      name: "Backend Engineer",
      occupationalCategory: "Software Developers",
      skills: skillItems.join(", "),
      occupationLocation: {
        "@type": "Country",
        name: "India",
      },
    },
    seeks: {
      "@type": "Demand",
      name: "Remote Backend Engineering Role",
      description:
        "Open to remote backend engineering roles building resilient Python, TypeScript/NestJS, or Rust systems.",
    },
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: `${profile.name} — Backend Engineer`,
    alternateName: alternateNames,
    description: summary,
    url: siteUrl,
    inLanguage: "en-IN",
    publisher: { "@id": personId },
  };

  const profilePage = {
    "@type": "ProfilePage",
    "@id": `${siteUrl}#profilepage`,
    url: siteUrl,
    name: `${profile.name} — Backend Engineer`,
    alternateName: "Adesh Gurav — Backend Engineer",
    description: summary,
    dateModified: "2026-12-14",
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    author: { "@id": personId },
    creator: { "@id": personId },
    mainEntity: { "@id": personId },
  };

  const breadcrumbList = {
    "@type": "BreadcrumbList",
    "@id": `${siteUrl}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
    ],
  };

  const projectList = {
    "@type": "ItemList",
    "@id": `${siteUrl}#projects`,
    name: "Selected Systems & Projects",
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: project.name,
        description: project.description,
        programmingLanguage: project.stack,
        url: project.liveUrl ?? (!project.private && project.repoUrl ? project.repoUrl : `${siteUrl}#${project.id}`),
        author: { "@id": personId },
        creator: { "@id": personId },
        ...(project.status === "wip" ? { creativeWorkStatus: "In progress" } : {}),
        // Private repositories must not advertise a dead or unauthenticated repo link.
        ...(!project.private && project.repoUrl ? { codeRepository: project.repoUrl } : {}),
      },
    })),
  };

  const faqPage = {
    "@type": "FAQPage",
    "@id": `${siteUrl}#faq`,
    url: siteUrl,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    mainEntity: buildFaqEntries(siteUrl, projectById, profile.alternateNote),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [person, website, profilePage, breadcrumbList, projectList, faqPage],
  };
}
