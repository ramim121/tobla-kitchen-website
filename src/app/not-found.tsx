import type { Metadata } from "next";

import { LogoLockup } from "../components/brand/Logo";
import { CONTACT } from "../content/site";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist. Head back to Tobla Kitchen's home page.",
  robots: { index: false, follow: true },
};

/** Any address that isn't a page: a short, on-brand way back (answered with a real 404, so it is never indexed). */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-paper text-ink">
      <header className="px-gutter flex h-16 items-center sm:h-[72px]">
        <a href="/" aria-label="Tobla Kitchen — home" className="rounded-xl">
          <LogoLockup />
        </a>
      </header>
      <div className="px-gutter flex flex-1 flex-col items-start justify-center pb-24">
        <p className="eyebrow inline-flex items-center gap-2.5 text-orange-700">
          <span aria-hidden="true" className="h-[2px] w-6 rounded-full bg-current" />
          Error 404
        </p>
        <h1 className="mt-4 text-[2.05rem] font-semibold sm:text-5xl">
          This page isn&apos;t <span className="text-orange-600">on the menu.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          The link may be old or mistyped. Everything about our office lunch service is on the home page.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <a
            href="/"
            className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-[15px] font-semibold text-paper transition-colors duration-300 hover:bg-ink-2"
          >
            Back to the home page
          </a>
          <a
            href={CONTACT.phoneHref}
            className="inline-flex h-12 items-center rounded-full border border-ink/15 px-6 text-[15px] font-semibold text-ink transition-colors duration-300 hover:border-ink/40"
          >
            Call {CONTACT.phoneDisplay.en}
          </a>
        </div>
      </div>
    </main>
  );
}
