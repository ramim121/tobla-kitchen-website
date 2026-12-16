import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

// self-hosted fonts: Jost for Latin (./fonts.ts preloads its main file; globals.css adds the rest) and, for the
// Bangla page, Anek Bangla (headings) and Noto Sans Bengali (text) — fetched only when Bangla text is on the page
import "@fontsource-variable/anek-bangla/wght.css";
import "@fontsource-variable/noto-sans-bengali/wght.css";
import "./globals.css";

import { GATED } from "#entry";
import { Analytics } from "../components/analytics/Analytics";
import { CONTACT } from "../content/site";
import { siteMetadata } from "../lib/seo";
import { jostLatin } from "./fonts";

/** the gate's page colour (src/gate/ConstructionGate.tsx): a gated build paints it before any JS runs */
const GATE_BG = "#231f20";

/**
 * For a browser with JavaScript switched off. The server's HTML already holds the whole page, but the parts motion
 * reveals on scroll start out transparent; these rules show them, let the ingredient cards scroll by hand, and —
 * since the enquiry form cannot be sent without JavaScript — put the phone number and email where its button was.
 */
const WITHOUT_JAVASCRIPT = `
[style*="opacity:0"]{opacity:1!important;transform:none!important}
.mark-hl{background-size:100% 100%}
[data-ingredient-viewport]{overflow-x:auto}
#enquiry form button[type=submit]{display:none}
#enquiry form::after{content:"This form needs JavaScript. Please call ${CONTACT.phoneDisplay.en} or email ${CONTACT.email}.";display:block;margin-top:1.5rem;font-weight:600}
`;

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: GATED ? GATE_BG : "#ffffff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const paint = GATED ? { background: GATE_BG } : undefined;
  return (
    // the Bangla page sets lang="bn" before React starts (src/app/bn/page.tsx), and the gate repaints the page
    <html lang="en" className={jostLatin.variable} style={paint} suppressHydrationWarning>
      <body style={paint}>
        <noscript>
          <style>{WITHOUT_JAVASCRIPT}</style>
        </noscript>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
