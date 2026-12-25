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
  "Workflow Automation",
  "Forward Deployed Engineering",
];

const DEFAULT_ALTERNATE_NAMES = ["Adesh Gurav", "Aadesh", "Adesh", "AadeshGurav"];

const UNIVERSITY = { "@type": "CollegeOrUniversity", name: "University of Mumbai" };
/** Tags in a project's `stack` that are languages. Everything else is a framework, store or technique. */
const LANGUAGES = new Set(["Python", "TypeScript", "JavaScript", "Dart", "Rust", "SQL", "Shell"]);

/** Work history as on LinkedIn and the résumé. No endDate means current. */
const ROLES = [
  {
    roleName: "Freelance Software Engineer",
    startDate: "2025-03",
    description:
      "Independent work for government and commercial clients: the GPOSR property and water tax portal for the Ratnagiri District Administration, WhatsApp broadcast automation for a news publisher, and a school canteen coupon app.",
  },
  {
    roleName: "Open Source Maintainer & Systems Engineer",
    startDate: "2023-01",
    description:
      "Maintains FastAPI Foundation, polystore (MongoDB and Neo4j for Frappe) and NebulaDB, an experimental document database in Rust.",
  },
  {
    roleName: "Software Engineer, SSK Innovations",
    startDate: "2022-02",
    endDate: "2026-12",
    description:
      "Built Auto-Ballooning (vision-LLM inspection of engineering drawings), PLM Lite, Clock App, a BPMN 2.0 workflow engine that cut workflow implementation time by 60%, a crane costing engine for Sparkline Equipments that cut manual estimation time by 70%, and CAE/CAD middleware for Matplus GmbH in Germany.",
  },
];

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
      dateCreated: "2022",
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
  const studyProject = projects.find((project) => project.id === study?.projectId);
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
  const knowsAbout = Array.from(
    new Set([...skillItems, ...projects.flatMap((project) => project.stack), ...ARCHITECTURE_TOPICS]),
  );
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
    hasOccupation: [
      {
        "@type": "Occupation",
        name: profile.role,
        occupationalCategory: "15-1252.00 Software Developers",
        skills: skillItems.join(", "),
        occupationLocation: { "@type": "Country", name: "India" },
      },
      ...ROLES.map((role) => ({
        "@type": "Role",
        ...role,
        hasOccupation: { "@type": "Occupation", name: role.roleName.split(",")[0] },
      })),
    ],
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
            ...(studyProject
              ? {
                  about: { "@type": "CreativeWork", "@id": `${baseUrl}#${studyProject.id}`, name: studyProject.name },
                  keywords: studyProject.stack.join(", "),
                }
              : {}),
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
    itemListElement: projects.map((project, index) => {
      const article = caseStudies.find((item) => item.projectId === project.id);
      const page = article?.path ?? project.caseStudyUrl;
      const repo = project.private ? undefined : project.repoUrl || undefined;
      const languages = project.stack.filter((tag) => LANGUAGES.has(tag));
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          // Source code only where there is source to read.
          "@type": repo ? "SoftwareSourceCode" : "CreativeWork",
          "@id": `${baseUrl}#${project.id}`,
          name: project.name,
          abstract: project.summary,
          description: [
            project.schemaDescription ?? project.description,
            ...(project.metrics ?? []).map((metric) => `${metric}.`),
          ].join(" "),
          keywords: project.stack.join(", "),
          url: page ? resolveSiteHref(baseUrl, page) : (project.liveUrl ?? repo ?? `${baseUrl}#${project.id}`),
          author: { "@id": personId },
          ...(project.status === "wip" ? { creativeWorkStatus: "In progress" } : {}),
          ...(repo ? { codeRepository: repo, programmingLanguage: languages } : {}),
        },
      };
    }),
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
        : // No FAQ here: Google only allows marking up text the page shows, and home has no FAQ.
          [person, professionalService, website, pageNode, breadcrumbList, projectList];

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
