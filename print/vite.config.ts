import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Vite serves the print tools only: the tri-fold brochure (print/brochure/) and the share image (print/share-image/).
 * The website itself is built by Next.js (next.config.ts). The root is the repository, so both pages keep their
 * addresses (/print/brochure/, /print/share-image/) and can import the site's content from src/.
 * `npm run print:dev` previews them; `npm run brochure` and `npm run share-image` export them.
 */
export default defineConfig({
  root: fileURLToPath(new URL("..", import.meta.url)),
  // public/ belongs to the website; the print pages import every file they use
  publicDir: false,
  plugins: [react()],
});
