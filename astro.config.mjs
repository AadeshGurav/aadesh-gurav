import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://aadeshgurav.online",
  output: "static",
  trailingSlash: "always",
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
