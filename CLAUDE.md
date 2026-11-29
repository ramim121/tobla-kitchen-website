# Notes for Claude

- **Deploying:** the owner wants every Vercel deployment to go through `main`. When work is ready to go live, merge
  it into `main` and push; Vercel builds `main` to production (www.toblakitchen.com). Don't push a branch straight to
  production through the Vercel API.
- Before pushing: `npm run check` (README › Checks). After changing anything in `print/brochure/` or the contact
  details, re-export the brochure with `npm run brochure`.
- README.md explains the page, the content files, the brochure and the layout.
