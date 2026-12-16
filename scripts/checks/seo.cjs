// What search engines, link previews and visitors without JavaScript get.
// usage: node seo.cjs   (normally run via scripts/checks/run.sh, on a normal build)
// The server's own HTML (no browser): <head> tags, the whole page's text, structured data; robots.txt, sitemap.xml,
// icons, the 404 page, the hidden Bangla page, the enquiry API, response headers. Then, in a browser: the server's
// HTML and React's first render agree (no hydration errors), and the page can be read with JavaScript switched off.
const zlib = require("zlib");
const { serve, check, done, browser, watch } = require("./lib.cjs");

const SITE = "https://www.toblakitchen.com";
const TITLE = "Tobla Kitchen — Office food, as safe as home";
const DESCRIPTION =
  "Daily lunch and dinner for corporate teams in Dhaka. Free-range chicken, spices ground in-house, filtered water — we know where every ingredient comes from.";
const SHARE_TEXT = "Daily meals for corporate teams in Dhaka. We know where every ingredient comes from. Call 01301 99 77 88";
const SECTIONS = ["top", "trust", "ingredients", "menu", "gallery", "risks", "brochure", "about", "enquiry", "contact"];
const HEADINGS = [
  "Don't Just Take Our Word for It.",
  "What Goes Into Your Office Lunch?",
  "6 Menus. Different Combinations Throughout the Week.",
  "From our kitchen",
  "What happens elsewhere, we don't allow",
  "Tobla Kitchen at a glance",
  "We Take Office Lunch Seriously.",
  "Let's Talk About Your Office Lunch.",
  "Prefer to Talk? Reach Our Team Directly.",
];
const SOCIAL = ["https://www.facebook.com/tobla.kitchen", "https://www.instagram.com/toblakitchen", "https://www.linkedin.com/company/tobla-kitchen/"];

const decode = (s) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) || [];
const attrOf = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"));
  return m ? decode(m[1]) : null;
};
const meta = (html, key) => {
  const tag = tags(html, "meta").find((t) => attrOf(t, "name") === key || attrOf(t, "property") === key);
  return tag ? attrOf(tag, "content") : null;
};
const links = (html, rel) => tags(html, "link").filter((t) => attrOf(t, "rel") === rel);
/** the words a reader (or a crawler that runs no scripts) finds in the HTML */
const textOf = (html) =>
  decode(
    html
      .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, " ")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " "),
  );
const structured = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

(async () => {
  const srv = await serve();
  const base = srv.origin;
  const get = (path, init) => fetch(base + path, { redirect: "manual", ...init });
  const ok = async (path) => {
    const r = await get(path);
    await r.arrayBuffer();
    return r.status === 200 ? r.headers.get("content-type") || "" : `status ${r.status}`;
  };

  // ── the home page, exactly as the server sends it ──
  const res = await get("/");
  const html = await res.text();
  const text = textOf(html);
  check(res.status === 200 && /text\/html/.test(res.headers.get("content-type") || ""), "the home page is served as HTML", `${res.status}`);
  check(/<html[^>]*\slang="en"/.test(html), '<html lang="en">');
  check(decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || "") === TITLE, "title", (html.match(/<title>([^<]*)<\/title>/) || [])[1]);
  check(meta(html, "description") === DESCRIPTION, "meta description", meta(html, "description"));
  const canonical = links(html, "canonical").map((t) => attrOf(t, "href"));
  check(canonical.length === 1 && canonical[0].replace(/\/$/, "") === SITE, "one canonical link, to the site's own address", canonical.join(", "));
  check(/index/.test(meta(html, "robots") || "") && !/noindex/.test(meta(html, "robots") || ""), "search engines may index it", meta(html, "robots"));
  check(/max-image-preview:large/.test(meta(html, "googlebot") || ""), "Google may show large image previews", meta(html, "googlebot"));
  check(meta(html, "theme-color") === "#ffffff" && /viewport-fit=cover/.test(meta(html, "viewport") || ""), "viewport and theme colour as before");

  const og = Object.fromEntries(["og:type", "og:site_name", "og:locale", "og:url", "og:title", "og:description", "og:image", "og:image:width", "og:image:height"].map((k) => [k, meta(html, k)]));
  check(
    og["og:type"] === "website" && og["og:site_name"] === "Tobla Kitchen" && og["og:locale"] === "en_US" && (og["og:url"] || "").replace(/\/$/, "") === SITE && og["og:title"] === TITLE && og["og:description"] === SHARE_TEXT,
    "Open Graph tags for link previews",
    JSON.stringify(og),
  );
  check(/^https:\/\/www\.toblakitchen\.com\/og-image\.jpg\?v=\d+$/.test(og["og:image"] || "") && og["og:image:width"] === "1200" && og["og:image:height"] === "630", "share image: absolute address, versioned, 1200 × 630", og["og:image"]);
  check(meta(html, "twitter:card") === "summary_large_image" && meta(html, "twitter:title") === TITLE && /og-image\.jpg/.test(meta(html, "twitter:image") || ""), "X / Twitter card");
  check(meta(html, "google-site-verification") === null, "no ownership tag unless one is configured");

  const icons = links(html, "icon").map((t) => attrOf(t, "href"));
  check(icons.includes("/favicon.svg") && icons.includes("/favicon-32.png") && links(html, "apple-touch-icon").length === 1 && links(html, "manifest").length === 1, "icons and the web manifest are linked", icons.join(", "));
  for (const [file, type] of [
    ["/favicon.svg", "image/svg+xml"],
    ["/favicon-32.png", "image/png"],
    ["/favicon.ico", "image/"],
    ["/apple-touch-icon.png", "image/png"],
    ["/icon-512.png", "image/png"],
    ["/site.webmanifest", "application/manifest+json"],
    ["/og-image.jpg", "image/jpeg"],
  ]) {
    const got = await ok(file);
    check(got.startsWith(type), `served: ${file}`, got);
  }

  // ── the page's content is in that HTML: nothing waits for JavaScript ──
  const h1 = html.match(/<h1\b[\s\S]*?<\/h1>/g) || [];
  check(h1.length === 1 && /For office lunch, one good day isn't enough\.\s*Consistency matters\./.test(textOf(h1[0] || "")), "one <h1>, with the hero's title", textOf(h1[0] || ""));
  const ids = [...html.matchAll(/<section[^>]*\sid="([a-z-]+)"/g)].map((m) => m[1]);
  check(JSON.stringify(ids) === JSON.stringify(SECTIONS), "all ten sections are in the HTML, in order", ids.join(" › "));
  const missing = HEADINGS.filter((h) => !text.includes(h));
  check((html.match(/<h2\b/g) || []).length >= HEADINGS.length && missing.length === 0, "every section heading is in the HTML", missing.join(" | "));
  const facts = ["01301 99 77 88", "17/5 Kunipara, Tejgaon, Dhaka", "sales@toblakitchen.com", "Request Free Sample", "Antibiotic-Free Chicken", "Premium Nazirshail Rice", "Menu 06", "Galda prawn bhuna", "Rice & fish plate", "Food Safety First", "Request Corporate Quote", "Corporate Office Lunch • Dhaka"];
  const absent = facts.filter((f) => !text.includes(f));
  check(absent.length === 0, "the hero, ingredients, menu, gallery, about, form, contact and footer text is in the HTML", absent.join(" | "));
  check((html.match(/data-name="true"/g) || []).length === 22, "all 22 gallery dishes are in the HTML", String((html.match(/data-name="true"/g) || []).length));
  const nav = [...(html.match(/<header\b[\s\S]*?<\/header>/) || [""])[0].matchAll(/<a[^>]*href="(#[a-z]+)"/g)].map((m) => m[1]);
  check(["#trust", "#menu", "#about", "#enquiry", "#contact"].every((h) => nav.includes(h)), "the navigation's links are real links in the HTML", nav.join(" "));
  const fields = ["company", "person", "phone", "email", "location", "meals", "start", "budget", "notes"].filter((f) => !new RegExp(`name="${f}"`).test(html));
  check(fields.length === 0, "the enquiry form is in the HTML", fields.join(", "));

  const imgs = tags(html.replace(/<noscript\b[\s\S]*?<\/noscript>/g, ""), "img");
  const unsized = imgs.filter((t) => !attrOf(t, "width") || !attrOf(t, "height"));
  check(imgs.length >= 35 && unsized.length === 0, "every image states its size (no layout shift while photos load)", `${imgs.length} images, ${unsized.length} without a size`);
  const hero = imgs.find((t) => /plate-hero/.test(t)) || "";
  check((attrOf(hero, "alt") || "").length > 20 && /fetchpriority="high"/i.test(hero), "the hero photo has alt text and loads first");
  check(tags(html, "link").some((t) => attrOf(t, "rel") === "preload" && attrOf(t, "as") === "image" && /plate-hero/.test(t)), "the hero photo is preloaded from the <head>");
  const hashed = imgs.map((t) => attrOf(t, "src")).filter(Boolean);
  check(hashed.every((s) => s.startsWith("/_next/static/media/")), "photos have cache-proof addresses (/_next/static/media/…)", hashed.find((s) => !s.startsWith("/_next/static/media/")));
  const sources = [...new Set(imgs.flatMap((t) => [attrOf(t, "src"), ...(attrOf(t, "srcset") || "").split(",").map((c) => c.trim().split(" ")[0])]).filter(Boolean))];
  const gone = [];
  for (const u of sources) if (!(await ok(u)).startsWith("image/")) gone.push(u);
  check(sources.length >= 80 && gone.length === 0, "every photo file the HTML names exists, at every width", `${sources.length} files, missing: ${gone.slice(0, 3).join(", ")}`);

  const gz = zlib.gzipSync(html).length;
  check(gz < 80_000, "the page's HTML stays light (under 80 KB compressed)", `${Math.round(gz / 1024)} KB`);

  // ── structured data (schema.org) ──
  let data = [];
  try {
    data = structured(html);
  } catch (e) {
    check(false, "structured data is valid JSON", e.message);
  }
  const biz = data[0] || {};
  check(data.length === 2 && biz["@context"] === "https://schema.org" && biz["@type"] === "FoodEstablishment" && biz.name === "Tobla Kitchen" && biz.alternateName === "তবলা কিচেন", "structured data: the business comes first (FoodEstablishment)", JSON.stringify(Object.keys(biz)));
  check(biz.telephone === "+8801301997788" && biz.email === "sales@toblakitchen.com" && biz.url === `${SITE}/` && biz.foundingDate === "2025", "…with phone, email, address of the site and founding year");
  check(biz.address && biz.address.streetAddress === "17/5 Kunipara, Tejgaon" && biz.address.addressLocality === "Dhaka" && biz.address.addressCountry === "BD", "…the kitchen's postal address");
  check(JSON.stringify(biz.sameAs) === JSON.stringify(SOCIAL), "…Facebook, Instagram and LinkedIn (sameAs)", JSON.stringify(biz.sameAs));
  const areas = (biz.areaServed || []).map((a) => a.name);
  check(areas[0] === "Dhaka" && areas.length === 9 && areas.includes("Gulshan, Dhaka") && areas.includes("Tejgaon, Dhaka"), "…the city and the eight service areas", areas.join("; "));
  const menu = (biz.hasMenu && biz.hasMenu.hasMenuSection) || [];
  check(menu.length === 6 && menu.every((m, i) => m.name === `Menu 0${i + 1}` && m.hasMenuItem.length >= 4) && menu[0].hasMenuItem.some((d) => d.name === "Chicken curry"), "…and the six weekly menus with their dishes");
  check(!("priceRange" in biz) && !("openingHours" in biz) && !("geo" in biz) && !("aggregateRating" in biz) && !("availableLanguage" in (biz.contactPoint || {})), "…nothing the page does not state (no prices, hours, coordinates, ratings or languages)");
  const graph = (data[1] && data[1]["@graph"]) || [];
  const kinds = graph.map((g) => g["@type"]);
  const gallery = graph.find((g) => g["@type"] === "ImageGallery") || { image: [] };
  check(kinds.join() === "WebSite,WebPage,ImageGallery" && graph[0].name === "Tobla Kitchen" && graph[1].name === TITLE, "structured data: the website, the page and the photo gallery", kinds.join());
  check(gallery.image.length === 22 && gallery.image.every((p) => p.contentUrl.startsWith(`${SITE}/_next/static/media/`) && p.name && p.description && !("creator" in p)), "…22 photos, each with its dish name and description (and no photographer named: the page names none)");
  const photoUrls = [...new Set([...(biz.image || []), ...gallery.image.map((p) => p.contentUrl), ...menu.map((m) => m.image)])];
  const dead = [];
  for (const u of photoUrls) if (!(await ok(u.replace(SITE, ""))).startsWith("image/")) dead.push(u);
  check(photoUrls.length >= 24 && dead.length === 0, "…and every photo address in it exists", dead.slice(0, 3).join(", "));

  // ── robots.txt and sitemap.xml ──
  const robots = await (await get("/robots.txt")).text();
  check(/User-Agent: \*/i.test(robots) && /^Allow: \/$/m.test(robots) && /^Disallow: \/api\/$/m.test(robots), "robots.txt: everything but the API may be crawled", robots.replace(/\n/g, " ⏎ "));
  check(robots.includes(`Sitemap: ${SITE}/sitemap.xml`), "robots.txt names the sitemap");
  const sm = await get("/sitemap.xml");
  const sitemap = await sm.text();
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(sm.status === 200 && /xml/.test(sm.headers.get("content-type") || "") && locs.join() === `${SITE}/`, "sitemap.xml lists the home page (and only pages meant for search)", locs.join(", "));
  check(!/\/server\/|localhost|127\.0\.0\.1/.test(sitemap), "…and no address in it points anywhere but the live site");

  // ── the hidden Bangla page: served, in Bangla, but kept out of search ──
  const bnRes = await get("/?lang=bn");
  const bn = await bnRes.text();
  check(bnRes.status === 200 && textOf(bn).includes("Office Lunch-এ একদিন ভালো খাবার যথেষ্ট না।") && textOf(bn).includes("শুধু আমাদের কথায় নয়, নিজেই যাচাই করুন।"), "/?lang=bn is served in Bangla by the server");
  check(/noindex/.test(meta(bn, "robots") || "") && decode((bn.match(/<title>([^<]*)<\/title>/) || [])[1] || "").startsWith("তবলা কিচেন"), "…with a Bangla title, and kept out of search results (noindex)", meta(bn, "robots"));
  check(/document\.documentElement\.lang="bn"/.test(bn), '…and it switches the page to lang="bn" before the first paint');
  const bnDirect = await get("/bn");
  check([307, 308].includes(bnDirect.status) && /\/\?lang=bn$/.test(bnDirect.headers.get("location") || ""), "/bn redirects to /?lang=bn (one address for the Bangla page)", `${bnDirect.status} ${bnDirect.headers.get("location")}`);
  const oldFile = await get("/index.html");
  check(oldFile.status === 308 && new URL(oldFile.headers.get("location"), base).pathname === "/", "/index.html (the old single-file address) redirects to /", `${oldFile.status} ${oldFile.headers.get("location")}`);
  const viaEn = await get("/?lang=en");
  check(viaEn.status === 200 && textOf(await viaEn.text()).includes("For office lunch, one good day isn't enough."), "/?lang=en (old links, the brochure's QR code) is the English page");

  // ── a wrong address ──
  const nf = await get("/no-such-page");
  const nfHtml = await nf.text();
  check(nf.status === 404 && /noindex/.test(meta(nfHtml, "robots") || ""), "an unknown address answers 404 and is not indexed", `${nf.status}`);
  check(textOf(nfHtml).includes("Back to the home page") && /href="\/"/.test(nfHtml), "…with a way back to the home page");

  // ── response headers ──
  const h = res.headers;
  check(h.get("x-content-type-options") === "nosniff" && h.get("referrer-policy") === "strict-origin-when-cross-origin" && h.get("x-frame-options") === "SAMEORIGIN" && !h.get("x-powered-by"), "security headers on every response");
  const asset = await get(hashed[0]);
  await asset.arrayBuffer();
  check(/immutable/.test(asset.headers.get("cache-control") || "") && /max-age=31536000/.test(asset.headers.get("cache-control") || ""), "photos, scripts and styles are cached for a year (their names change when they do)", asset.headers.get("cache-control"));

  // ── the enquiry API (nothing is configured here to receive enquiries, so none can be stored or sent) ──
  const api = await get("/api/enquiry");
  const ready = await api.json().catch(() => null);
  check(api.status === 200 && ready && typeof ready.ready === "boolean" && api.headers.get("cache-control") === "no-store", "GET /api/enquiry answers { ready } and is never cached", JSON.stringify(ready));
  const post = (body) => get("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const bad = await post("{not json");
  check(bad.status === 400, "POST /api/enquiry: broken JSON → 400", String(bad.status));
  const empty = await post({ elapsed: 5000 });
  const emptyBody = await empty.json().catch(() => ({}));
  check(empty.status === 422 && Object.keys(emptyBody.errors || {}).sort().join() === "company,location,meals,person,phone", "…an empty enquiry → 422 naming the five required fields", JSON.stringify(emptyBody));
  const bot = await post({ company: "Spam Ltd", website: "http://spam.example", elapsed: 5000 });
  check(bot.status === 200 && (await bot.json()).ok === true, "…a bot (hidden field filled) gets a quiet OK, nothing kept");
  const valid = { company: "Check Co", person: "Check Person", phone: "01711400151", location: "Banani", meals: "40", elapsed: 5000 };
  const sent = await post(valid);
  const sentBody = await sent.json().catch(() => ({}));
  check(ready && ready.ready === false ? sent.status === 503 && sentBody.error === "unavailable" : true, "…a valid enquiry with nowhere to go → 503, so the form offers the phone number", `${sent.status} ${JSON.stringify(sentBody)}`);
  const big = await post({ ...valid, notes: "x".repeat(20000) });
  check(big.status === 413, "…an oversized request → 413", String(big.status));
  const csv = await get("/api/enquiry?export=csv&key=guess");
  check(csv.status === 404, "the CSV export stays closed without its key", String(csv.status));

  // ── in a browser: the server's HTML and React's first render agree ──
  const b = await browser();
  for (const [name, query, opts] of [
    ["desktop", "", {}],
    ["phone", "", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
    ["reduced motion", "", { reducedMotion: "reduce" }],
    ["Bangla page", "?lang=bn", {}],
    ["a link to a section", "?lang=en#enquiry", {}],
  ]) {
    const page = await b.newPage({ viewport: { width: 1440, height: 900 }, ...opts });
    const problems = watch(page);
    const foreign = [];
    page.on("request", (r) => !r.url().startsWith(base) && !r.url().startsWith("data:") && !r.url().startsWith("blob:") && foreign.push(r.url()));
    await page.goto(`${base}/${query}`, { waitUntil: "networkidle" });
    await page.waitForSelector("#main");
    await page.waitForTimeout(1200);
    check(problems.length === 0, `${name}: no errors or warnings in the console (hydration is clean)`, problems.slice(0, 3).join(" | "));
    if (name === "desktop") check(foreign.length === 0, "the page loads nothing from other sites", foreign.slice(0, 3).join(", "));
    if (name === "reduced motion") check((await page.$$("[data-ingredient-toggle]")).length === 0, "reduced motion: the slider's pause button is left out after hydration");
    if (name === "Bangla page") check((await page.evaluate(() => document.documentElement.lang)) === "bn", 'Bangla page: <html lang="bn"> in the browser');
    await page.close();
  }

  // ── with JavaScript switched off: the page can still be read (and crawlers that run no scripts see it) ──
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const plain = await ctx.newPage();
  await plain.goto(`${base}/`, { waitUntil: "load" });
  await plain.waitForTimeout(2600); // the hero's entrance is CSS: it plays without JavaScript
  const seen = await plain.evaluate(() => {
    const visible = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return `${sel}: missing`;
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (Number(cs.opacity) < 0.99 || cs.visibility === "hidden" || cs.display === "none") return `${sel}: hidden by ${n.tagName.toLowerCase()}.${String(n.className).split(" ")[0]}`;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? null : `${sel}: no size`;
    };
    const header = document.querySelector("header");
    return {
      hidden: ["#top h1", "#top a[href='#enquiry']", "#top img", "#trust h2", "#trust article", "#ingredients h2", "#menu [role=tablist]", "#gallery h2", "#risks h2", "#brochure h2", "#about h2", "#enquiry form", "#contact [data-contact-card]"]
        .map(visible)
        .filter(Boolean),
      headerTop: header ? Math.round(header.getBoundingClientRect().top) : null,
      h1Top: Math.round(document.querySelector("#top h1").getBoundingClientRect().top),
    };
  });
  check(seen.hidden.length === 0, "without JavaScript: the hero and every section's content are visible", seen.hidden.join(" | "));
  check(seen.headerTop === 0 && seen.h1Top > 60 && seen.h1Top < 500, "without JavaScript: the header is in place and the title is on the first screen", JSON.stringify(seen));
  await ctx.close();
  await b.close();
  await srv.close();
  done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
