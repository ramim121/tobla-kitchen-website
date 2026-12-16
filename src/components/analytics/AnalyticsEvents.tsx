"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import { ANALYTICS, track } from "../../lib/analytics";
import { onRequestSample } from "../../lib/enquiry-intent";

type Tags = { fbq?: (...args: unknown[]) => void };

/**
 * Counts what visitors do, without touching the page's own components: one listener watches every click and
 * recognises the links worth counting by where they lead (a phone number, an email, a brochure file, a social page,
 * the map). "Request Free Sample" announces itself (src/lib/enquiry-intent.ts), and the enquiry form reports a sent
 * enquiry itself (src/components/sections/Enquiry.tsx). Event names: src/lib/analytics.ts.
 */
export function AnalyticsEvents() {
  const pathname = usePathname();
  const firstPath = useRef(true);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) track("phone_click");
      else if (href.startsWith("mailto:")) track("email_click");
      else if (link.hasAttribute("download")) track("brochure_download", { file: href.split("/").pop() ?? href });
      else if (/^https:\/\/(www\.)?(facebook|instagram|linkedin)\.com\//.test(href)) track("social_click", { network: new URL(href).hostname.replace(/^www\.|\.com$/g, "") });
      else if (/^https:\/\/(www\.)?google\.com\/maps/.test(href)) track("map_click");
    };
    document.addEventListener("click", onClick, { capture: true, passive: true });
    const offSample = onRequestSample(() => track("sample_requested"));
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      offSample();
    };
  }, []);

  // Google's tags and Vercel's follow in-site navigation by themselves; the Meta Pixel has to be told about each
  // page after the first (there is one page today — this is for the pages to come)
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (ANALYTICS.metaPixel) (window as unknown as Tags).fbq?.("track", "PageView");
  }, [pathname]);

  return null;
}
