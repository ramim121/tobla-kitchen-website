import type { Metadata } from "next";

import { Entry, GATED } from "#entry";
import { StructuredData } from "../../components/seo/StructuredData";
import { homeMetadata, homeStructuredData } from "../../lib/seo";

export const metadata: Metadata = homeMetadata("bn");

/**
 * The Bangla page — kept, but nothing links to it (README › Language). Visitors reach it at /?lang=bn, which
 * next.config.ts serves from here; /bn itself redirects to that address.
 */
export default function BanglaHomePage() {
  return (
    <>
      {/* before the first paint, so Bangla's line heights (globals.css, :root[lang="bn"]) apply from the start */}
      <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.lang="bn"' }} />
      {/* a gated build sends none of the site's content, in any form */}
      {!GATED && <StructuredData items={homeStructuredData("bn")} />}
      <Entry lang="bn" />
    </>
  );
}
