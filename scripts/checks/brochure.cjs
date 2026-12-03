// The tri-fold brochure on the site: its files, the section's downloads, the viewer (a whole side on desktop, one
// panel at a time on phones) and the QR code's deep link (/?lang=en#enquiry opens at the enquiry form).
// usage: node brochure.cjs <distDir>
const fs = require("fs");
const path = require("path");
const { serve, check, done, browser } = require("./lib.cjs");

const dist = process.argv[2];
const DIALOG = "[role=dialog][aria-modal=true]";
const FILES = {
  "/brochure/tobla-kitchen-brochure.pdf": "application/pdf",
  "/brochure/tobla-kitchen-brochure-print.pdf": "application/pdf",
  "/brochure/tobla-kitchen-brochure-outside.svg": "image/svg+xml",
  "/brochure/tobla-kitchen-brochure-inside.svg": "image/svg+xml",
};
// reading order on phones, with each panel's width in mm (src/content/brochure.ts)
const PANELS = [
  ["Cover", 100],
  ["Before you decide", 97], // the flap behind the cover
  ["Better ingredients", 100],
  ["From kitchen to office", 100],
  ["A reliable partner", 97],
  ["Plan your office lunch & contact", 100], // the back
];

(async () => {
  // the files, as built
  for (const [f, type] of Object.entries(FILES)) {
    const file = path.join(dist, f);
    const ok = fs.existsSync(file) && fs.statSync(file).size > 100_000;
    const head = ok ? fs.readFileSync(file).subarray(0, 400).toString("latin1") : "";
    const looks = type === "application/pdf" ? head.startsWith("%PDF-") : /<svg[^>]*width="297mm" height="210mm"/.test(head);
    check(ok && looks, `brochure file: ${f}`, ok ? "unexpected content" : "missing or empty");
  }

  const srv = await serve(dist);
  const b = await browser();
  const base = srv.url.replace(/\/$/, "");

  // desktop: the downloads and the viewer
  let p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  p.setDefaultTimeout(6000);
  await p.goto(`${base}/?lang=en`, { waitUntil: "networkidle" });
  const links = await p.$$eval("#brochure a[download]", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  check(Object.keys(FILES).every((f) => links.includes(f)), "the section links every brochure file", links.join(", "));
  for (const href of links) {
    const r = await p.request.get(base + href);
    const type = r.headers()["content-type"] || "";
    check(r.ok() && type === FILES[href], `download works: ${href}`, `${r.status()} ${type}`);
  }
  const preview = p.locator("#brochure button").first();
  await preview.scrollIntoViewIfNeeded();
  // the fanned cards declare each panel image's size (src/content/images.ts) — it must match the file
  await p.waitForFunction(() => [...document.querySelectorAll("#brochure button img")].every((i) => i.complete && i.naturalWidth > 0));
  const cards = await p.$$eval("#brochure button img", (imgs) => imgs.map((i) => [i.naturalWidth, i.naturalHeight, +i.getAttribute("width"), +i.getAttribute("height")]));
  const wrong = cards.filter(([nw, nh, w, h]) => nw !== w || nh !== h);
  check(cards.length === 3 && wrong.length === 0, "the fanned brochure cards declare their images' real sizes", JSON.stringify(wrong));
  await preview.click();
  await p.waitForSelector(DIALOG, { state: "visible" });
  await p.waitForTimeout(700);
  const spread = await p.$eval(`${DIALOG} img`, (img) => ({ w: img.naturalWidth, h: img.naturalHeight }));
  check(spread.w === 2400 && spread.h === 1697, "the viewer shows a whole side (2400 × 1697)", JSON.stringify(spread));
  await p.close();

  // phones: one panel at a time, in reading order, each cropped to its own width
  p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.setDefaultTimeout(6000);
  await p.goto(`${base}/?lang=en`, { waitUntil: "networkidle" });
  const btn = p.locator("#brochure button").first();
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await p.waitForSelector(DIALOG, { state: "visible" });
  await p.waitForTimeout(700);
  const panels = await p.$$eval(`${DIALOG} ol li`, (lis) =>
    lis.map((li) => {
      const frame = li.querySelector("div").getBoundingClientRect();
      return { label: li.querySelector("img").alt.split(" — ").pop(), ratio: frame.width / frame.height };
    }),
  );
  check(panels.map((x) => x.label).join("|") === PANELS.map(([l]) => l).join("|"), "phones: six panels in reading order", panels.map((x) => x.label).join(" › "));
  const off = panels.filter((x, i) => PANELS[i] && Math.abs(x.ratio - PANELS[i][1] / 210) > 0.01);
  check(panels.length === 6 && off.length === 0, "phones: each panel keeps its own width (97 or 100 mm)", JSON.stringify(off));
  await p.close();

  // a link to a section (/#contact, the QR code's /?lang=en#enquiry, the hidden Bangla page's /?lang=bn#contact) opens
  // the page at that section, on phones and desktops. Each is loaded several times: the jump races the page's first
  // layout, so one lucky load proves little.
  const LOADS = 5;
  for (const [vp, hash, query, lang] of [
    [{ width: 390, height: 844 }, "enquiry", "?lang=en", "en"],
    [{ width: 1280, height: 860 }, "contact", "", "en"],
    [{ width: 1280, height: 860 }, "contact", "?lang=bn", "bn"],
  ]) {
    const tops = [];
    let pageLang = "";
    for (let i = 0; i < LOADS; i++) {
      p = await b.newPage({ viewport: vp });
      await p.goto(`${base}/${query}#${hash}`, { waitUntil: "networkidle" });
      await p.waitForTimeout(1200);
      tops.push(await p.$eval(`#${hash}`, (el) => Math.round(el.getBoundingClientRect().top)));
      pageLang = await p.evaluate(() => document.documentElement.lang);
      await p.close();
    }
    const ok = tops.every((top) => top >= 0 && top <= 140) && pageLang === lang;
    check(ok, `/${query}#${hash} opens at that section, ${LOADS} of ${LOADS} loads (${vp.width}px)`, `tops ${tops.join(", ")}px, lang ${pageLang}`);
  }

  // …and still lands there when the web fonts arrive late (a slow phone connection): the page reflows after the
  // first jump, so the site has to jump again against the page's new height
  const slow = await serve(dist, { delayMs: 900, delayMatch: /\.woff2?$/ });
  const slowTops = [];
  for (let i = 0; i < 3; i++) {
    p = await b.newPage({ viewport: { width: 1280, height: 860 } });
    await p.goto(`${slow.url}#contact`, { waitUntil: "networkidle" });
    await p.waitForTimeout(1200);
    slowTops.push(await p.$eval("#contact", (el) => Math.round(el.getBoundingClientRect().top)));
    await p.close();
  }
  check(slowTops.every((top) => top >= 0 && top <= 140), "/#contact opens at that section when the fonts load late, 3 of 3 loads (1280px)", `tops ${slowTops.join(", ")}px`);
  await slow.close();

  await b.close();
  await srv.close();
  done();
})();
