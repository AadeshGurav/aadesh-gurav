export interface SocialLink {
  label: string;
  href: string;
  icon?: "github" | "linkedin" | "instagram" | "mail";
}

export interface Profile {
  name: string;
  nameAliases?: string[];
  alternateNote?: string;
  role: string;
  location: string;
  tagline: string;
  heroHeadline?: string;
  heroSummary?: string;
  bio: string[];
  avatarUrl?: string;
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
  description: string;
  longDescription?: string;
  stack: string[];
  repoUrl: string;
  /** A private repository: the page says so and links nowhere. */
  private?: boolean;
  liveUrl?: string;
  highlight?: string;
  show: boolean;
  order: number;
  /** Undefined/"live" = shipped. "wip" renders a WIP chip on the card. */
  status?: "wip" | "live";
  media?: ProjectMedia;
}

export interface ContactInfo {
  email: string;
  phone?: string;
  socials: SocialLink[];
  availability?: string;
}

export interface SiteContent {
  profile: Profile;
  skills: SkillGroup[];
  projects: Project[];
  timeline: TimelineEntry[];
  contact: ContactInfo;
}
