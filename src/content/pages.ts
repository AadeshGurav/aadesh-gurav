/**
 * The one place for page dates and the case study list. The /projects/ page,
 * breadcrumbs, JSON-LD, Open Graph tags and sitemap.xml all read it.
 *
 * Dates need a time and a zone: Google rejects "2026-12-25" for dateModified.
 * Change `modified` only when the page's content really changes.
 *
 * To add a case study: create its page, then add it to `caseStudies`, newest first.
 */
export interface CaseStudy {
  path: string;
  /** Short name for breadcrumbs. */
  name: string;
  title: string;
  kind: string;
  summary: string;
  result: string;
  published: string;
  modified: string;
  /** Project in projects.ts that this page is about. */
  projectId: string;
}

export const caseStudies: CaseStudy[] = [
  {
    path: "/projects/whatsapp-broadcast-automation/",
    name: "WhatsApp Broadcast Automation",
    title: "Automating WhatsApp broadcasts to 175–200 groups",
    kind: "Client project",
    summary:
      "A news publisher needed six people to post every article by hand. Senderrr does it at a careful pace, and this page covers the bug that sent messages twice.",
    result: "6 people down to 1",
    published: "2026-12-26T01:18:00+05:30",
    modified: "2026-12-26T01:18:00+05:30",
    projectId: "senderrr",
  },
  {
    path: "/projects/frappe-mongodb-neo4j/",
    name: "Frappe with MongoDB and Neo4j",
    title: "How to connect Frappe to MongoDB and Neo4j",
    kind: "Open-source guide",
    summary:
      "How to keep a record's row in MariaDB, its flexible fields in MongoDB and its relationships in Neo4j without forking Frappe, and when not to.",
    result: "One record, three databases",
    published: "2026-12-26T01:18:00+05:30",
    modified: "2026-12-26T01:18:00+05:30",
    projectId: "polystore",
  },
  {
    path: "/projects/auto-ballooning/",
    name: "Auto-Ballooning",
    title: "AI auto-ballooning for engineering drawings",
    kind: "In-house product at SSK Innovations",
    summary:
      "A vision-LLM pipeline finds and numbers every dimension on a drawing, checks its own weak answers with a second model, and waits for a person to approve.",
    result: "0.96 precision, 0.88 recall in an early test on 4 drawings",
    published: "2026-12-18T01:38:10+05:30",
    modified: "2026-12-26T01:18:00+05:30",
    projectId: "auto-ballooning",
  },
];

/** Every other indexable page, with when its content last changed. */
export const pageModified: Record<string, string> = {
  "/": "2026-12-26T02:11:00+05:30",
  "/projects/": "2026-12-26T03:00:00+05:30",
  "/services/": "2026-12-26T03:00:00+05:30",
  "/book/": "2026-12-20T02:16:00+05:30",
  "/flight/": "2026-12-16T17:08:07+05:30",
};

export const caseStudyAt = (path: string) => caseStudies.find((study) => study.path === path);
/** When the generated /projects/<id>/ pages last changed. */
const projectPagesModified = "2026-12-26T03:00:00+05:30";
export const modifiedAt = (path: string) =>
  caseStudyAt(path)?.modified ?? pageModified[path] ?? (path.startsWith("/projects/") ? projectPagesModified : undefined);
