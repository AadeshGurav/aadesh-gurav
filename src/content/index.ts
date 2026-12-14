import { profile } from "./profile";
import { skills } from "./skills";
import { projects as rawProjects } from "./projects";
import { timeline } from "./timeline";
import { contact } from "./contact";
import type { SiteContent } from "./types";

export const content: SiteContent = {
  profile,
  skills,
  contact,
  timeline,
  projects: rawProjects.filter((p) => p.show).sort((a, b) => a.order - b.order),
};

/** Unfiltered project list (including hidden ones), for the admin editor. */
export const allProjects = rawProjects;

export { timeline };

export type {
  SiteContent,
  Profile,
  SkillGroup,
  Project,
  TimelineEntry,
  ContactInfo,
  SocialLink,
} from "./types";
