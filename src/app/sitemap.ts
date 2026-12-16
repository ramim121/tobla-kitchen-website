import type { MetadataRoute } from "next";

import { SITE_URL } from "../lib/seo";

/**
 * /sitemap.xml — the pages search engines should index. One page for now; add an entry here for every page the site
 * gains. (The Bangla page is unlinked and left out: README › Language. Photos need no entry: they are ordinary <img>
 * tags in each page's HTML, and the structured data names them. No "last modified" date either: the only date known
 * here is the day of the build, which would claim a change on every deploy — search engines ignore dates like that.)
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 }];
}
