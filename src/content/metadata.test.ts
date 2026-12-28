import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CERTIFICATE_ISSUER, CERTIFICATES, EDUCATION, LANGUAGES_SPOKEN, ROLES } from "./background.ts";
import { caseStudies, modifiedAt, pageModified } from "./pages.ts";
import { profile } from "./profile.ts";
import { projects } from "./projects.ts";
import { skills } from "./skills.ts";
import { sskStories } from "./ssk-stories.ts";

const read = (file: string) => readFileSync(new URL(`../../public/${file}`, import.meta.url), "utf8");
const month = (ym: string) =>
  new Date(`${ym}-15`).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

test("llms.txt and llms-full.txt carry the facts in src/content", () => {
  const facts = [
    ...ROLES.map((r) => `${r.position} (${r.employer}): ${month(r.startDate)} – ${r.endDate ? month(r.endDate) : "present"}`),
    `${EDUCATION.studyType} in ${EDUCATION.area}: ${EDUCATION.university} (${EDUCATION.college}), ${EDUCATION.endDate}`,
    ...CERTIFICATES.map((c) => `${c.name} (${CERTIFICATE_ISSUER}): ${month(c.date)}, certificate no. ${c.number}`),
    `Languages: ${LANGUAGES_SPOKEN.map((l) => l.language).join(", ")}`,
    "Places: Ratnagiri and Mumbai",
    ...skills.flatMap((group) => group.items),
    ...projects.filter((p) => p.show).map((p) => p.name),
    ...profile.socials.map((s) => s.href),
  ];
  for (const file of ["llms.txt", "llms-full.txt"]) {
    const text = read(file);
    assert.deepEqual(facts.filter((fact) => !text.includes(fact)), [], file);
  }
});

test("the AI catalog lists every profile", () => {
  const { sameAs } = JSON.parse(read(".well-known/ai-catalog.json")).publisher;
  assert.deepEqual(sameAs, profile.socials.map((s) => s.href));
});

test("Senderrr's spec count is the same everywhere", () => {
  const count = projects.find((p) => p.id === "senderrr")!.longDescription!.match(/(\d+) spec files/)![1];
  for (const file of ["llms.txt", "llms-full.txt", "services.md"]) {
    assert.match(read(file), new RegExp(`\\b${count} spec files`), file);
  }
});

test("every page date has a time and a zone, or Google rejects it", () => {
  const paths = [...Object.keys(pageModified), ...projects.filter((p) => p.show).map((p) => p.caseStudyUrl || `/projects/${p.id}/`)];
  const dates = [...paths.map((path) => [path, modifiedAt(path)]), ...caseStudies.map((study) => [study.path, study.published])];
  for (const [path, date] of dates) assert.match(date ?? "", /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d([+-]\d\d:\d\d|Z)$/, path);
});

test("every case study has its share image", () => {
  for (const { projectId } of caseStudies) assert.ok(read(`og/${projectId}.png`), projectId);
});

test("SSK stories belong to visible projects and preserve their section links", () => {
  const paths = projects
    .filter((p) => p.show && p.category === "earlier-ssk" && !p.caseStudyUrl)
    .map((p) => `/projects/${p.id}/`);
  for (const [path, story] of Object.entries(sskStories)) {
    assert.ok(paths.includes(path), path);
    const ids = story.sections.map(({ id }) => id);
    assert.ok(ids.includes("how"), path);
    assert.equal(new Set(ids).size, ids.length, path);
  }
});

test("each public project has one card and a matching detail route", () => {
  const visible = projects.filter((project) => project.show);
  assert.equal(new Set(visible.map(({ id }) => id)).size, visible.length);
  for (const project of visible) {
    assert.ok(project.summary?.trim(), project.id);
    const study = caseStudies.find(({ projectId }) => projectId === project.id);
    assert.equal(project.caseStudyUrl, study?.path, project.id);
    if (project.private) assert.equal(project.repoUrl, "", project.id);
  }
});
