import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained index.html: inline JS and CSS, no CDN, no external requests (site rule 3).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: { outDir: "dist", assetsInlineLimit: 100000000, cssCodeSplit: false, chunkSizeWarningLimit: 5000 },
  define: { "process.env": "{}" },
});
