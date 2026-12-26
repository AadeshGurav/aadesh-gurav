import { caseStudies } from "./pages";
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

/**
 * Shown projects that get a generated page at /projects/<id>/. A hand-written
 * case study replaces it. Hidden entries have too little written for a page.
 */
export const projectPages = content.projects
  .filter((project) => !caseStudies.some((study) => study.projectId === project.id))
  .map((project) => ({ project, path: `/projects/${project.id}/` }));

/** The illustrated home gallery and its stack filter only cover the featured work. */
export const homeProjects = content.projects.filter((project) => project.category !== "earlier-ssk");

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
