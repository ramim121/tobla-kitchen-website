// Save the site's link preview (print/share-image/) as public/og-image.jpg — `npm run share-image`.
//
// Facebook, WhatsApp, LinkedIn and X show it when someone shares the site (SHARE_IMAGE in src/lib/seo.ts, 1200 × 630).
// They cache it by URL: after saving a new one, bump the ?v= on SHARE_IMAGE.
//
// Needs Playwright with Chromium (`require("playwright")`) and Python 3 with Pillow.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "public/og-image.jpg");
const SIZE = { width: 1200, height: 630 };
/** WhatsApp can leave out preview images over about 300 KB */
const MAX_KB = 300;
/** the card's fonts: a card set in a fallback font would otherwise save without complaint */
const FONTS = ["Jost Variable"];

// rendered at 2× and scaled down with Lanczos (smoother text, rim and photo than a 1× screenshot);
// full-resolution colour (4:4:4) keeps the orange headline crisp
const SHRINK = `
import sys
from PIL import Image
src, dst, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
Image.open(src).convert("RGB").resize((w, h), Image.LANCZOS).save(dst, "JPEG", quality=88, optimize=True, subsampling=0)
`;

const tmp = mkdtempSync(join(tmpdir(), "share-image-"));
const server = await createServer({ root, configFile: join(root, "print/vite.config.ts"), logLevel: "error", server: { port: 0, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto(`${base}/print/share-image/`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 60_000 });

  const loaded = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family.replace(/["']/g, "")),
  );
  const missing = FONTS.filter((f) => !loaded.includes(f));
  if (missing.length) throw new Error(`fonts not loaded: ${missing.join(", ")}`);

  const png = join(tmp, "card.png");
  await page.screenshot({ path: png });
  execFileSync("python3", ["-I", "-c", SHRINK, png, OUT, String(SIZE.width), String(SIZE.height)], { stdio: "inherit" });

  const kb = Math.round(statSync(OUT).size / 1024);
  console.log(`  ${relative(root, OUT)}  ${kb} KB  ${SIZE.width}×${SIZE.height}`);
  if (kb > MAX_KB) throw new Error(`${relative(root, OUT)} is ${kb} KB: keep it under ${MAX_KB} KB for WhatsApp`);
  console.log("  Bump the ?v= on SHARE_IMAGE in src/lib/seo.ts so Facebook and WhatsApp fetch the new one.");
} finally {
  await browser.close();
  await server.close();
  rmSync(tmp, { recursive: true, force: true });
}
