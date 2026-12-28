export interface SocialLink {
  label: string;
  href: string;
  icon?: "github" | "linkedin" | "instagram" | "mail";
}

export type ProjectCategory =
  | "applied-ai"
  | "backend-distributed"
  | "freelance"
  | "open-source-experimental";

export interface Profile {
  name: string;
  nameAliases?: string[];
  alternateNote?: string;
  role: string;
  location: string;
  positioningLine?: string;
  availabilityNote?: string;
  tagline: string;
  heroHeadline?: string;
  heroSummary?: string;
  bio: string[];
  avatarUrl?: string;
  resumeUrl?: string;
  socials: SocialLink[];
  email: string;
  phone?: string;
}

export interface TimelineEntry {
  id: string;
  period: string;
  title: string;
  summary: string;
  highlights?: string[];
  tags?: string[];
  projectIds?: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface ProjectMedia {
  kind: "icon" | "gradient" | "image" | "video";
  value: string;
  alt?: string;
}

export interface Project {
  id: string;
  name: string;
  category?: ProjectCategory;
  deploymentLabel?: string;
  /** One plain sentence for the Work list: what it does, for someone who has never heard of it. */
  summary?: string;
  /** One result worth stating in the open, with its caveat. */
  highlight?: string;
  description: string;
  /** Replaces `description` in JSON-LD only, where the page wording is not accurate enough for machines. */
  schemaDescription?: string;
  longDescription?: string;
  stack: string[];
  metrics?: string[];
  repoUrl: string;
  /** A private repository: the page says so and links nowhere. */
  private?: boolean;
  liveUrl?: string;
  caseStudyUrl?: string;
  show: boolean;
  order: number;
  /** Undefined/"live" = shipped. "wip" adds "in progress" to the project's label. */
  status?: "wip" | "live";
  media?: ProjectMedia;
}

export interface ContactInfo {
  email: string;
  phone?: string;
  calendlyUrl?: string;
  socials: SocialLink[];
  availability?: string;
}

export interface ServiceOffering {
  id: string;
  title: string;
  category: string;
  summary: string;
  example: { label: string; href: string };
  idealFor: string;
  /** Canonical path + hash for this service on the site, e.g. "/services/#backend-engineering". */
  url: string;
}

export interface EngagementModel {
  id: string;
  title: string;
  summary: string;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  scope?: "all" | "home" | "services";
}

export interface ServiceArea {
  id: string;
  name: string;
  type: "City" | "Region" | "State" | "Country" | "Global";
  description?: string;
  region?: string;
  country?: string;
}

export interface SiteContent {
  profile: Profile;
  skills: SkillGroup[];
  projects: Project[];
  timeline: TimelineEntry[];
  contact: ContactInfo;
  services: ServiceOffering[];
  engagementModels: EngagementModel[];
  serviceFaqs: FaqEntry[];
  serviceAreas: ServiceArea[];
}

export interface CaseStudyMetric {
  value: string;
  label: string;
  caveat: string;
}

export interface CaseStudySection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  code?: string;
}
