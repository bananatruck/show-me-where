import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // GitHub Pages serves this project page from /show-me-where/.
  base: "/show-me-where/",
  plugins: [react()],
  build: {
    // Three pages: landing page at root, the app at /app/, and privacy policy at /privacy/.
    rolldownOptions: {
      input: {
        main: "index.html",
        app: "app/index.html",
        privacy: "privacy/index.html",
      },
    },
  },
  test: {
    environment: "node",
    // Let tests read the stylesheet as text (the contrast test checks its colour tokens).
    css: { include: [/styles\.css/] },
  },
});
