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
    "/story": "/",
  },
  integrations: [react()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "always" },
  vite: {
    assetsInclude: ["**/*.wasm"],
    optimizeDeps: {
      exclude: ["jolt-physics", "@recast-navigation/core", "@recast-navigation/three"],
    },
    build: { chunkSizeWarningLimit: 1200, cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"] },
  },
});
