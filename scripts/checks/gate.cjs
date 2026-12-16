// Gate switch check.  usage: node gate.cjs <off|on>   (normally run via scripts/checks/run.sh)
// off: .next holds a normal build — it ships no gate code and paints white; on: .next holds a SITE_GATE=on build —
// it shows the gate first, sends none of the site with it, and opens the site once the phrase is typed.
const fs = require("fs");
const path = require("path");
const { BUILD, serve, walk, check, done, browser } = require("./lib.cjs");

const mode = process.argv[2];
if (!["off", "on"].includes(mode)) {
  console.error("usage: node gate.cjs <off|on>");
  process.exit(2);
}

(async () => {
  const srv = await serve();
  const html = await (await fetch(srv.url)).text();

  // every script file a browser can be sent
  const staticDir = path.join(BUILD, "static");
  const js = Object.fromEntries(
    walk(staticDir)
      .filter((f) => f.endsWith(".js"))
      .map((f) => [f, fs.readFileSync(path.join(staticDir, f), "utf8")]),
  );
  // …and the ones this page starts with (its <script> tags and preloads)
  const first = [...html.matchAll(/\/_next\/static\/([^"'\\ ]+?\.js)/g)].map((m) => m[1]).filter((f, i, all) => all.indexOf(f) === i);
  const darkFirstPaint = /background:\s*#231f20/i.test(html);

  check(Object.keys(js).length > 3 && first.length > 2, "the build's script files are found", `${Object.keys(js).length} files, ${first.length} on the page`);
  if (mode === "off") {
    check(!Object.values(js).some((s) => s.includes("bestwebsite")), "no gate code (unlock phrase) in the build");
    check(!darkFirstPaint, "the page has no dark first paint");
    check(/<meta name="theme-color" content="#ffffff"/i.test(html), "theme-color is white");
    check(/Consistency matters\./.test(html), "the site's content is in the HTML the server sends");
  } else {
    check(darkFirstPaint, "gate build paints dark before JS runs");
    check(/<meta name="theme-color" content="#231f20"/i.test(html), "theme-color is the gate's dark");
    check(Object.values(js).some((s) => s.includes("bestwebsite")), "the gate is in this build");
    const early = first.filter((f) => (js[f] || "").includes("nav-active"));
    check(first.every((f) => f in js) && early.length === 0, "site code is not among the scripts the gate starts with", early.join(", "));
    check(!/Consistency matters\.|Request Free Sample|Galda prawn|Chicken curry|hasMenu|ImageGallery/.test(html), "none of the site's content is in the HTML behind the gate (text or structured data)");
  }

  const b = await browser();
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(srv.url, { waitUntil: "networkidle" });
  await page.waitForSelector("#main, .gate-content", { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(300);

  const hasMain = await page.locator("#main").count();
  const hasGate = await page.locator(".gate-content").count();
  const htmlBg = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  if (mode === "off") {
    check(hasMain === 1, "site renders straight away (#main present)");
    check(hasGate === 0, "gate is not shown");
    check(htmlBg !== "rgb(35, 31, 32)", "page background is not the dark gate colour", htmlBg);
  } else {
    check(hasGate > 0, "gate is shown");
    check(hasMain === 0, "site is not rendered behind the gate");
    const input = page.locator("form input").first();
    await input.fill("bestwebsite");
    await input.press("Enter");
    const unlocked = await page.waitForSelector("#main", { timeout: 10000 }).then(() => true).catch(() => false);
    check(unlocked, "typing the phrase unlocks the site");
    await page.waitForTimeout(600);
    const bgAfter = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check(bgAfter !== "rgb(35, 31, 32)", "light colours come back after unlock", bgAfter);
    const hero = await page.locator("#top h1").textContent().catch(() => "");
    check(/Consistency matters\./.test(hero || ""), "…and the site behind it is the real one", hero);
  }
  check(errors.length === 0, "no page errors", errors.join(" | "));

  await b.close();
  await srv.close();
  done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
