import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://aadeshgurav.online",
  output: "static",
  trailingSlash: "always",
  // Old public URLs. The static build emits a meta-refresh page with a canonical link for each.
  redirects: {
    "/projects/ssk-auto-ballooning": "/projects/auto-ballooning/",
    "/drive": "/flight/",
  },
  integrations: [react()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "always" },
  vite: {
    assetsInclude: ["**/*.wasm"],
    optimizeDeps: {
      exclude: ["jolt-physics", "@recast-navigation/core", "@recast-navigation/three"],
    },
    build: { chunkSizeWarningLimit: 1200 },
  },
});
