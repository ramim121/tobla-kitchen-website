"use client";

import { lazy, Suspense, useCallback, useState } from "react";

import type { Lang } from "../lib/i18n";
import { ConstructionGate } from "./ConstructionGate";

/**
 * The site behind the gate (only used when the build runs with SITE_GATE=on — next.config.ts then makes every page
 * start from src/entry/gate.tsx).
 * The real marketing site is code-split, so its JS is only downloaded once the gate is unlocked —
 * casual visitors just get the "coming soon" page.
 */
const loadSite = () => import("../components/site/Site");
const Site = lazy(loadSite);

export default function GatedRoot({ lang = "en" }: { lang?: Lang }) {
  // The gate is shown on EVERY fresh page load. Unlocking only lasts for the current page view
  // (kept in memory, not persisted), so a reload or a new visit always shows the gate again.
  const [unlocked, setUnlocked] = useState(false);

  const unlock = useCallback(() => setUnlocked(true), []);

  // The download starts the moment the phrase is accepted, so the site is already there when the
  // gate's reveal finishes.
  if (!unlocked) return <ConstructionGate onUnlock={unlock} onUnlockStart={loadSite} />;

  return (
    <Suspense fallback={<SiteLoader />}>
      <Site lang={lang} />
    </Suspense>
  );
}

function SiteLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper text-muted">
      <span className="sr-only">Loading…</span>
    </div>
  );
}
