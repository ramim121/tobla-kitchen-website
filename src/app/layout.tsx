import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";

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
 * Runs before the page's own scripts have loaded — a few seconds on a slow phone, during which the server's HTML is
 * already on screen but React is not yet listening:
 *  · the enquiry form is never sent the browser's own way (that would put what was typed into the address and send
 *    us nothing): React sends it once it has taken over (Enquiry.tsx), and takes over what was typed meanwhile;
 *  · a "Request Free Sample" link ticks the form's free-sample box, as it does later through React.
 */
const BEFORE_REACT = `document.addEventListener("submit",function(e){var f=e.target;if(f&&f.matches&&f.matches("[data-enquiry-form]"))e.preventDefault()},true);document.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest("[data-request-sample]")){var b=document.querySelector("[data-sample-box]");if(b)b.checked=true}},true);`;

/** shown under the enquiry form when it cannot be sent: JavaScript is off, or the page's scripts failed to load */
const FORM_FALLBACK = `Can't send the form? Call ${CONTACT.phoneDisplay.en} or email ${CONTACT.email}.`;

/**
 * For a browser with JavaScript switched off. The server's HTML already holds the whole page, but the parts motion
 * reveals on scroll start out transparent; these rules show them, let the ingredient cards scroll by hand, and —
 * since the enquiry form cannot be sent without JavaScript — put the phone number and email where its button was.
 * (When JavaScript is on but the scripts fail to load, globals.css does much the same after a wait.)
 */
const WITHOUT_JAVASCRIPT = `
[style*="opacity:0"]{opacity:1!important;transform:none!important}
.mark-hl{background-size:100% 100%}
[data-ingredient-viewport]{overflow-x:auto}
#enquiry form button[type=submit]{display:none}
#enquiry form::after{content:var(--form-fallback);display:block;margin-top:1.5rem;font-weight:600}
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
    // the Bangla page sets lang="bn" before React starts (src/app/bn/page.tsx), the gate repaints the page, and the
    // site marks the page once React is running (data-hydrated, Site.tsx)
    <html
      lang="en"
      className={jostLatin.variable}
      style={{ ...paint, "--form-fallback": JSON.stringify(FORM_FALLBACK) } as CSSProperties}
      suppressHydrationWarning
    >
      <body style={paint}>
        <script dangerouslySetInnerHTML={{ __html: BEFORE_REACT }} />
        <noscript>
          <style>{WITHOUT_JAVASCRIPT}</style>
        </noscript>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
