import type { MetadataRoute } from "next";

import { SITE_URL } from "../lib/seo";

/** /robots.txt — every crawler may read the site; the API is not a page; the sitemap is where to start. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
