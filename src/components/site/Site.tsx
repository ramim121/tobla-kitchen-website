"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";

import { Footer } from "../layout/Footer";
import { Header } from "../layout/Header";
import { ScrollProgress } from "../layout/ScrollProgress";
import { AboutUs } from "../sections/AboutUs";
import { Brochure } from "../sections/Brochure";
import { ContactUs } from "../sections/ContactUs";
import { Enquiry } from "../sections/Enquiry";
import { Gallery } from "../sections/Gallery";
import { Hero } from "../sections/Hero";
import { Ingredients } from "../sections/Ingredients";
import { RiskCompare } from "../sections/RiskCompare";
import { Trust } from "../sections/Trust";
import { WeeklyMenu } from "../sections/WeeklyMenu";
import { AnchorLink } from "../ui/AnchorLink";
import { site } from "../../content/site";
import { LanguageProvider, useLang, type Lang } from "../../lib/i18n";
import { useScrollToHashOnLoad, useSmoothScroll } from "../../lib/smooth-scroll";

function SkipLink() {
  const { t } = useLang();
  return (
    // like every in-page link it moves there itself (and moves focus), leaving no entry in the browser's history
    <AnchorLink
      to="main"
      className="sr-only rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80]"
    >
      {t(site.nav.skip)}
    </AnchorLink>
  );
}

/** globals.css shows the page as it is if React is not running 10 s after the first paint; past this, leave it to */
const SCRIPTS_DUE_MS = 8000;

/**
 * Tell globals.css that React is running ("If the scripts never arrive"): the parts motion reveals on scroll then
 * stay hidden until scrolled to, as designed. On a connection so slow that the wait has all but run out, the page
 * is left to show itself instead — hiding things again now would only make it flicker.
 */
function useMarkHydrated() {
  useEffect(() => {
    const painted = performance.getEntriesByName("first-paint")[0]?.startTime ?? 0;
    if (performance.now() - painted < SCRIPTS_DUE_MS) document.documentElement.setAttribute("data-hydrated", "");
  }, []);
}

/**
 * The whole one-page site. It is a client component (the sections animate and respond to the visitor), but Next.js
 * still renders it to HTML on the server first, so the content is in the page before any JavaScript loads.
 * `lang` is the language the page was rendered in: English at /, Bangla at /?lang=bn (src/app).
 */
export function Site({ lang = "en" }: { lang?: Lang }) {
  useMarkHydrated();
  useSmoothScroll();
  // after Lenis starts: links such as the brochure's QR code (/?lang=en#enquiry) open at their section
  useScrollToHashOnLoad();
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider meta={site.meta} initialLang={lang}>
        <SkipLink />
        <ScrollProgress />
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          {/* the new sections, in the owner's order */}
          <Hero />
          <Trust />
          <Ingredients />
          <WeeklyMenu />
          <Gallery />
          {/* two earlier sections the owner kept */}
          <RiskCompare />
          <Brochure />
          {/* about, the enquiry form and contact close the page, just before the footer */}
          <AboutUs />
          <Enquiry />
          <ContactUs />
        </main>
        <Footer />
      </LanguageProvider>
    </MotionConfig>
  );
}

export default Site;
