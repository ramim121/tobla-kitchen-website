"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";

import type { Lang } from "../lib/i18n";

/**
 * What a gated build (SITE_GATE=on) renders in place of the site: the "launch or lunch" gate. It is drawn in the
 * browser only — its countdowns, steam and pun all depend on the visitor's clock and screen — so the HTML the server
 * sends holds nothing but the dark page colour (src/app/layout.tsx), and none of the site's content.
 */
const GatedRoot = dynamic(() => import("./GatedRoot"), { ssr: false });

export function GateEntry({ lang = "en" }: { lang?: Lang }) {
  // React is running (globals.css, "If the scripts never arrive"): the site behind the gate reveals on scroll as usual
  useEffect(() => document.documentElement.setAttribute("data-hydrated", ""), []);
  return <GatedRoot lang={lang} />;
}
