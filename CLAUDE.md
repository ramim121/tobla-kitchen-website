# Notes for Claude

- **Deploying:** the owner wants every Vercel deployment to go through `main`. When work is ready to go live, merge
  it into `main` and push; Vercel builds `main` to production (www.toblakitchen.com). Don't push a branch straight to
  production through the Vercel API.
- **Branches:** new work starts on a branch from `main` and goes back through a pull request into `main`.
  `design-html` holds the locked design (the original Vite single-page build) and is kept for good — never delete it,
  rebase it or develop on it. `design-v1` is the first design, also kept. README › Branches.
- **The design is locked.** The site is Next.js (App Router) now, but it must look and behave exactly as the
  `design-html` build did: change how a section looks only when the owner asks for it.
- Before pushing: `npm run check` (README › Checks). After changing anything in `print/brochure/` or the contact
  details, re-export the brochure with `npm run brochure`. After changing the phone number, the hero plate or
  `print/share-image/`, re-make the share image with `npm run share-image` and bump the `?v=` on `SHARE_IMAGE` in
  `src/lib/seo.ts` (README › Share image).
- Pages are rendered on the server first: nothing that differs between server and browser (`Date.now()`, `window`,
  random values) may be read while rendering. A new page needs its own `metadata` and a line in `src/app/sitemap.ts`
  (README › SEO); anything worth counting goes through `track()` (README › Analytics).
- Next.js's documentation for the installed version is in `node_modules/next/dist/docs/` — read the relevant guide
  before using an API you have not used in this repository.
- README.md explains the page, the code layout, the content files, SEO, analytics, the brochure, the share image and
  the layout.
