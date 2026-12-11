import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://aadeshgurav.online",
  output: "static",
  integrations: [react()],
  devToolbar: { enabled: false },
  // three.js is one lazy chunk (~130 KB gzipped), loaded on idle after the page paints.
  vite: { build: { chunkSizeWarningLimit: 600 } },
});
