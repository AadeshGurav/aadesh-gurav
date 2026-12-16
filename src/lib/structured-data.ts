import { content } from "@/content";
import {
  buildFaqEntities,
  buildProfessionalServiceNode,
  normalizeBaseUrl,
  resolveSiteHref,
} from "./structured-data-services";

const ARCHITECTURE_TOPICS = [
  "Software Engineering",
  "AI Engineering",
  "Applied LLM Systems",
  "Software Architecture Consulting",
  "Freelance Software Development",
  "Backend Engineering",
  "Distributed Systems",
  "Idempotency",
  "Offline-First Architecture",
  "OCR Document Pipelines",
  "Fail-Closed Systems",
  "WhatsApp Automation",
  "API Design",
  "Storage Engines",
];

const DEFAULT_ALTERNATE_NAMES = ["Adesh Gurav", "Aadesh", "Adesh", "AadeshGurav"];
const LAST_MODIFIED = "2026-12-16";

export type StructuredDataPage = "home" | "services" | "book";

export interface StructuredDataOptions {
  page?: StructuredDataPage;
  canonicalUrl?: string;
  title?: string;
  description?: string;
}

/**
 * schema.org graph for the portfolio, services, and booking pages, generated from
 * src/content so JSON-LD stays aligned with visible content. Raw email is
 * deliberately omitted: structured data is scraped wholesale.
 */
export function buildStructuredData(siteUrl: string, options: StructuredDataOptions = {}) {
  const { profile, contact, skills, projects, serviceFaqs } = content;
  const page = options.page ?? "home";
  const baseUrl = normalizeBaseUrl(siteUrl);
  const defaultCanonicalByPage: Record<StructuredDataPage, string> = {
    home: baseUrl,
    services: resolveSiteHref(baseUrl, "/services/"),
    book: resolveSiteHref(baseUrl, "/book/"),
  };
  const canonicalUrl = options.canonicalUrl ?? defaultCanonicalByPage[page];

  const personId = `${baseUrl}#person`;
  const websiteId = `${baseUrl}#website`;
  const serviceId = `${baseUrl}#service`;
  const [firstName, ...rest] = profile.name.split(" ");
  const summary = options.description ?? profile.heroSummary ?? profile.tagline;
  const defaultTitleByPage: Record<StructuredDataPage, string> = {
    home: `${profile.name} — ${profile.role}`,
    services: `${profile.name} — Software Engineering, AI & Consulting Services`,
    book: `${profile.name} — Book a Discovery Call`,
  };
  const pageTitle = options.title ?? defaultTitleByPage[page];
  const alternateNames = profile.nameAliases ?? DEFAULT_ALTERNATE_NAMES;
  const skillItems = skills.flatMap((group) => group.items);
  const knowsAbout = Array.from(new Set([...skillItems, ...ARCHITECTURE_TOPICS]));

  const address = {
    "@type": "PostalAddress",
    addressLocality: "Ratnagiri",
    addressRegion: "Maharashtra",
    addressCountry: "IN",
  };

  const { professionalService, offerRefs } = buildProfessionalServiceNode(
    baseUrl,
    personId,
    alternateNames,
    address,
  );

  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    alternateName: alternateNames,
    givenName: firstName,
    familyName: rest.join(" "),
    jobTitle: profile.role,
    description: profile.heroSummary ?? profile.tagline,
    disambiguatingDescription:
      "Aadesh Gurav (also searched as Adesh Gurav) is a Software Engineer, AI Engineer, and Software Consultant with 4+ years of experience shipping Python (FastAPI, Django), TypeScript/NestJS, Rust, and applied LLM/OCR systems from Ratnagiri, Maharashtra, India.",
    url: baseUrl,
    image: `${baseUrl}og-image.png`,
    address,
    homeLocation: {
      "@type": "Place",
      name: profile.location,
      address,
    },
    knowsAbout,
    sameAs: [
      ...profile.socials.map((social) => social.href),
      ...(contact.calendlyUrl ? [contact.calendlyUrl] : []),
    ],
    subjectOf: {
      "@type": "DigitalDocument",
      name: "Aadesh Gurav — Software Engineer Resume (PDF)",
      url: `${baseUrl}resume.pdf`,
      encodingFormat: "application/pdf",
    },
    hasOccupation: {
      "@type": "Occupation",
      name: profile.role,
      occupationalCategory: "Software Developers",
      skills: skillItems.join(", "),
      occupationLocation: {
        "@type": "Country",
        name: "India",
      },
    },
    makesOffer: offerRefs,
    seeks: {
      "@type": "Demand",
      name: "Remote Software & AI Engineering Roles, Freelance Builds & Consulting",
      description:
        "Open to remote software engineering and AI engineering roles, freelance MVP delivery, and architecture consulting locally in Ratnagiri, Konkan, and Maharashtra or remotely worldwide.",
    },
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: `${profile.name} — Software Engineer, AI Engineer & Consultant`,
    alternateName: alternateNames,
    description: profile.heroSummary ?? profile.tagline,
    url: baseUrl,
    inLanguage: "en-IN",
    publisher: { "@id": personId },
  };

  const pageNode =
    page === "book"
      ? {
          "@type": "ContactPage",
          "@id": `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: pageTitle,
          description: summary,
          dateModified: LAST_MODIFIED,
          isPartOf: { "@id": websiteId },
          about: { "@id": personId },
          author: { "@id": personId },
          mainEntity: { "@id": serviceId },
        }
      : page === "services"
        ? {
            "@type": "WebPage",
            "@id": `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: pageTitle,
            alternateName: "Adesh Gurav — Services & Consulting",
            description: summary,
            dateModified: LAST_MODIFIED,
            isPartOf: { "@id": websiteId },
            about: { "@id": personId },
            author: { "@id": personId },
            mainEntity: { "@id": serviceId },
          }
        : {
            "@type": "ProfilePage",
            "@id": `${baseUrl}#profilepage`,
            url: canonicalUrl,
            name: pageTitle,
            alternateName: "Adesh Gurav — Software Engineer, AI Engineer & Consultant",
            description: summary,
            dateModified: LAST_MODIFIED,
            isPartOf: { "@id": websiteId },
            about: { "@id": personId },
            author: { "@id": personId },
            creator: { "@id": personId },
            mainEntity: { "@id": personId },
          };

  const breadcrumbItems =
    page === "home"
      ? [{ "@type": "ListItem", position: 1, name: "Home", item: baseUrl }]
      : [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: page === "book" ? "Book a call" : "Services & Consulting",
            item: canonicalUrl,
          },
        ];

  const breadcrumbList = {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    itemListElement: breadcrumbItems,
  };

  const projectList = {
    "@type": "ItemList",
    "@id": `${baseUrl}#projects`,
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
        url:
          project.liveUrl ??
          (!project.private && project.repoUrl
            ? project.repoUrl
            : `${baseUrl}#${project.id}`),
        author: { "@id": personId },
        creator: { "@id": personId },
        ...(project.status === "wip" ? { creativeWorkStatus: "In progress" } : {}),
        // Private repositories must not advertise a dead or unauthenticated repo link.
        ...(!project.private && project.repoUrl
          ? { codeRepository: project.repoUrl }
          : {}),
      },
    })),
  };

  const faqPage = {
    "@type": "FAQPage",
    "@id": `${canonicalUrl}#faq`,
    url: canonicalUrl,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    mainEntity: buildFaqEntities(serviceFaqs, page),
  };

  const graph =
    page === "book"
      ? [person, professionalService, website, pageNode, breadcrumbList]
      : page === "services"
        ? [person, professionalService, website, pageNode, breadcrumbList, faqPage]
        : [person, professionalService, website, pageNode, breadcrumbList, projectList, faqPage];

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
