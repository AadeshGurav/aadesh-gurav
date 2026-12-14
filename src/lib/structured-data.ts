import { content } from "@/content";

const ARCHITECTURE_TOPICS = [
  "Backend Engineering",
  "Distributed Systems",
  "Idempotency",
  "Offline-First Architecture",
  "WhatsApp Automation",
  "API Design",
  "Storage Engines",
];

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
  const skillItems = skills.flatMap((group) => group.items);
  const knowsAbout = Array.from(new Set([...skillItems, ...ARCHITECTURE_TOPICS]));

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
    givenName: firstName,
    familyName: rest.join(" "),
    jobTitle: "Backend Engineer",
    description: summary,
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
    description: summary,
    dateModified: "2026-12-14",
    isPartOf: { "@id": websiteId },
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
        author: { "@id": personId },
        ...(project.status === "wip" ? { creativeWorkStatus: "In progress" } : {}),
        // Private repositories must not advertise a dead or unauthenticated repo link.
        ...(!project.private && project.repoUrl ? { codeRepository: project.repoUrl } : {}),
      },
    })),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [person, website, profilePage, breadcrumbList, projectList],
  };
}
