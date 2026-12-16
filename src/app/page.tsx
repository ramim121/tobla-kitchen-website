import type { Metadata } from "next";

import { Entry, GATED } from "#entry";
import { StructuredData } from "../components/seo/StructuredData";
import { homeMetadata, homeStructuredData } from "../lib/seo";

export const metadata: Metadata = homeMetadata("en");

/** The home page, in English. It is rendered to HTML when the site is built, so the whole page is there before any
    JavaScript runs. (`Entry` is the site, or the construction gate in a gated build — see next.config.ts.) */
export default function HomePage() {
  return (
    <>
      {/* a gated build sends none of the site's content, in any form */}
      {!GATED && <StructuredData items={homeStructuredData("en")} />}
      <Entry lang="en" />
    </>
  );
}
