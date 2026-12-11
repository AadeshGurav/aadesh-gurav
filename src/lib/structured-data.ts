import { content } from "@/content";

/**
 * schema.org graph for the home page, generated from src/content so it
 * cannot drift from what the page shows. The email address is deliberately
 * left out: structured data is scraped wholesale.
 */
export function buildStructuredData(siteUrl: string) {
  const { profile, skills, projects } = content;
  const personId = `${siteUrl}#person`;
  const websiteId = `${siteUrl}#website`;
  const [firstName, ...rest] = profile.name.split(" ");

  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    givenName: firstName,
    familyName: rest.join(" "),
    jobTitle: "Backend Engineer",
    url: siteUrl,
    image: `${siteUrl}og-image.png`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ratnagiri",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    knowsAbout: skills.flatMap((group) => group.items),
    sameAs: profile.socials.map((social) => social.href),
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: `${profile.name} | Backend Engineer`,
    url: siteUrl,
    inLanguage: "en-IN",
    publisher: { "@id": personId },
  };

  const profilePage = {
    "@type": "ProfilePage",
    "@id": `${siteUrl}#profilepage`,
    url: siteUrl,
    name: `${profile.name} | Backend Engineer`,
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": personId },
  };

  const projectList = {
    "@type": "ItemList",
    name: "Projects",
    itemListElement: projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: project.name,
        description: project.description,
        programmingLanguage: project.stack,
        author: { "@id": personId },
        // Private repositories must not advertise a (dead) repo link.
        ...(!project.private && project.repoUrl ? { codeRepository: project.repoUrl } : {}),
      },
    })),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [person, website, profilePage, projectList],
  };
}
