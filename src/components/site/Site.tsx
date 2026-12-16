"use client";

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
import { site } from "../../content/site";
import { LanguageProvider, useLang, type Lang } from "../../lib/i18n";
import { useScrollToHashOnLoad, useSmoothScroll } from "../../lib/smooth-scroll";

function SkipLink() {
  const { t } = useLang();
  return (
    <a
      href="#main"
      className="sr-only rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80]"
    >
      {t(site.nav.skip)}
    </a>
  );
}

/**
 * The whole one-page site. It is a client component (the sections animate and respond to the visitor), but Next.js
 * still renders it to HTML on the server first, so the content is in the page before any JavaScript loads.
 * `lang` is the language the page was rendered in: English at /, Bangla at /?lang=bn (src/app).
 */
export function Site({ lang = "en" }: { lang?: Lang }) {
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
