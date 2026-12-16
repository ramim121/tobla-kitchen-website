// Shared helpers for the Tobla site checks: start a built site (`next start`), Playwright, and a reporter.
const http = require("http");
const net = require("net");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function ping(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("error", () => resolve(0));
    req.setTimeout(1500, () => req.destroy());
  });
}

/** the build folder (`npm run build`) */
const BUILD = path.join(ROOT, ".next");

/**
 * Serve the built site (.next) with `next start` on a free port. `delayMs` + `delayMatch` hold back matching files
 * (e.g. fonts on a slow connection).
 */
async function serve({ delayMs = 0, delayMatch = null } = {}) {
  if (!fs.existsSync(path.join(BUILD, "BUILD_ID"))) throw new Error(`no build in .next — run "npm run build" first`);
  const port = await freePort();
  const log = [];
  const child = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => log.push(String(d)));
  child.stderr.on("data", (d) => log.push(String(d)));
  let exited = false;
  child.on("exit", () => (exited = true));
  // a check that stops on an error must not leave its server behind
  const stopWithUs = () => child.kill();
  process.on("exit", stopWithUs);

  const origin = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    if (exited) throw new Error(`next start stopped:\n${log.join("")}`);
    if ((await ping(`${origin}/robots.txt`)) === 200) break;
    if (i > 150) {
      child.kill();
      throw new Error(`next start did not answer:\n${log.join("")}`);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  const stopNext = () =>
    new Promise((resolve) => {
      process.off("exit", stopWithUs);
      if (exited) return resolve();
      child.once("exit", resolve);
      child.kill();
    });

  if (!delayMs || !delayMatch) return { url: `${origin}/`, origin, close: stopNext };

  // a small proxy in front that holds back the matching files
  const proxy = http.createServer((req, res) => {
    const forward = () => {
      const upstream = http.request({ host: "127.0.0.1", port, path: req.url, method: req.method, headers: req.headers }, (up) => {
        res.writeHead(up.statusCode, up.headers);
        up.pipe(res);
      });
      upstream.on("error", () => res.destroy());
      req.pipe(upstream);
    };
    if (delayMatch.test(req.url.split("?")[0])) setTimeout(forward, delayMs);
    else forward();
  });
  const proxyPort = await new Promise((resolve) => proxy.listen(0, "127.0.0.1", () => resolve(proxy.address().port)));
  return {
    url: `http://127.0.0.1:${proxyPort}/`,
    origin: `http://127.0.0.1:${proxyPort}`,
    close: async () => {
      proxy.closeAllConnections?.();
      await new Promise((r) => proxy.close(r));
      await stopNext();
    },
  };
}

/** Every file under a folder (relative paths). */
function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full)];
  });
}

const results = [];
function check(ok, label, detail = "") {
  results.push({ ok: !!ok, label, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${!ok && detail ? `  — ${detail}` : ""}`);
}
function done() {
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
}

async function browser() {
  return chromium.launch();
}

/**
 * Collect what must stay empty on a healthy page: uncaught errors, and console errors or warnings (React reports a
 * mismatch between the server's HTML and the browser's first render there).
 */
function watch(page) {
  const problems = [];
  page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text().slice(0, 240)}`);
  });
  return problems;
}

/** WCAG relative luminance of "rgb(a)" strings. */
function parseRgb(s) {
  const m = String(s).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
}
function luminance({ r, g, b }) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
function saturation({ r, g, b }) {
  const max = Math.max(r, g, b) / 255,
    min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  if (max === min) return 0;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
}

module.exports = { ROOT, BUILD, serve, walk, check, done, browser, watch, parseRgb, luminance, contrast, saturation };
