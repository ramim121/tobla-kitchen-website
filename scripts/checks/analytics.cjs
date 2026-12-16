// Visitor measurement.  usage: node analytics.cjs <off|on>   (normally run via scripts/checks/run.sh)
// off: .next holds a normal build — it carries no tag at all. on: .next holds the tagged build (every ID set to a
// test value, scripts/checks/run.sh) — it must load each tag and count the events that matter. Requests to other
// sites are stopped here: nothing reaches Google, Meta, Microsoft or Vercel from a check.
const { serve, check, done, browser, watch } = require("./lib.cjs");

const mode = process.argv[2];
if (!["off", "on"].includes(mode)) {
  console.error("usage: node analytics.cjs <off|on>");
  process.exit(2);
}

const IDS = { ga: "G-TEST12345", gtm: "GTM-TEST123", pixel: "123456789012345", clarity: "testclarity" };
const TAG_HOSTS = /googletagmanager|google-analytics|connect\.facebook\.net|facebook\.com\/tr|clarity\.ms|_vercel\/(insights|speed-insights)/;

/** Open the page with every outside request (and Vercel's own scripts, which exist only on Vercel) stopped and listed. */
async function open(b, origin, opts = {}) {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 }, ...opts });
  page.wanted = [];
  page.problems = watch(page);
  await page.route(
    (url) => !url.href.startsWith(origin) || url.pathname.startsWith("/_vercel/"),
    (route) => {
      page.wanted.push(route.request().url());
      // an empty script: the tag's own code never runs, its queue (set up by the page) stays readable
      return route.fulfill({ status: 200, contentType: "text/javascript", body: "" });
    },
  );
  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#main");
  await page.waitForTimeout(1500);
  return page;
}

/** What each tag has been told so far, read from the queues the tags' snippets set up. */
const heard = (page) =>
  page.evaluate(() => {
    const list = (q) => Array.from(q || []).map((entry) => Array.from(entry).map((v) => (v instanceof Date ? "date" : v)));
    return {
      ga: list((window.dataLayer || []).filter((e) => Object.prototype.toString.call(e) === "[object Arguments]")),
      gtm: (window.dataLayer || []).filter((e) => Object.prototype.toString.call(e) === "[object Object]"),
      pixel: list(window.fbq && window.fbq.queue),
      clarity: list(window.clarity && window.clarity.q),
      vercel: list(window.vaq),
    };
  });

/** A normal build: no IDs, not on Vercel → no tags, nothing sent anywhere. */
async function off(b, srv) {
  const page = await open(b, srv.origin);
  const html = await (await fetch(srv.url)).text();
  check(!TAG_HOSTS.test(html), "without IDs: no analytics tag in the HTML");
  check(page.wanted.length === 0, "without IDs: the page asks no other site for anything", page.wanted.slice(0, 3).join(", "));
  const none = await page.evaluate(() => ["dataLayer", "fbq", "clarity", "va", "gtag"].filter((k) => k in window));
  check(none.length === 0, "without IDs: no tag has started in the browser", none.join(", "));
  // the events still fire harmlessly
  await page.evaluate(() => document.querySelector("#top a[href='#enquiry']").click());
  await page.waitForTimeout(400);
  check(page.problems.length === 0, "without IDs: counting an event does nothing and breaks nothing", page.problems.join(" | "));
  await page.close();
}

/** The tagged build: every tag loads, and the events that matter are counted. */
async function on(b, srv) {
  const page = await open(b, srv.origin);
  const want = (re) => page.wanted.some((u) => re.test(u));
  check(want(new RegExp(`googletagmanager\\.com/gtag/js\\?id=${IDS.ga}`)), "Google Analytics 4 loads with its ID");
  check(want(new RegExp(`googletagmanager\\.com/gtm\\.js\\?id=${IDS.gtm}`)), "Google Tag Manager loads with its ID");
  check(want(/connect\.facebook\.net\/en_US\/fbevents\.js/), "the Meta Pixel loads");
  check(want(new RegExp(`clarity\\.ms/tag/${IDS.clarity}`)), "Microsoft Clarity loads with its ID");
  check(want(/\/_vercel\/insights\/script\.js/), "Vercel Web Analytics loads");
  check(want(/\/_vercel\/speed-insights\/script\.js/), "Vercel Speed Insights loads");

  let q = await heard(page);
  check(q.ga.some((e) => e[0] === "config" && e[1] === IDS.ga), "GA4 is configured for page views", JSON.stringify(q.ga));
  check(q.pixel.some((e) => e[0] === "init" && e[1] === IDS.pixel) && q.pixel.some((e) => e[0] === "track" && e[1] === "PageView"), "the Pixel is initialised and counts the page view", JSON.stringify(q.pixel));
  check(q.gtm.some((e) => e.event === "gtm.js"), "Tag Manager's data layer has started");

  const taggedHtml = await (await fetch(srv.url)).text();
  const head = taggedHtml.slice(0, taggedHtml.indexOf("</head>"));
  check(/<meta name="google-site-verification" content="test-google-token"/.test(head), "a configured Google Search Console token is in the <head>");
  check(!/<script[^>]*src="https?:\/\/[^"]*(googletagmanager|facebook|clarity)/.test(head), "no tag blocks the page: none is a plain <script> in the <head>");
  check(new RegExp(`facebook\\.com/tr\\?id=${IDS.pixel}&amp;ev=PageView&amp;noscript=1`).test(taggedHtml), "the Pixel's no-JavaScript fallback image is there");

  // a "Request Free Sample" button
  await page.evaluate(() => document.querySelector("#top a[href='#enquiry']").click());
  await page.waitForTimeout(500);
  q = await heard(page);
  check(q.ga.some((e) => e[0] === "event" && e[1] === "request_sample"), "event: Request Free Sample → GA4 request_sample", JSON.stringify(q.ga.slice(-3)));
  check(q.gtm.some((e) => e.event === "sample_requested") && q.pixel.some((e) => e[0] === "trackCustom" && e[1] === "RequestSample") && q.clarity.some((e) => e[0] === "event" && e[1] === "sample_requested"), "…and Tag Manager, the Pixel and Clarity hear it too");
  check(q.vercel.some((e) => e[0] === "event" && e[1] && e[1].name === "sample_requested"), "…and Vercel Web Analytics", JSON.stringify(q.vercel));

  // links: phone, email, a brochure file, a social page, the map (the links themselves are kept from navigating)
  await page.evaluate(() => document.addEventListener("click", (e) => e.target.closest("a") && e.preventDefault()));
  const clicks = [
    ["[data-contact-card] a[href^='tel:']", "phone_click", "Contact"],
    ["[data-contact-card] a[href^='mailto:']", "email_click", "EmailClick"],
    ["#brochure a[download]", "file_download", "BrochureDownload"],
    ["footer [data-socials] a", "social_click", "SocialClick"],
    ["[data-contact-card] a[href*='google.com/maps']", "map_click", "FindLocation"],
  ];
  for (const [selector] of clicks) await page.evaluate((s) => document.querySelector(s).click(), selector);
  await page.waitForTimeout(400);
  q = await heard(page);
  for (const [, ga, pixel] of clicks) {
    const g = q.ga.find((e) => e[0] === "event" && e[1] === ga);
    const p = q.pixel.find((e) => (e[0] === "track" || e[0] === "trackCustom") && e[1] === pixel);
    check(g && p, `event: ${ga} (GA4) / ${pixel} (Pixel)`, JSON.stringify({ g, p }));
  }
  const dl = q.ga.find((e) => e[1] === "file_download");
  const social = q.ga.find((e) => e[1] === "social_click");
  check(dl && /\.pdf$/.test(dl[2].file) && social && social[2].network === "facebook", "…with which file and which network", JSON.stringify([dl, social]));
  check(q.pixel.find((e) => e[1] === "Contact")[0] === "track" && q.pixel.find((e) => e[1] === "BrochureDownload")[0] === "trackCustom", "Meta's standard events use track, the rest trackCustom");

  // an enquiry sent (the server is stubbed) is the lead
  await page.route("**/api/enquiry", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, id: "test" }) }));
  const F = "#enquiry form";
  await page.fill(`${F} input[name=company]`, "Private Company Ltd");
  await page.fill(`${F} input[name=person]`, "Private Person");
  await page.fill(`${F} input[name=phone]`, "01711400151");
  await page.fill(`${F} input[name=email]`, "private@example.com");
  await page.selectOption(`${F} select[name=location]`, "Banani");
  await page.fill(`${F} input[name=meals]`, "120");
  await page.waitForTimeout(2600); // the form ignores anything sent within moments of loading (bots)
  await page.click(`${F} button[type=submit]`);
  await page.waitForSelector("#enquiry [role=status]", { timeout: 5000 }).catch(() => {});
  q = await heard(page);
  const lead = q.ga.find((e) => e[0] === "event" && e[1] === "generate_lead");
  check(lead && lead[2].area === "Banani" && lead[2].meals === 120, "event: an enquiry sent → GA4 generate_lead, with the area and meal count", JSON.stringify(lead));
  check(q.pixel.some((e) => e[0] === "track" && e[1] === "Lead") && q.gtm.some((e) => e.event === "enquiry_sent") && q.vercel.some((e) => e[1] && e[1].name === "enquiry_sent"), "…the Pixel's Lead, Tag Manager's and Vercel's enquiry_sent");
  const everything = JSON.stringify(q);
  const leaked = ["Private Company", "Private Person", "01711400151", "private@example.com"].filter((v) => everything.includes(v));
  check(leaked.length === 0, "nothing the visitor typed about themselves is sent to any tag", leaked.join(", "));
  check(page.problems.length === 0, "no errors or warnings with every tag on", page.problems.slice(0, 3).join(" | "));
  await page.close();
}

(async () => {
  const srv = await serve();
  const b = await browser();
  await (mode === "on" ? on : off)(b, srv);
  await b.close();
  await srv.close();
  done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
