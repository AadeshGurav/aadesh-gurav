import { profile } from "./profile";
import { skills } from "./skills";
import { projects as rawProjects } from "./projects";
import { timeline } from "./timeline";
import { contact } from "./contact";
import { services, engagementModels, serviceFaqs, serviceAreas } from "./services";
import type { SiteContent } from "./types";

export const content: SiteContent = {
  profile,
  skills,
  contact,
  timeline,
  services,
  engagementModels,
  serviceFaqs,
  serviceAreas,
  projects: rawProjects.filter((p) => p.show).sort((a, b) => a.order - b.order),
};

/** Unfiltered project list (including hidden ones), for the admin editor. */
export const allProjects = rawProjects;

export { timeline, services, engagementModels, serviceFaqs, serviceAreas };

export type {
  SiteContent,
  Profile,
  SkillGroup,
  Project,
  ProjectCategory,
  ProjectMedia,
  TimelineEntry,
  ContactInfo,
  SocialLink,
  ServiceOffering,
  EngagementModel,
  FaqEntry,
  ServiceArea,
} from "./types";
