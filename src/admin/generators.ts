import type { Project, Profile, SkillGroup } from "@/content/types";

/** Escapes a string for safe embedding inside a double-quoted TS string. */
function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/** Produces ready-to-paste content for src/content/projects.ts. */
export function generateProjectsFile(projects: Project[]): string {
  const entries = projects
    .map((p) => {
      const lines = [
        `  {`,
        `    id: "${esc(p.id)}",`,
        `    name: "${esc(p.name)}",`,
      ];
      if (p.category) lines.push(`    category: "${esc(p.category)}",`);
      if (p.deploymentLabel) lines.push(`    deploymentLabel: "${esc(p.deploymentLabel)}",`);
      if (p.summary) lines.push(`    summary: "${esc(p.summary)}",`);
      lines.push(`    description: "${esc(p.description)}",`);
      if (p.longDescription) lines.push(`    longDescription: "${esc(p.longDescription)}",`);
      lines.push(`    stack: [${p.stack.map((t) => `"${esc(t)}"`).join(", ")}],`);
      if (p.metrics?.length) {
        lines.push(`    metrics: [${p.metrics.map((m) => `"${esc(m)}"`).join(", ")}],`);
      }
      lines.push(`    repoUrl: "${esc(p.repoUrl)}",`);
      if (p.private) lines.push(`    private: true,`);
      if (p.liveUrl) lines.push(`    liveUrl: "${esc(p.liveUrl)}",`);
      if (p.caseStudyUrl) lines.push(`    caseStudyUrl: "${esc(p.caseStudyUrl)}",`);
      if (p.highlight) lines.push(`    highlight: "${esc(p.highlight)}",`);
      lines.push(`    show: ${p.show},`);
      lines.push(`    order: ${p.order},`);
      if (p.status) lines.push(`    status: "${esc(p.status)}",`);
      if (p.media) {
        const alt = p.media.alt ? `, alt: "${esc(p.media.alt)}"` : "";
        lines.push(`    media: { kind: "${p.media.kind}", value: "${esc(p.media.value)}"${alt} },`);
      }
      lines.push(`  },`);
      return lines.join("\n");
    })
    .join("\n");

  return `import type { Project } from "./types";

/**
 * The full project list. Toggle \`show\` to feature/hide a project; \`order\`
 * controls display order (lower = first). New entries default to
 * \`show: false\` until real content is written for them — see README.md.
 */
export const projects: Project[] = [
${entries}
];
`;
}

/** Produces ready-to-paste content for src/content/profile.ts. */
export function generateProfileFile(profile: Profile): string {
  const bioLines = profile.bio.map((b) => `    "${esc(b)}",`).join("\n");
  const socialLines = profile.socials
    .map((s) => `    { label: "${esc(s.label)}", href: "${esc(s.href)}"${s.icon ? `, icon: "${s.icon}"` : ""} },`)
    .join("\n");
  const aliasesLine = profile.nameAliases?.length
    ? `\n  nameAliases: [${profile.nameAliases.map((a) => `"${esc(a)}"`).join(", ")}],`
    : "";
  const alternateLine = profile.alternateNote ? `\n  alternateNote: "${esc(profile.alternateNote)}",` : "";
  const positioningLine = profile.positioningLine
    ? `\n  positioningLine: "${esc(profile.positioningLine)}",`
    : "";
  const availabilityLine = profile.availabilityNote
    ? `\n  availabilityNote: "${esc(profile.availabilityNote)}",`
    : "";
  const headlineLine = profile.heroHeadline ? `\n  heroHeadline: "${esc(profile.heroHeadline)}",` : "";
  const summaryLine = profile.heroSummary ? `\n  heroSummary: "${esc(profile.heroSummary)}",` : "";
  const phoneLine = profile.phone ? `\n  phone: "${esc(profile.phone)}",` : "";
  const avatarLine = profile.avatarUrl ? `\n  avatarUrl: "${esc(profile.avatarUrl)}",` : "";
  const resumeLine = profile.resumeUrl ? `\n  resumeUrl: "${esc(profile.resumeUrl)}",` : "";

  return `import type { Profile } from "./types";

export const profile: Profile = {
  name: "${esc(profile.name)}",${aliasesLine}${alternateLine}
  role: "${esc(profile.role)}",
  location: "${esc(profile.location)}",${positioningLine}${availabilityLine}
  tagline: "${esc(profile.tagline)}",${headlineLine}${summaryLine}
  bio: [
${bioLines}
  ],
  socials: [
${socialLines}
  ],
  email: "${esc(profile.email)}",${phoneLine}${avatarLine}${resumeLine}
};
`;
}

/** Produces ready-to-paste content for src/content/skills.ts. */
export function generateSkillsFile(skills: SkillGroup[]): string {
  const groups = skills
    .map(
      (g) =>
        `  { category: "${esc(g.category)}", items: [${g.items.map((i) => `"${esc(i)}"`).join(", ")}] },`
    )
    .join("\n");

  return `import type { SkillGroup } from "./types";

export const skills: SkillGroup[] = [
${groups}
];
`;
}
