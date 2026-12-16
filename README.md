# Tobla Kitchen · তবলা কিচেন

The website of Tobla Kitchen, a corporate catering kitchen in Tejgaon, Dhaka. In English since December 2026;
the Bangla version is kept but not linked (see *Language*).
Live: https://www.toblakitchen.com (also https://tobla-kitchen.vercel.app)

**Deploy:** merge into `main` and push. Vercel builds `main` to production; every other branch gets a preview URL
only. See *Branches*.

## Stack
Next.js 16 (App Router, Turbopack) · React 19 · Tailwind CSS 4 · TypeScript · motion (animations) · Lenis (smooth
wheel scrolling) · self-hosted fonts (Jost, Anek Bangla, Noto Sans Bengali) · lucide icons · hosted on Vercel
(pages from its CDN, the enquiry API as a Node.js Function, enquiries in Vercel Blob).

Until December 2026 the same page was a Vite single-page app that drew itself in the browser. It looks and behaves
exactly as it did; what changed is underneath:

- **The page is HTML before it is JavaScript.** Next.js renders every page when the site is built, so the address
  answers with the whole page — text, headings, links, photos — and React then takes it over in the browser
  ("hydration"). Search engines, link previews and slow phones no longer wait for a script to see anything.
- **There is a server.** `src/app/api/` holds code that runs on the server only (today: the enquiry form's API).
  New features — more pages, a blog, logins, a database, online orders — are added as routes under `src/app/`.

## How the code is laid out
```
src/app/                 routes (Next.js App Router)
  layout.tsx             the frame around every page: <html>, fonts, global CSS, analytics tags
  page.tsx               /            the home page, English
  bn/page.tsx            /?lang=bn    the Bangla page (kept, unlinked — see Language)
  not-found.tsx          the 404 page
  robots.ts, sitemap.ts  /robots.txt and /sitemap.xml, written from the site's own content
  api/enquiry/route.ts   /api/enquiry the enquiry form's server side
  globals.css            Tailwind and the design tokens (see Look)
src/components/site/Site.tsx   the one-page site itself: header, the ten sections, footer
src/components/sections/       one file per section        src/components/layout/, ui/, brand/   shared pieces
src/components/analytics/      the measurement tags        src/components/seo/                   structured data
src/content/             all copy and photo lists (see Edit the content)
src/lib/                 seo.ts (what search engines are told), analytics.ts (tags and events), enquiry.ts
                         (the form's rules), i18n.tsx, smooth-scroll.ts …
src/entry/, src/gate/    the construction gate and its switch (see Construction gate)
public/                  files served as they are: icons, the share image, the brochure's PDFs and SVGs
print/, scripts/         the brochure and share image (made with Vite, see Brochure), the checks
```
A page file under `src/app/` runs on the server. The site's sections animate and respond to the visitor, so
`Site.tsx` starts with `"use client"`: Next.js still renders it to HTML first, then runs it in the browser too.
Anything rendered on both sides must come out the same both times — no `Date.now()`, `window` or random values
while rendering (use an effect, as the enquiry form does for today's date). `npm run check` fails when the text or
structure differs; `npm run dev` reports every difference, attributes too, in the browser's console.
The HTML is also on screen before the scripts are — seconds earlier on a slow phone: `src/app/layout.tsx` and the
last part of `globals.css` say what the page does in that time, and if the scripts never arrive.
Next.js ships its own documentation for the installed version in `node_modules/next/dist/docs/`.

## Run it
```bash
npm install
npm run dev        # local dev server, http://localhost:3000 (the page and the API)
npm run build      # production build into .next/
npm run start      # serve the production build
npm run typecheck  # TypeScript, for the site and for the print tools
```
Settings come from environment variables: `.env.example` lists every one (none is needed to run the site). For
local work copy it to `.env.local`; on Vercel set them under Project → Settings → Environment Variables and redeploy.

## Checks
`npm run check` type-checks, then builds the site three ways — every analytics tag on (with test IDs), the
construction gate on, and the normal build last — and checks each as a visitor would meet it (`next start`, driven by
Playwright; scripts in `scripts/checks/`): the gate switch; the analytics tags and the events they count; what search
engines get (the whole page in the server's HTML, `<head>` tags, structured data, `robots.txt`, `sitemap.xml`, the 404
page, the enquiry API, no hydration errors, readable without JavaScript); the seconds before the scripts load
(the form cannot send itself the browser's way, typed text survives) and the page when they never do; no dark or
orange sections and AA text
contrast (desktop + phone); the gallery photo files; the gallery filters; the photo modal (keys, arrows, swipe, focus,
phones, Bangla digits on the Bangla page); the phone Back button; the page sections (page order, hero, the sliding
ingredient cards, the Menu 01–06 tabs, the enquiry form, the social links, English only with no language toggle, the
hidden Bangla page) and the brochure (its files and downloads, the viewer on desktop and phones, `#section` links).
It needs Playwright with Chromium and Python 3 with Pillow — both are preinstalled in Claude Code cloud
sessions; elsewhere: `npm i -g playwright && npx playwright install chromium`, `pip install pillow`, and run
with `NODE_PATH=$(npm root -g) npm run check`.
If a run stops part-way, `.next` may hold the tagged or gated build: `npm run build` puts the real one back.

## Branches
- **`main`** — the live site. Every push is built by Vercel and published to www.toblakitchen.com.
- **`design-html`** — the locked design as it was built first: the Vite single-page version of 2026-12-03, kept for
  good. Nothing is developed there; it is the reference for how the site must look.
- **`design-v1`** — the very first design (AI plate photos, a 4-week menu), in git only.

New work: branch from `main`, push the branch (Vercel gives it a private preview URL), open a pull request into
`main`, run `npm run check`, and merge. Don't push a branch straight to production through the Vercel API.

## SEO
What search engines and link previews are told is built from the site's own content in `src/lib/seo.ts`:

- **`<head>`** — title, description, the canonical address, Open Graph and X cards (the share image), icons, and
  `index, follow` with large image previews. A new page exports its own `metadata`; the root layout holds the defaults
  and the title pattern (`%s — Tobla Kitchen`).
- **Structured data** (schema.org JSON-LD, in the page) — the business (`FoodEstablishment`: name, phone, email,
  address, social pages, the eight service areas, the six weekly menus with their dishes), the website, the page, and
  the photo gallery (22 photos with dish names and descriptions). It states only what the page states: no prices,
  opening hours, map coordinates or ratings are invented — add them to `homeStructuredData` when they are real.
- **`/sitemap.xml`** lists the pages meant for search (one today); **`/robots.txt`** allows everything but `/api/`
  and names the sitemap. Add an entry in `src/app/sitemap.ts` for every new page.
- **Speed** — the page arrives as HTML from Vercel's CDN; photos, fonts, scripts and styles have fingerprinted
  addresses and are cached for a year; the hero photo and the Latin font are preloaded; the header and hero come in
  with CSS, so the title is on screen before any JavaScript loads; every image states its size (no layout shift).
- **Without JavaScript** the page is still readable (a `<noscript>` rule shows what motion would have revealed),
  and if the scripts fail to download it shows itself after ten seconds, with the phone number under the form.
- The unlinked Bangla page and the 404 page are marked `noindex`.

To do once, in each search engine's console (they are the owner's accounts, so they are not set up from here):
1. **Google Search Console** (search.google.com/search-console) → add the property `https://www.toblakitchen.com` →
   *HTML tag* → copy the `content="…"` value into the Vercel variable `GOOGLE_SITE_VERIFICATION` → redeploy → *Verify*
   → *Sitemaps* → submit `https://www.toblakitchen.com/sitemap.xml`. It then shows the searches that find the site.
2. **Bing Webmaster Tools** (bing.com/webmasters) — the same with `BING_SITE_VERIFICATION` (or import from Google).
3. A **Google Business Profile** for the kitchen (business.google.com) is what puts it on Google Maps and in local
   results; it is separate from the website and worth having.

Test a page with Google's Rich Results Test (search.google.com/test/rich-results) and PageSpeed Insights
(pagespeed.web.dev). After changing the share image or the title, refresh Facebook's copy with its Sharing Debugger
(see *Share image*).

## Analytics
Traffic is measured by tags in `src/components/analytics/Analytics.tsx`; a tag is simply absent until it is switched
on, and all of them load after the page is interactive, so none slows the first paint.

| What | Shows | To switch on |
|---|---|---|
| **Vercel Web Analytics** | visitors, page views, referrers, countries, devices — no cookies | Vercel → the project → *Analytics* → *Enable*, then redeploy. Nothing to set in the code. |
| **Vercel Speed Insights** | how fast the page really loads for visitors (Core Web Vitals) | Vercel → the project → *Speed Insights* → *Enable* |
| **Google Analytics 4** | audiences, acquisition, conversions | analytics.google.com → Admin → Data streams → Web → copy the *Measurement ID* into `NEXT_PUBLIC_GA_ID` (`G-…`) |
| **Google Tag Manager** | one container to manage other tags | tagmanager.google.com → the container ID into `NEXT_PUBLIC_GTM_ID` (`GTM-…`). Use it *instead of* setting GA4 here if GA4 is added inside the container. |
| **Meta Pixel** | Facebook / Instagram ad audiences and conversions | Meta Events Manager → Data sources → the Pixel ID (a 15–16 digit number) into `NEXT_PUBLIC_META_PIXEL_ID` |
| **Microsoft Clarity** | recordings of visits and heatmaps (watch how people use the page) | clarity.microsoft.com → the project ID into `NEXT_PUBLIC_CLARITY_ID` |

IDs go in Vercel → Project → Settings → Environment Variables (Production), then redeploy; they are public values.
`NEXT_PUBLIC_VERCEL_ANALYTICS=off` leaves Vercel's two tags out (`on` forces them in outside Vercel, where their
scripts do not exist: only the checks use that).

Besides page views, the site reports what visitors do (`track()` in `src/lib/analytics.ts`), under the names each
tool expects:

| On the site | Google Analytics 4 | Meta Pixel |
|---|---|---|
| an enquiry is sent (with the service area, meal count, sample wanted) | `generate_lead` | `Lead` |
| a *Request Free Sample* button | `request_sample` | `RequestSample` |
| a phone link · the number copied | `phone_click` · `phone_copy` | `Contact` · `PhoneCopy` |
| the email link | `email_click` | `EmailClick` |
| a brochure file downloaded | `file_download` | `BrochureDownload` |
| a link to Facebook / Instagram / LinkedIn | `social_click` | `SocialClick` |
| the kitchen opened in Google Maps | `map_click` | `FindLocation` |

Mark `generate_lead` as a key event in GA4 and use `Lead` as the conversion in Meta ads. The site itself never
passes what a visitor types about themselves (company, name, phone, email, notes) to a tag, and the form's contents
never reach the address bar — `npm run check` verifies both. What a vendor's own script collects is set in that
vendor's console: leave Meta's *automatic advanced matching* off (it reads form fields), and keep Clarity's masking
on its default (it hides what is typed). The tags set cookies once switched on (Vercel's do not); the page shows no
consent banner, so add one before advertising to visitors in the EU or the UK.

## Construction gate ("Launch or lunch?") — switched off
The site opens straight away. The gate in `src/gate/` is kept for a future launch or a maintenance
window and comes back with one setting, `SITE_GATE=on` (its earlier name, `VITE_GATE=on`, still works):

- **On Vercel:** Project → Settings → Environment Variables → add `SITE_GATE` with the value `on`
  (Production), then redeploy. Delete the variable and redeploy to switch it off again.
- **Locally:** `SITE_GATE=on npm run dev` (or `npm run build`), or put `SITE_GATE=on` in `.env.local`.

Every page renders `Entry` from `#entry`, a name `next.config.ts` points at `src/entry/site.tsx` (the site) or, with
the gate on, at `src/entry/gate.tsx`. A gated build paints dark before any JS runs, draws the gate in the browser,
sends none of the site's content with it (no text, no structured data — only the page's title and description), and
downloads the real site only after unlock. A normal build ships no gate code at all.

- **The pun.** লঞ্চ and লাঞ্চ are one stroke apart (the "া"); "Launch" and "Lunch" are one letter apart. The
  headline flips between the two every few seconds: one side counts down to the launch, the other to the
  visitor's next 1 PM lunch. Visitors can pick a side with the two pills (that also stops the flipping).
- **Steam.** `Vapour.tsx` draws full-page steam with one WebGL shader: curls rising off the plate, faint
  veils across the page, and a swirl where the pointer moves. It renders at reduced resolution and steps
  down further on slow devices; without WebGL it falls back to CSS clouds; with reduced motion it is a
  still frame. The small button in the footer pauses all motion.
- **Unlock.** Typing the phrase in the email box and submitting opens the real site (anything else gets a
  fake "you're on the list" message). It is a soft gate — the phrase ships in the JS — not real security.

Settings, all at the top of `src/gate/ConstructionGate.tsx`:

| Constant | What it does |
|---|---|
| `LAUNCH_AT` | when the launch countdown ends (Dhaka time) |
| `UNLOCK_PHRASES` | the phrase(s) that open the site |
| `LUNCH_HOUR` | the hour the lunch countdown aims at (13 = 1 PM, visitor's clock) |
| `FLIP_MS` | how long each side of the pun stays up |

The launch countdown still points at `LAUNCH_AT`; move it (or reword the copy) before reusing the gate as a
maintenance page.

## Page order
The numbers are the owner's brief (code comments and checks use them too).

1. **Hero** — "For office lunch, one good day isn't enough. / Consistency matters.", *Request Free Sample* and
   *Get Corporate Quote* side by side (both open the enquiry form; the first ticks "free sample first"), four
   highlights in two columns. The plate is the owner's photo, on its own (no rings or
   orange disc behind it, as they asked), and turns slowly as the page scrolls.
2. **Trust** (`#trust`) — "Don't just take our word for it": visit the kitchen, understand the standards, taste first.
3. **Ingredients** (`#ingredients`) — eight cards sliding to the left in a loop (pause on hover/keyboard focus,
   drag or swipe, ‹ › and pause buttons; still for reduced motion). *View Supplier Documents* points at the
   brochure until the documents are online.
4. **Weekly menu** (`#menu`) — tabs *Menu 01 … Menu 06*: combinations, not days (no weekday names); each tab swaps
   the photo (55%) and the dish list (45%); phones scroll the tabs sideways.
5. **Gallery** (`#gallery`) — the kitchen gallery, unchanged, now a section of its own.

6 *From kitchen to office* and 7 *Support* were removed on 2026-11-23 (the eight service areas now live with the
enquiry form's copy, `site.enquiry.areas`).

8. **Enquiry** (`#enquiry`) — "Request a Corporate Quote" form, 45% information / 55% form (see *Enquiries* below).
9. **About** (`#about`) — "We take office lunch seriously" and what matters to us.
10. **Contact** (`#contact`) — phone (call / copy), kitchen address, website, email, and a *Social media* row with
    Facebook, Instagram and LinkedIn; then the footer (the same three as round icons).

On the page, 9 · 8 · 10 (about, the enquiry form, contact) come last, after the two earlier sections the owner
kept; the full order is: hero, trust, ingredients, menu, gallery, risks, brochure, about, enquiry, contact, footer.
The nav: Why us · Menu · About · Get a quote · Contact.

The two earlier sections the owner kept — risks vs. our rules (`#risks`, grey) and the brochure (`#brochure`, white) —
sit after the gallery, before about; each is one line in `src/components/site/Site.tsx`. (The ingredients section's
*View Supplier Documents* button points at the brochure — re-point it in `Ingredients.tsx` before removing the
brochure.) The rest of the earlier layout (dish strip, 41.47% band, sourcing, day-by-day menu, premium dishes, quote
panel, old about and contact) was removed on 2026-11-22; sections 6 and 7 and the old process section (*কীভাবে কাজ করি /
How we work*, with its nav link and four illustrated icons) on 2026-11-23. All of it is in git history.

## Enquiries (section 8)
The form checks itself (required: company, contact person, phone, office location, daily meals; optional:
start date, email, budget per meal, special requirements, "free sample first") and posts to
`src/app/api/enquiry/route.ts`, which runs on the server (a Vercel Function), checks again with the same rules
(`src/lib/enquiry.ts`), drops bots (hidden field + timing), and then:

- **Saves** every enquiry as a JSON file in the private Blob store **tobla-enquiries** (connected to the project;
  `BLOB_READ_WRITE_TOKEN` is set). Read them in Vercel → Storage → tobla-enquiries → Browser, folder
  `enquiries/YYYY-MM/`.
- **Notifies** the team on any channel you switch on (Vercel → Project → Settings → Environment Variables, then
  redeploy):
  | Variables | Channel |
  |---|---|
  | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | a Telegram chat or group (make a bot with @BotFather) |
  | `RESEND_API_KEY`, `LEAD_EMAIL_TO` (+ `LEAD_EMAIL_FROM`) | email through Resend |
  | `LEAD_WEBHOOK_URL` | JSON POST to a CRM, a Google Sheets Apps Script, Zapier or Make |
- **Spreadsheet export:** set `LEADS_KEY` to a long random value, redeploy, then open
  `https://www.toblakitchen.com/api/enquiry?export=csv&key=<LEADS_KEY>` for every enquiry as a CSV (opens in Excel).
- `GET /api/enquiry` answers `{ "ready": true }` when at least one destination is set up. If nothing can take an
  enquiry, the form tells the visitor and offers the phone number instead — enquiries are never silently lost.
- Service areas and the rules (phone formats, meal count 1–100,000, dates) live in `src/lib/enquiry.ts`.
- Locally, `npm run dev` serves the API too, but with nowhere to send an enquiry (the form then offers the phone
  number); put a channel's variables in `.env.local` to try the whole path.
- A sent enquiry is also counted as a lead by the analytics tags (see *Analytics*).

## Edit the content
All copy lives in `src/content/` as Bangla/English pairs (`{ bn, en }`):

| File | What's inside |
|---|---|
| `site.ts` | every section's text (incl. the form's labels and messages), footer, the page's title and description (`site.meta`); `CONTACT`: phone, website, email, Facebook / Instagram / LinkedIn pages (the brochure uses them too; the site lists the three in `src/components/brand/socials.ts`) |
| `lunch-menus.ts` | Menu 01–06 for section 4: each combination's dishes, photo and optional dietary note |
| `risks.ts` | the food-safety risks vs. our rules |
| `images.ts` | which photo each item uses (hero plate, ingredient photos, brochure renders) |
| `brochure.ts` | the tri-fold's panels: where each sits on its A4 side, and the phone viewer's reading order |
| `gallery.ts` | the kitchen gallery: each dish's photo, category, name, description and alt text (its files are listed in `gallery-files.ts`) |

The phone number is written in pairs after the operator code: 01301 99 77 88 (০১৩০১ ৯৯ ৭৭ ৮৮). It is set in `CONTACT`;
the share text, the structured data and the no-JavaScript note take it from there. It is also written out in the
enquiry form's failure message (`site.enquiry.failure.call`) and the construction gate
(`src/gate/ConstructionGate.tsx`). The brochure and the share image take it from `CONTACT`: after changing it,
re-export both (`npm run brochure`, `npm run share-image` — see *Share image*).

Languages (for the Bangla page, `?lang=bn` — see *Language*): the hero keeps the owner's title and buttons exactly as
written on the Bangla page (a Bangla–English mix
with English buttons); its four highlights are Bangla there (ডেইলি কোয়ালিটি চেক · ফ্রেশ উপকরণ, ডেইলি সোর্সিং · কিচেন
ভিজিটের সুযোগ · দিনে ৫,০০০ মিল পর্যন্ত ক্যাপাসিটি) and English on the English page. Every other section is all Bangla
on the Bangla page (Bangla digits too: মেনু ০১) and all English on the English page — `npm run check` fails if
English words creep into the hero highlights or the sections after the hero on the Bangla page. Bangla wording: where
a pure-Bangla word would read stiffly or is rarely used, write the English word in Bangla script (কোয়ালিটি চেক,
সোর্সিং, ক্যাপাসিটি), keeping everyday Bangla words (প্রতিদিন, উপকরণ, সুযোগ). Strings written wholly in English get
`lang="en"` when shown (`langFor` in `src/lib/i18n.tsx`). The enquiry form shows the service areas in Bangla but
always sends the English names.

Inline markup in copy: `**text**` = orange accent, `==text==` = marker highlight that draws in.
Prices are not shown on the site: visitors ask for a quote through the enquiry form (section 8).

## Look
A pure white page. Orange is an accent (headings, rules, icons, small buttons), never a section fill, and
there are no dark sections.

Full width and fluid: every section, the header and the footer sit in `Container` (`src/components/ui/Container.tsx`)
— no max width, only a side gutter that grows with the screen (`--spacing-gutter`: 16 px on phones, ~52 px at 1440,
80 px from ~2200 px; use `px-gutter` / `pl-gutter`). The ingredient slider starts at the gutter; the gallery adds
columns on wide screens (4 from 1024 px, 5 from 1536, 6 from 1920 — the `3xl` breakpoint). Text blocks keep their
own reading widths (`max-w-2xl` and so on).

Tokens live in `src/app/globals.css`:

- `paper` `#FFFFFF` page · `mist` `#F6F6F7` light grey band between white sections · `line` `#E8E8EB`
  (top to bottom: white hero, grey trust, white ingredients, grey menu, white gallery, grey risks, then white;
  where two white sections meet, the lower one starts with a `line` hairline — about, the enquiry form)
- `linen` `#FAF9F6` warm off-white (section 10, the enquiry form panel)
- `surface-glow` — soft orange-to-white wash (kept for highlight panels; unused since section 6 left)
- `surface-warm` — the same, slightly warmer (kept for feature panels)
- small orange text uses `orange-700`; large orange text `orange-600` (both pass WCAG AA on white)

Motion: sections fade and rise as they scroll into view (motion, `Reveal.tsx`). The first screen — the header and the
hero — comes in with plain CSS instead (the `enter-*` classes in `globals.css`, same timings), so it plays with the
first paint, before JavaScript has loaded.

## Kitchen gallery
Section 5: 22 photos, one best shot of each unique dish or platter the photographer shot,
with category filters. Tapping a photo opens it in a modal (photo, description underneath, ‹ › arrows;
arrow keys, Esc and swipe work). Add, remove or reword dishes in `src/content/gallery.ts`; a new dish's three photo
files are listed in `src/content/gallery-files.ts`.

## Brochure
An A4-landscape tri-fold (roll fold) in English, laid out after the owner's first concept and their reviews, in the
logo's colours (orange #F36F21, black #231F20) with a light cream (#FBF7F1, whitened in the owner's December 2026
version), Jost set large, and the logo. Outside: *Before you
decide* (solid orange, the flap behind the cover) · *Let's plan your office lunch* (cream, the back: QR code to the
website; phone, address, website and Facebook page — no email since the owner's December 2026 version) · the cover
(black: *Corporate Lunch, Professionally*, then the owner's close-up of a steaming lunch box from 68.8 mm down to the
foot); the flap's orange spills over the fold into the back's top corner, and one wave runs across
both at the foot. Where two panels meet, the left one's colours run on 0.6 mm under the right one, so each fold is one
clean edge (no pale hairline, no notch in the wave). Inside, on cream: *Built on
better ingredients* (bold headlines with a line of subtext, round icons, hairlines, over a wave of fresh produce) ·
*From kitchen to office* (the kitchen photo across the whole panel, then four points) · *A reliable partner* (support
and menus, then an orange band — shaped as in the concept — with a "Visit our kitchen & try a sample meal" card and a
skyline).

- **Source:** `print/brochure/` — a page laid out in mm (`Trifold.tsx`, `trifold.css`, `Skyline.tsx`). Panel
  positions live in `src/content/brochure.ts`, shared with the site's viewer: the flap that folds in is 97 mm wide,
  the other panels 100 mm. It is not part of the website: the print tools (this and the share image) are small pages
  served by Vite (`print/vite.config.ts`). Preview it with `npm run print:dev`, then open `/print/brochure/` (add
  `?mode=print` for the bleed and marks).
- **Photos:** `print/brochure/assets/` — the cover's lunch box (the owner's, cut out of their December 2026 brochure
  image: only about 137 dpi in print, so swap in the original photo when there is one), the kitchen and the fresh
  ingredients (generated with the OpenAI image tool — swap in real photos with the same framing when there are some),
  and the QR code, which opens the website (`https://www.toblakitchen.com`). The cover photo's black is matched to the
  cover's and its top edge fades into it, and the kitchen photo's fade is baked in too (no PDF transparency, so every
  viewer and print shop sees the same seamless edges); the produce wave is a vector clip. Re-make a photo with
  `python3 scripts/brochure/prepare-assets.py --meal-box <photo>` (or `--kitchen`, `--ingredients`; `--qr` for the
  QR code), giving only what changed.
- **Export:** `npm run brochure` (Chromium, poppler's `pdftocairo`, Python with Pillow and pikepdf) writes
  - `public/brochure/tobla-kitchen-brochure.pdf` — A4, 2 pages, real text in embedded Jost, photos at 240–300 dpi
    (the cover's about 137), about 1.1 MB: the main download
  - `public/brochure/tobla-kitchen-brochure-print.pdf` — for a print shop: 3 mm bleed, crop and fold marks,
    TrimBox and BleedBox set
  - `public/brochure/tobla-kitchen-brochure-{outside,inside}.svg` — vector artwork, one file per side (297 × 210 mm,
    text as outlines)
  - `src/assets/brochure/{outside,inside}.webp` (2400 px) and `panel-{cover,decide,kitchen}.webp` (520 px) — the
    site's previews

  If the PDF's size changes, update `site.brochure.meta`.
- **Printing:** A4 landscape, both sides, *flip on short edge*. With the inside facing up, fold the right panel (the
  97 mm flap) in first, then the left panel over it: the cover ends up on top.
- **On the site** (`#brochure`): fanned panels, a viewer (a whole side with zoom on desktop; on phones one panel at a
  time, in reading order), *Download PDF*, and the print files (print-ready PDF and the two SVGs). Links that name a
  section (`/#enquiry`) scroll to it once the page has rendered (`useScrollToHashOnLoad` in `src/lib/smooth-scroll.ts`).

## Share image
`public/og-image.jpg` (1200 × 630) is the picture Facebook, WhatsApp, LinkedIn and X show when someone shares the
site: the logo, the page title on two lines ("Office food, / as safe as home."), the promise and the phone number, in
English like the site, with the hero's plate on the right (on its own, as in the hero). `print/share-image/` draws it
(preview: `npm run print:dev`, then open `/print/share-image/`) and
`npm run share-image` saves it (Chromium, Python with Pillow); the script stops if the fonts didn't load or the file
passes 300 KB, as WhatsApp can leave out larger previews. It takes the plate photo and the phone number from the
site's content, so re-run it after changing either.

After saving a new image, bump the `?v=` on `SHARE_IMAGE` in `src/lib/seo.ts`: Facebook and WhatsApp cache preview
images by URL. Facebook also keeps its copy of the page for a while; to refresh it at once, paste the site's address
into Facebook's Sharing Debugger (developers.facebook.com/tools/debug) and press *Scrape Again*.

## Language
The site is English only (the owner's call, December 2026). The Bangla text is still in the content files — every
string is still a `{ bn, en }` pair — and the Bangla page still works at `?lang=bn`, but nothing links to it: the
বাংলা | EN toggle (`src/components/layout/LangToggle.tsx`) is left out of the header, and the language the old toggle
saved in the browser is ignored (and cleared). Old links with `?lang=en`, like the brochure's QR code, open the
English page as before.

How it is served: `src/app/bn/page.tsx` is the Bangla page, pre-rendered like the English one; `next.config.ts`
serves it at `/?lang=bn` and sends `/bn` to that address. Search engines are asked to leave it out (`noindex`), and
it is not in the sitemap.

To bring Bangla back: put `<LangToggle />` back in `Header.tsx` (the desktop bar and the phone menu); set
`BANGLA_IS_PUBLIC` to `true` in `src/lib/seo.ts` (both pages are then indexed and point at each other) and add the
Bangla page to `src/app/sitemap.ts`; choose the default in `src/lib/i18n.tsx` (`DEFAULT_LANG`) and, if it is Bangla
again, swap which of `src/app/page.tsx` and `src/app/bn/page.tsx` renders which language; then update the language
checks in `scripts/checks/sections.cjs` and `seo.cjs`.

## Imagery
- Source: the photographer's colour-corrected finals (152 JPEGs) in the shared Drive folder
  "Food Photography - Final Shots after color correction". They are not kept in the repo; download the
  ones listed in `scripts/export-photos.py` and run `python3 scripts/export-photos.py --src <folder>`
  (needs Pillow) to re-create the WebP files below.
- `src/assets/gallery/<dish>-{720,1200,1600}.webp` — the gallery photos (full 3:2 frame; tiles crop to 4:3).
- `src/assets/food/plate-hero-{960,560}.webp` — the hero's plate: the owner's top-down photo of a polao platter (the
  camera original, `DSC02818.JPG`, not kept in the repo), cut square around the plate by
  `python3 scripts/export-hero-plate.py --src <photo>` (needs Pillow and numpy; it finds the round plate and keeps a
  ring of the photo's slate around it). Give it the camera original, not a re-saved copy (an earlier PNG of the same
  photo was cut down to 256 colours). The construction gate and the share image use it too; `dish-roast-520.webp` is
  used only by the construction gate.
- `src/assets/ingredients/<key>-{560,840}.webp` — the raw-ingredient photos on the sliding cards (3:2): generated with
  the OpenAI image tool in the photographer's style (slate, leaves, wood) as stand-ins; replace them with real
  sourcing photos when there are some.
- Photos are plain `<img>` tags with the sizes above (already compressed, at the widths the page uses). Files under
  `src/assets/` are imported, and an imported photo is simply its address (`next.config.ts`): the build gives each a
  fingerprinted one that browsers can cache for a year. Those addresses are right inside pages; a route handler
  (`sitemap.ts`, an API route) gets a server-side path instead, so don't build public links to photos there.
- The logo is the original vector file, drawn inline in `src/components/brand/Logo.tsx`. `public/favicon.svg` is its
  mark; `favicon.ico` (16, 32 and 48 px) is made from it for browsers and tools that ask for that file by name.

## Older designs
- **`design-html` branch** — the locked design as the original Vite single-page app (see *Branches*).
- **`design-v1` branch** — the first design (AI plate photos, 4-week menu), in git only:
  old.toblakitchen.com was removed from the Vercel project on 2026-11-23.

Design notes: `docs/superpowers/specs/2026-11-05-tobla-kitchen-website-design.md` (first build),
`2026-11-18-white-redesign-gallery-design.md` (white look, gallery), `2026-11-22-sections-1-6-design.md`
(the new page order) and `2026-11-24-trifold-brochure-design.md` (the tri-fold brochure). They describe the Vite
build's file layout; the design itself is unchanged.
