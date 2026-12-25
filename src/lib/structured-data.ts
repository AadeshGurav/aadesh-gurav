import { content } from "@/content";
import { caseStudies, caseStudyAt, modifiedAt } from "@/content/pages";
import {
  buildFaqEntities,
  buildProfessionalServiceNode,
  normalizeBaseUrl,
  resolveSiteHref,
} from "./structured-data-services";

const ARCHITECTURE_TOPICS = [
  "Applied AI",
  "LLM Engineering",
  "Vision-Language Models",
  "Multimodal AI",
  "RAG",
  "Prompt Engineering",
  "Structured Generation",
  "LLM Integration",
  "Schema Validation",
  "Confidence-Based Validation",
  "Cross-Model Verification",
  "Human-in-the-Loop Workflows",
  "AI Evaluation",
  "Distributed Systems",
  "Multi-Tenancy",
  "Polyglot Persistence",
  "Offline-First Architecture",
  "BPMN 2.0",
  "Transactional Outbox",
  "Idempotency",
  "OCR Document Pipelines",
  "Fail-Closed Systems",
  "API Design",
  "React",
  "Flutter",
  "Workflow Automation",
  "Forward Deployed Engineering",
];

const DEFAULT_ALTERNATE_NAMES = ["Adesh Gurav", "Aadesh", "Adesh", "AadeshGurav"];

const UNIVERSITY = { "@type": "CollegeOrUniversity", name: "University of Mumbai" };
/** Public résumé facts the pages don't show. Keep in step with the résumé PDF and llms-full.txt. */
const BACKGROUND = {
  knowsLanguage: ["en", "hi", "mr"],
  alumniOf: [
    UNIVERSITY,
    { "@type": "CollegeOrUniversity", name: "Gogate Jogalekar College, Ratnagiri" },
    {
      "@type": "OrganizationRole",
      roleName: "Software Engineer",
      startDate: "2022-02",
      endDate: "2026-12",
      alumniOf: { "@type": "Organization", name: "SSK Innovations" },
    },
  ],
  hasCredential: [
    {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "degree",
      name: "Bachelor of Science in Computer Science",
      recognizedBy: UNIVERSITY,
    },
    ...[
      ["Python with Data Structures, Databases and Data Science", "2021-05"],
      ["MySQL 8.x with PL/SQL Database Programming", "2021-10"],
      ["Django 3.x Framework & Django REST API", "2022-03"],
    ].map(([name, datePublished]) => ({
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "certificate",
      name,
      datePublished,
      recognizedBy: { "@type": "Organization", name: "Kamal Classes" },
    })),
  ],
};

export type StructuredDataPage = "home" | "services" | "book" | "case-studies" | "case-study" | "flight";

const CRUMB: Partial<Record<StructuredDataPage, string>> = {
  book: "Book a call",
  services: "Services & Consulting",
  "case-studies": "Case studies",
  flight: "Konkan Coastal Flight",
};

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
  const { profile, skills, projects, serviceFaqs } = content;
  const page = options.page ?? "home";
  const baseUrl = normalizeBaseUrl(siteUrl);
  const defaultCanonicalByPage: Record<StructuredDataPage, string> = {
    home: baseUrl,
    services: resolveSiteHref(baseUrl, "/services/"),
    book: resolveSiteHref(baseUrl, "/book/"),
    "case-studies": resolveSiteHref(baseUrl, "/projects/"),
    "case-study": resolveSiteHref(baseUrl, "/projects/auto-ballooning/"),
    flight: resolveSiteHref(baseUrl, "/flight/"),
  };
  const canonicalUrl = options.canonicalUrl ?? defaultCanonicalByPage[page];
  const path = new URL(canonicalUrl).pathname;
  const study = caseStudyAt(path);
  const dateModified = modifiedAt(path);

  const personId = `${baseUrl}#person`;
  const websiteId = `${baseUrl}#website`;
  const serviceId = `${baseUrl}#service`;
  const [firstName, ...rest] = profile.name.split(" ");
  const summary = options.description ?? profile.heroSummary ?? profile.tagline;
  const defaultTitleByPage: Record<StructuredDataPage, string> = {
    home: `${profile.name} — ${profile.role}`,
    services: `${profile.name} — Applied AI, Python Backend & Consulting Services`,
    book: `${profile.name} — Book a Discovery Call`,
    "case-studies": `Case Studies | ${profile.name}`,
    "case-study": study?.title ?? profile.name,
    flight: `Konkan Coastal Flight | ${profile.name}`,
  };
  const pageTitle = options.title ?? defaultTitleByPage[page];
  const alternateNames = profile.nameAliases ?? DEFAULT_ALTERNATE_NAMES;
  const skillItems = skills.flatMap((group) => group.items);
  const knowsAbout = Array.from(new Set([...skillItems, ...ARCHITECTURE_TOPICS]));
  const resumeHref = resolveSiteHref(
    baseUrl,
    profile.resumeUrl ?? "/Aadesh_Gurav_AI_Engineer_v2.pdf",
  );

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
      "Aadesh Gurav (also searched as Adesh Gurav) is an Applied AI Engineer with nearly 5 years of software engineering experience shipping multimodal LLM pipelines (Claude, Gemini, Ollama), RAG workflows, and resilient Python (FastAPI, Django, Celery) and distributed backend systems from Ratnagiri / Mumbai, India. Not the actor Adarsh Gourav.",
    url: baseUrl,
    // A real photo or nothing: a graphic here lets search engines fill in a namesake's face.
    ...(profile.avatarUrl ? { image: resolveSiteHref(baseUrl, profile.avatarUrl) } : {}),
    address,
    homeLocation: {
      "@type": "Place",
      name: profile.location,
      address,
    },
    knowsAbout,
    ...BACKGROUND,
    sameAs: profile.socials.map((social) => social.href),
    subjectOf: {
      "@type": "DigitalDocument",
      name: "Aadesh Gurav — Applied AI Engineer Resume (PDF)",
      url: resumeHref,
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
      name: "Applied AI, Forward Deployed & Software Engineer Roles",
      description:
        profile.availabilityNote ??
        "Open to full-time Applied AI Engineer, AI Engineer, LLM Engineer, Forward Deployed Engineer (FDE), Software Engineer (SDE), and AI Backend Engineer roles — remote worldwide, hybrid, or on-site.",
    },
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: `${profile.name} — Applied AI Engineer & Python Backend Engineer`,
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
          dateModified,
          isPartOf: { "@id": websiteId },
          about: { "@id": personId },
          author: { "@id": personId },
          mainEntity: { "@id": serviceId },
        }
      : page === "case-study"
        ? {
            "@type": "TechArticle",
            "@id": `${canonicalUrl}#article`,
            url: canonicalUrl,
            headline: study?.title ?? pageTitle,
            name: pageTitle,
            description: summary,
            image: resolveSiteHref(baseUrl, "/og-image.png"),
            datePublished: study?.published,
            dateModified,
            inLanguage: "en",
            isPartOf: { "@id": websiteId },
            mainEntityOfPage: canonicalUrl,
            author: { "@type": "Person", "@id": personId, name: profile.name, url: baseUrl },
            publisher: { "@id": personId },
          }
        : page === "case-studies" || page === "flight"
        ? {
            "@type": page === "flight" ? "WebPage" : "CollectionPage",
            "@id": `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: pageTitle,
            description: summary,
            dateModified,
            isPartOf: { "@id": websiteId },
            author: { "@id": personId },
            ...(page === "case-studies"
              ? {
                  mainEntity: {
                    "@type": "ItemList",
                    itemListElement: caseStudies.map((item, index) => ({
                      "@type": "ListItem",
                      position: index + 1,
                      name: item.title,
                      url: resolveSiteHref(baseUrl, item.path),
                    })),
                  },
                }
              : {}),
          }
        : page === "services"
        ? {
            "@type": "WebPage",
            "@id": `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: pageTitle,
            alternateName: "Adesh Gurav — Applied AI & Backend Services",
            description: summary,
            dateModified,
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
            alternateName: "Adesh Gurav — Applied AI Engineer & Python Backend Engineer",
            description: summary,
            dateModified,
            isPartOf: { "@id": websiteId },
            about: { "@id": personId },
            author: { "@id": personId },
            creator: { "@id": personId },
            mainEntity: { "@id": personId },
          };

  const breadcrumbItems =
    page === "home"
      ? [{ "@type": "ListItem", position: 1, name: "Home", item: baseUrl }]
      : page === "case-study"
        ? [
            { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
            { "@type": "ListItem", position: 2, name: "Case studies", item: `${baseUrl}projects/` },
            { "@type": "ListItem", position: 3, name: study?.name ?? pageTitle, item: canonicalUrl },
          ]
        : [
            { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
            {
              "@type": "ListItem",
              position: 2,
              name: CRUMB[page] ?? pageTitle,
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
    name: "Selected AI & Backend Systems",
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: project.name,
        description: project.description,
        programmingLanguage: project.stack,
        url: project.caseStudyUrl
          ? resolveSiteHref(baseUrl, project.caseStudyUrl)
          : project.liveUrl ??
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
    page !== "home" && page !== "services"
      ? [person, professionalService, website, pageNode, breadcrumbList]
      : page === "services"
        ? [person, professionalService, website, pageNode, breadcrumbList, faqPage]
        : [person, professionalService, website, pageNode, breadcrumbList, projectList, faqPage];

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
