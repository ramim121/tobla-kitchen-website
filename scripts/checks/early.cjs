// Before the page's scripts have loaded.  usage: node early.cjs   (normally run via scripts/checks/run.sh)
// The server's HTML is on screen seconds before React takes over on a slow phone — and React may never take over if
// a script fails to download. In that window the enquiry form must not send itself the browser's own way (that would
// put what was typed into the address and send us nothing), what was typed must survive, and "Request Free Sample"
// must still tick its box. If the scripts never come at all, the page must still show itself.
const { serve, check, done, browser, watch } = require("./lib.cjs");

const F = "#enquiry form";
const SCRIPTS = /\/_next\/static\/.*\.js(\?.*)?$/;
/** has React taken over the form yet? */
const hydrated = (page) => page.evaluate(() => Object.keys(document.querySelector("#enquiry form") || {}).some((k) => k.startsWith("__reactFiber")));
const whenHydrated = (page) => page.waitForFunction(() => Object.keys(document.querySelector("#enquiry form") || {}).some((k) => k.startsWith("__reactFiber")), null, { timeout: 30000 });
/** how visible is an element, counting every ancestor's opacity */
const opacityOf = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return -1;
    let o = 1;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    return o;
  }, selector);

async function slowPage(b, delayMs) {
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(8000);
  page.problems = watch(page);
  page.posts = [];
  page.on("request", (r) => r.method() === "POST" && page.posts.push(r.url()));
  await page.route(SCRIPTS, async (route) => {
    await new Promise((r) => setTimeout(r, delayMs));
    await route.continue().catch(() => {});
  });
  return page;
}

(async () => {
  const srv = await serve();
  const b = await browser();
  const base = srv.origin;

  // ── the brochure's QR code lands on the form: type and press the button before the scripts arrive ──
  let page = await slowPage(b, 3500);
  await page.goto(`${base}/?lang=en#enquiry`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(`${F} input[name=company]`);
  check(!(await hydrated(page)), "slow scripts: the form is on screen before React has taken over");
  await page.fill(`${F} input[name=company]`, "Early Bird Ltd");
  await page.fill(`${F} input[name=person]`, "Early Person");
  await page.fill(`${F} input[name=phone]`, "01711400151");
  await page.selectOption(`${F} select[name=location]`, "Banani");
  const before = page.url();
  await page.click(`${F} button[type=submit]`);
  await page.waitForTimeout(500);
  await page.press(`${F} input[name=person]`, "Enter");
  await page.waitForTimeout(700);
  const stillEarly = !(await hydrated(page).catch(() => true));
  check(stillEarly, "…and still has not when the button and Enter are pressed");
  check(page.url() === before && !/company=|phone=/.test(page.url()), "pressing the button early does not send the form the browser's way (nothing typed lands in the address)", page.url());
  check(page.posts.length === 0, "…and nothing half-filled is posted");
  await whenHydrated(page);
  await page.waitForTimeout(900);
  const kept = await page.evaluate(() => ["company", "person", "phone", "location"].map((n) => document.querySelector(`#enquiry [name=${n}]`).value).join("|"));
  check(kept === "Early Bird Ltd|Early Person|01711400151|Banani", "what was typed before React took over is still in the fields", kept);
  await page.click(`${F} button[type=submit]`);
  await page.waitForTimeout(400);
  const invalid = await page.$$eval("#enquiry [aria-invalid=true]", (els) => els.map((el) => el.name).join());
  check(invalid === "meals", "…and React knows it: only the one field left empty is flagged", invalid);
  check((await page.evaluate(() => location.search)) === "", "the address is tidied (?lang=en removed) as usual", page.url());
  check(page.problems.length === 0, "no errors or warnings on the slow page", page.problems.slice(0, 3).join(" | "));
  await page.close();

  // ── "Request Free Sample" tapped before the scripts arrive ──
  page = await slowPage(b, 3500);
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#top a[data-request-sample]");
  await page.waitForTimeout(1300); // the hero's CSS entrance
  check((await opacityOf(page, "#top a[data-request-sample]")) > 0.9 && !(await hydrated(page)), "slow scripts: the hero's button is on screen before React has taken over");
  await page.click("#top a[data-request-sample]");
  await page.waitForTimeout(400);
  const early = await page.evaluate(() => ({ hash: location.hash, ticked: document.querySelector("[data-sample-box]").checked, formTop: Math.round(document.getElementById("enquiry").getBoundingClientRect().top) }));
  check(early.hash === "#enquiry" && early.formTop < 200, "tapping it early still goes to the enquiry form", JSON.stringify(early));
  check(early.ticked, "…and ticks the free-sample box");
  await whenHydrated(page);
  await page.waitForTimeout(900);
  check(await page.isChecked(`${F} [data-sample-box]`), "…which stays ticked once React has taken over");
  let sent = null;
  await page.route("**/api/enquiry", async (route) => {
    sent = JSON.parse(route.request().postData() || "{}");
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, id: "test" }) });
  });
  await page.fill(`${F} input[name=company]`, "Test Company Ltd");
  await page.fill(`${F} input[name=person]`, "Rahim Uddin");
  await page.fill(`${F} input[name=phone]`, "01711400151");
  await page.selectOption(`${F} select[name=location]`, "Banani");
  await page.fill(`${F} input[name=meals]`, "120");
  await page.waitForTimeout(2600);
  await page.click(`${F} button[type=submit]`);
  await page.waitForSelector("#enquiry [role=status]", { timeout: 5000 }).catch(() => {});
  check(sent && sent.sample === true && sent.company === "Test Company Ltd", "…and is sent with the enquiry", JSON.stringify(sent));
  await page.close();

  // ── the scripts never arrive (a failed download; JavaScript itself is on), next to a normal visit ──
  const broken = await b.newPage({ viewport: { width: 1280, height: 860 } });
  await broken.route(SCRIPTS, (route) => route.abort());
  const normal = await b.newPage({ viewport: { width: 1280, height: 860 } });
  await Promise.all([broken.goto(`${base}/`, { waitUntil: "load" }), normal.goto(`${base}/`, { waitUntil: "load" })]);
  await broken.waitForTimeout(2500);
  const hero = await opacityOf(broken, "#top h1");
  const belowEarly = await opacityOf(broken, "#trust article");
  check(hero > 0.99, "no scripts: the header and hero still come in (their entrance is CSS)", String(hero));
  check(belowEarly < 0.05, "no scripts: the rest waits at first, as it does while scripts are on their way", String(belowEarly));
  check((await normal.evaluate(() => document.documentElement.hasAttribute("data-hydrated"))) === true, "a normal visit tells the page React is running (<html data-hydrated>)");
  await broken.waitForTimeout(9500); // 12 s in all: past the 10 s the page waits for its scripts
  const shown = [];
  for (const sel of ["#trust h2", "#trust article", "#ingredients h2", "#menu [role=tablist]", "#gallery h2", "#risks h2", "#brochure h2", "#about h2", "#contact [data-contact-card]"]) {
    const o = await opacityOf(broken, sel);
    if (o < 0.99) shown.push(`${sel}: ${o}`);
  }
  check(shown.length === 0, "no scripts: after 10 s every section shows itself anyway", shown.join(" | "));
  const note = await broken.evaluate(() => {
    const cs = getComputedStyle(document.querySelector("#enquiry form"), "::after");
    return { text: cs.content, height: parseFloat(cs.height) || 0, opacity: cs.opacity };
  });
  check(/01301 99 77 88/.test(note.text) && /sales@toblakitchen\.com/.test(note.text) && note.height > 10, "no scripts: the form says how else to reach us (phone and email)", JSON.stringify(note));
  const brokenUrl = broken.url();
  await broken.fill(`${F} input[name=company]`, "Private Company Ltd");
  await broken.click(`${F} button[type=submit]`);
  await broken.waitForTimeout(600);
  check(broken.url() === brokenUrl, "no scripts: the form still does not send itself the browser's way", broken.url());
  // …while on the normal visit nothing was forced: a block far down the page is still waiting to be scrolled to
  const waiting = await opacityOf(normal, "#contact [data-contact-card]");
  const noNote = await normal.evaluate(() => getComputedStyle(document.querySelector("#enquiry form"), "::after").content);
  check(waiting < 0.05 && (noNote === "none" || noNote === "normal"), "a normal visit is left alone: sections still reveal on scroll, no note under the form", `${waiting} ${noNote}`);
  await broken.close();
  await normal.close();

  // ── the scripts arrive very late, after the page has already shown itself: nothing is hidden again ──
  page = await b.newPage({ viewport: { width: 1280, height: 860 } });
  const lateProblems = watch(page);
  await page.route(SCRIPTS, async (route) => {
    await new Promise((r) => setTimeout(r, 11500));
    await route.continue().catch(() => {});
  });
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(10800);
  const shownBefore = await opacityOf(page, "#trust article");
  await whenHydrated(page);
  const flicker = [];
  for (const wait of [60, 200, 500, 900]) {
    await page.waitForTimeout(wait);
    flicker.push(await opacityOf(page, "#trust article"), await opacityOf(page, "#contact [data-contact-card]"));
  }
  check(shownBefore > 0.99 && flicker.every((o) => o > 0.99), "very late scripts: what the page had already shown stays shown (no flicker)", `${shownBefore} → ${flicker.join(", ")}`);
  check((await page.evaluate(() => document.documentElement.hasAttribute("data-hydrated"))) === false, "…because React, arriving that late, leaves the page as it is");
  await page.click("#top a[data-request-sample]");
  await page.waitForTimeout(1600);
  check(await page.isChecked(`${F} [data-sample-box]`), "…and the page works: a button still does its job");
  check(lateProblems.length === 0, "no errors or warnings on the very late page", lateProblems.slice(0, 3).join(" | "));
  await page.close();

  await b.close();
  await srv.close();
  done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
