/*
 * What search engines and link previews are told about the site: the page's <head> (title, description, canonical
 * address, Open Graph / X cards), the structured data (schema.org JSON-LD) and the addresses in the sitemap.
 * Almost everything here is read from the site's own content (src/content), so it follows what the page says. The
 * few facts written out below (the one-line description, the founding year, the cuisine) repeat the About section:
 * change them together. README › SEO.
 */

import type { Metadata } from "next";

import { GALLERY } from "../content/gallery";
import { PLATES } from "../content/images";
import { LUNCH_MENUS } from "../content/lunch-menus";
import { CONTACT, site } from "../content/site";
import { SERVICE_AREAS } from "./enquiry";
import type { Lang } from "./i18n";

/** The one address of the site: canonical links, the sitemap and the structured data are built on it. */
export const SITE_URL = "https://www.toblakitchen.com";
export const SITE_NAME = site.brand.en;

/**
 * Absolute address of a path or a bundled photo on the site. Photo addresses are only right inside pages (anything
 * under src/app that renders HTML): a route handler such as sitemap.ts or an API route is given a server-side path
 * for an imported file instead, so don't build public links to photos there.
 */
export const absolute = (path: string) => new URL(path, SITE_URL).href;

/**
 * The picture Facebook, WhatsApp, LinkedIn and X show for a shared link (public/og-image.jpg, made by
 * `npm run share-image`). They cache it by URL: bump ?v= whenever the image changes.
 */
export const SHARE_IMAGE = {
  url: "/og-image.jpg?v=5",
  width: 1200,
  height: 630,
  alt: "Tobla Kitchen — office food, as safe as home: a plate of polao, chicken roast, egg, beef bhuna and salad",
};

/** the text under the title in link previews (shorter than the search description, and it carries the phone number);
    the Bangla page has no shorter one of its own, so it shows its search description */
const SHARE_DESCRIPTION = {
  en: `Daily meals for corporate teams in Dhaka. We know where every ingredient comes from. Call ${CONTACT.phoneDisplay.en}`,
  bn: site.meta.description.bn,
};

/**
 * The Bangla page is kept but unlinked (README › Language), so search engines are asked to leave it out. Set this to
 * true when Bangla comes back: both pages are then indexed and point at each other (hreflang).
 */
export const BANGLA_IS_PUBLIC = false;

const HOME_PATH: Record<Lang, string> = { en: "/", bn: "/?lang=bn" };

/** <head> defaults for every page (src/app/layout.tsx); each page adds its own title, description and address. */
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: site.meta.title.en, template: `%s — ${SITE_NAME}` },
  description: site.meta.description.en,
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  // ownership checks for Google Search Console, Bing Webmaster Tools and Meta Business (README › SEO)
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: {
      ...(process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : {}),
      ...(process.env.META_DOMAIN_VERIFICATION ? { "facebook-domain-verification": process.env.META_DOMAIN_VERIFICATION } : {}),
    },
  },
};

/** <head> for the home page in one language. */
export function homeMetadata(lang: Lang): Metadata {
  const title = site.meta.title[lang];
  const description = site.meta.description[lang];
  const indexed = lang === "en" || BANGLA_IS_PUBLIC;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: HOME_PATH[lang],
      ...(BANGLA_IS_PUBLIC ? { languages: { en: HOME_PATH.en, bn: HOME_PATH.bn, "x-default": HOME_PATH.en } } : {}),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: lang === "bn" ? "bn_BD" : "en_US",
      url: HOME_PATH[lang],
      title,
      description: SHARE_DESCRIPTION[lang],
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description: SHARE_DESCRIPTION[lang], images: [SHARE_IMAGE] },
    ...(indexed ? {} : { robots: { index: false, follow: true } }),
  };
}

const BUSINESS_ID = `${SITE_URL}/#business`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** the kitchen's address as the contact section gives it ("17/5 Kunipara, Tejgaon, Dhaka"): the street part, the city */
const ADDRESS = site.contactUs.address.en;
const STREET = ADDRESS.slice(0, ADDRESS.lastIndexOf(", "));
const CITY = ADDRESS.slice(ADDRESS.lastIndexOf(", ") + 2);

/**
 * Structured data for the home page, one object per <script type="application/ld+json">. The business comes first
 * (scripts/checks/seo.cjs and sections.cjs read it): who we are, where, how to reach us and the weekly menu.
 * Only facts the page itself states: no opening hours, prices or map coordinates are made up here.
 */
export function homeStructuredData(lang: Lang): Record<string, unknown>[] {
  const t = (pair: { bn: string; en: string }) => pair[lang];
  const areas = SERVICE_AREAS.filter((a) => a !== "Other");

  const business = {
    "@context": "https://schema.org",
    "@type": "FoodEstablishment",
    "@id": BUSINESS_ID,
    name: site.brand.en,
    alternateName: site.brand.bn,
    description: "Corporate catering in Dhaka: daily office lunch and dinner made from traceable ingredients.",
    url: `${SITE_URL}/`,
    image: [absolute("/og-image.jpg"), absolute(PLATES.hero.large), absolute(GALLERY[0].large)],
    logo: absolute("/favicon.svg"),
    telephone: CONTACT.phoneHref.replace("tel:", ""),
    email: CONTACT.email,
    sameAs: [CONTACT.facebook.href, CONTACT.instagram.href, CONTACT.linkedin.href],
    foundingDate: "2025",
    servesCuisine: ["Bangladeshi"],
    areaServed: [{ "@type": "City", name: CITY }, ...areas.map((name) => ({ "@type": "Place", name: `${name}, ${CITY}` }))],
    address: {
      "@type": "PostalAddress",
      streetAddress: STREET,
      addressLocality: CITY,
      addressCountry: "BD",
    },
    hasMap: CONTACT.mapsHref,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: CONTACT.phoneHref.replace("tel:", ""),
      email: CONTACT.email,
    },
    menu: `${SITE_URL}/#menu`,
    hasMenu: {
      "@type": "Menu",
      name: t(site.weeklyMenu.eyebrow),
      description: t(site.weeklyMenu.lead),
      inLanguage: lang,
      hasMenuSection: LUNCH_MENUS.map((menu, i) => ({
        "@type": "MenuSection",
        name: `${t(site.weeklyMenu.tab)} ${String(i + 1).padStart(2, "0")}`,
        image: absolute(menu.photo.large),
        hasMenuItem: menu.items.map((dish) => ({ "@type": "MenuItem", name: t(dish.name) })),
      })),
    },
  };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: site.brand.en,
        alternateName: site.brand.bn,
        description: site.meta.description.en,
        inLanguage: "en",
        publisher: { "@id": BUSINESS_ID },
      },
      {
        "@type": "WebPage",
        "@id": `${absolute(HOME_PATH[lang])}#webpage`,
        url: absolute(HOME_PATH[lang]),
        name: t(site.meta.title),
        description: t(site.meta.description),
        inLanguage: lang,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": BUSINESS_ID },
        primaryImageOfPage: { "@type": "ImageObject", url: absolute(PLATES.hero.large), width: 960, height: 960, caption: t(site.hero.plateAlt) },
      },
      {
        "@type": "ImageGallery",
        "@id": `${SITE_URL}/#gallery`,
        url: `${SITE_URL}/#gallery`,
        name: t(site.gallery.title).replace(/\*\*|==/g, ""),
        description: t(site.gallery.lead),
        inLanguage: lang,
        isPartOf: { "@id": WEBSITE_ID },
        image: GALLERY.map((photo) => ({
          "@type": "ImageObject",
          contentUrl: absolute(photo.large),
          thumbnailUrl: absolute(photo.small),
          width: 1600,
          height: 1067,
          name: t(photo.name),
          description: t(photo.text),
          caption: t(photo.alt),
          copyrightNotice: site.brand.en,
        })),
      },
    ],
  };

  return [business, graph];
}
