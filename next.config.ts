import type { NextConfig } from "next";

/**
 * The "launch or lunch" gate (src/gate) is off unless the build runs with SITE_GATE=on (its earlier name,
 * VITE_GATE=on, still works). Pages render whatever "#entry" is: the site itself (src/entry/site.tsx) or, in a gated
 * build, the gate (src/entry/gate.tsx), which downloads the site only after unlock. A normal build therefore ships no
 * gate code at all. See README › Construction gate.
 */
const gateOn = process.env.SITE_GATE === "on" || process.env.VITE_GATE === "on";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  // `next dev` would otherwise write an AGENTS.md into the repository (rules for coding agents, and reminders to
  // upgrade Next.js when a security fix is out). CLAUDE.md is this project's notes file, so both are off: check for
  // Next.js updates with `npm outdated` / `npm audit` instead.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // An imported photo is just its address (a fingerprinted file under /_next/static/media/), as the content files
  // expect — not Next's image object, which would also put a blur placeholder for every photo into the scripts.
  // The photos are exported at the sizes the page uses (README › Imagery), so they are plain <img> tags.
  images: { disableStaticImages: true },
  turbopack: {
    rules: { "*.webp": { type: "asset" } },
    // (tsconfig.json also maps "#entry", to the site: that one is for the type-checker and editors — the build
    // follows this alias, which scripts/checks/gate.cjs verifies in both directions)
    resolveAlias: { "#entry": gateOn ? "./src/entry/gate.tsx" : "./src/entry/site.tsx" },
  },
  async rewrites() {
    return {
      // The Bangla page is kept, unlinked, at /?lang=bn (README › Language). It is pre-rendered as /bn, and this
      // serves that page under the old address — before the home page itself is matched.
      beforeFiles: [{ source: "/", has: [{ type: "query", key: "lang", value: "bn" }], destination: "/bn" }],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // …and /bn on its own goes to that address, so the Bangla page has one URL
      { source: "/bn", destination: "/?lang=bn", permanent: false },
      // the page's file name from when the site was a single HTML file
      { source: "/index.html", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
