/*
 * Visitor measurement: which tags are switched on, and one `track()` for the things worth counting.
 *
 * Every tag is off until its ID is set in the environment (Vercel → Project → Settings → Environment Variables,
 * then redeploy — the IDs are public and are built into the page). README › Analytics lists where to find each ID.
 *
 *   NEXT_PUBLIC_GA_ID            Google Analytics 4 measurement ID        G-XXXXXXXXXX
 *   NEXT_PUBLIC_GTM_ID           Google Tag Manager container             GTM-XXXXXXX
 *   NEXT_PUBLIC_META_PIXEL_ID    Meta (Facebook / Instagram) Pixel        a 15–16 digit number
 *   NEXT_PUBLIC_CLARITY_ID       Microsoft Clarity (recordings, heatmaps) ten letters and digits
 *
 * Vercel's own Web Analytics and Speed Insights need no ID: they run on every Vercel deployment
 * (src/components/analytics/Analytics.tsx) once switched on in the project's dashboard.
 */

import { sendGAEvent, sendGTMEvent } from "@next/third-parties/google";
import { track as vercelTrack } from "@vercel/analytics";

/** An ID is used only if it looks like one — it ends up inside a <script>, so nothing else may get through. */
function id(value: string | undefined, shape: RegExp, name: string): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  if (shape.test(v)) return v;
  console.warn(`analytics: ${name} is set but does not look like a valid ID — ignored`);
  return undefined;
}

export const ANALYTICS = {
  ga4: id(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]{4,20}$/, "NEXT_PUBLIC_GA_ID"),
  gtm: id(process.env.NEXT_PUBLIC_GTM_ID, /^GTM-[A-Z0-9]{4,12}$/, "NEXT_PUBLIC_GTM_ID"),
  metaPixel: id(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d{6,20}$/, "NEXT_PUBLIC_META_PIXEL_ID"),
  clarity: id(process.env.NEXT_PUBLIC_CLARITY_ID, /^[a-z0-9]{6,16}$/, "NEXT_PUBLIC_CLARITY_ID"),
} as const;

/**
 * What the site counts besides page views. Each has the name Google Analytics and Meta expect for it, so the
 * standard reports and ad tools recognise them ("generate_lead" / "Lead" is the one that matters: an enquiry sent).
 */
const EVENTS = {
  /** the enquiry form was sent and accepted */
  enquiry_sent: { ga: "generate_lead", meta: "Lead" },
  /** a "Request Free Sample" button was pressed (it leads to the enquiry form) */
  sample_requested: { ga: "request_sample", meta: "RequestSample" },
  /** a phone link was tapped */
  phone_click: { ga: "phone_click", meta: "Contact" },
  /** the number was copied from the contact card */
  phone_copy: { ga: "phone_copy", meta: "PhoneCopy" },
  /** the email link was tapped */
  email_click: { ga: "email_click", meta: "EmailClick" },
  /** a brochure file was downloaded */
  brochure_download: { ga: "file_download", meta: "BrochureDownload" },
  /** a link to Facebook, Instagram or LinkedIn was followed */
  social_click: { ga: "social_click", meta: "SocialClick" },
  /** the kitchen was opened in Google Maps */
  map_click: { ga: "map_click", meta: "FindLocation" },
} as const;

export type AnalyticsEvent = keyof typeof EVENTS;
type Props = Record<string, string | number | boolean>;

/** Meta's own event names go through `track`; anything else is a custom event. */
const META_STANDARD = new Set(["Lead", "Contact", "FindLocation"]);

type Tags = {
  fbq?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};

/**
 * Count something a visitor did, on every tag that is switched on. Never send what a visitor typed (names, phone
 * numbers, email): only what happened, and plain facts such as the service area.
 */
export function track(event: AnalyticsEvent, props: Props = {}) {
  if (typeof window === "undefined") return;
  const names = EVENTS[event];
  const tags = window as unknown as Tags;
  const attempt = (send: () => void) => {
    try {
      send();
    } catch {
      /* a blocked or broken tag must never break the page */
    }
  };
  attempt(() => vercelTrack(event, props));
  if (ANALYTICS.ga4) attempt(() => sendGAEvent("event", names.ga, props));
  if (ANALYTICS.gtm) attempt(() => sendGTMEvent({ event, ...props }));
  if (ANALYTICS.metaPixel) attempt(() => tags.fbq?.(META_STANDARD.has(names.meta) ? "track" : "trackCustom", names.meta, props));
  if (ANALYTICS.clarity) attempt(() => tags.clarity?.("event", event));
}
