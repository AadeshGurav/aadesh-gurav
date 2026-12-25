import type { APIRoute } from "astro";
import { projectPages } from "@/content";
import { caseStudies, modifiedAt, pageModified } from "@/content/pages";

export const GET: APIRoute = ({ site }) => {
  const paths = [...Object.keys(pageModified), ...caseStudies.map((study) => study.path), ...projectPages.map((page) => page.path)];
  const urls = paths.map((path) => {
    const image =
      path === "/"
        ? `\n    <image:image><image:loc>${new URL("/aadesh-gurav.jpg", site)}</image:loc></image:image>`
        : "";
    return `  <url>\n    <loc>${new URL(path, site)}</loc>\n    <lastmod>${modifiedAt(path)}</lastmod>${image}\n  </url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
