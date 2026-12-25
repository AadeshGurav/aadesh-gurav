import type { APIRoute } from "astro";
import { content } from "@/content";
import { CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, ROLES } from "@/content/background";

/** jsonresume.org schema, generated from src/content so it cannot drift from the site. */
export const GET: APIRoute = ({ site }) => {
  const { profile, skills, projects } = content;
  const url = (path: string) => new URL(path, site).href;
  const resume = {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: profile.name,
      label: profile.role,
      image: url(profile.avatarUrl!),
      email: profile.email,
      phone: profile.phone,
      url: url("/"),
      summary: profile.tagline,
      location: { city: "Ratnagiri", region: "Maharashtra", countryCode: "IN" },
      profiles: profile.socials.map((social) => ({ network: social.label, url: social.href })),
    },
    work: ROLES.map(({ employer, position, startDate, endDate, description }) => ({
      name: employer,
      position,
      startDate,
      ...(endDate ? { endDate } : {}),
      summary: description,
    })),
    education: [
      {
        institution: `${EDUCATION.university} (${EDUCATION.college})`,
        area: EDUCATION.area,
        studyType: EDUCATION.studyType,
        endDate: EDUCATION.endDate,
      },
    ],
    // The schema's `date` wants a day, which is not on record, so the month goes in `issued`.
    certificates: CERTIFICATES.map(({ name, date }) => ({ name, issuer: CERTIFICATE_ISSUER, issued: date })),
    skills: skills.map((group) => ({ name: group.category, keywords: group.items })),
    languages: LANGUAGES_SPOKEN.map(({ language }) => ({ language })),
    projects: projects
      .filter((project) => project.show)
      .sort((a, b) => a.order - b.order)
      .map((project) => {
        const link = project.caseStudyUrl ? url(project.caseStudyUrl) : !project.private && project.repoUrl;
        return {
          name: project.name,
          description: project.schemaDescription ?? project.description,
          keywords: project.stack,
          ...(link ? { url: link } : {}),
        };
      }),
  };
  return new Response(JSON.stringify(resume, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
