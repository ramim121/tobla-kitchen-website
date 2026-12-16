#!/usr/bin/env bash
# Site checks — `npm run check`. Type-checks, then builds the site three ways and checks each build as a visitor
# would meet it (served by `next start`, driven with Playwright). The normal build comes last, so .next is left
# holding the real site:
#   1. every analytics tag switched on, with test IDs   → analytics.cjs on  (no request leaves this machine)
#   2. SITE_GATE=on, the "launch or lunch" gate          → gate.cjs on
#   3. the normal build                                  → everything else:
#
#   gate.cjs       the gate switch (no gate code in normal builds; gated builds unlock correctly)
#   analytics.cjs  no tags without IDs; with IDs every tag loads and the key events are counted
#   seo.cjs        what search engines get: the whole page in the server's HTML, <head> tags, structured data,
#                  robots.txt, sitemap.xml, the 404 page, the hidden Bangla page, the enquiry API, clean hydration,
#                  and a page that reads without JavaScript
#   early.cjs      before the scripts load (slow phones) or if they never do: the enquiry form cannot send itself
#                  the browser's way, typed text survives, the sample box still ticks, the page still shows itself
#   colours.cjs    no dark or orange sections / large surfaces; text contrast meets WCAG AA
#   assets.py      gallery + ingredient WebP files: present, exact sizes, within weight budgets
#   gallery.cjs    22 photos, category filters
#   lightbox.cjs   the photo modal: keys, arrows, swipe, wrap, focus, scroll lock, phones, English
#   history.cjs    phone Back closes the photo / brochure viewers instead of leaving the site
#   sections.cjs   page order, hero (both languages), sliding ingredient cards, Menu 01–06 tabs, the enquiry form
#   brochure.cjs   the tri-fold's files and downloads, its viewer (desktop + phone panels), #section deep links
# Needs Node with Playwright + Chromium, and Python 3 with Pillow (see README › Checks).
# If a run stops part-way, .next may hold the tagged or gated build: `npm run build` puts the real one back.
set -euo pipefail
cd "$(dirname "$0")/../.."
here=scripts/checks
log=$(mktemp)
trap 'rm -f "$log"' EXIT
export NEXT_TELEMETRY_DISABLED=1

quiet() { "$@" > "$log" 2>&1 || { cat "$log"; exit 1; }; }

quiet npm run typecheck

NEXT_PUBLIC_VERCEL_ANALYTICS=on NEXT_PUBLIC_GA_ID=G-TEST12345 NEXT_PUBLIC_GTM_ID=GTM-TEST123 \
  NEXT_PUBLIC_META_PIXEL_ID=123456789012345 NEXT_PUBLIC_CLARITY_ID=testclarity GOOGLE_SITE_VERIFICATION=test-google-token \
  quiet npx next build
node $here/analytics.cjs on

SITE_GATE=on quiet npx next build
node $here/gate.cjs on

quiet npx next build
node $here/gate.cjs off
node $here/analytics.cjs off
node $here/seo.cjs
node $here/early.cjs
node $here/colours.cjs
python3 -I $here/assets.py
node $here/gallery.cjs
node $here/lightbox.cjs
node $here/history.cjs
node $here/sections.cjs
node $here/brochure.cjs
echo "All checks passed."
