#!/usr/bin/env node
/**
 * Captures a light and a dark thumbnail per prototype from a production build.
 *
 *   npm run playground:thumbnails                      # every prototype
 *   npm run playground:thumbnails -- ripple-field      # one
 *   npm run playground:thumbnails -- a b c             # several
 *   npm run playground:thumbnails -- --missing         # only those without both thumbnails
 *   npm run playground:thumbnails -- --og <slug>       # also og image + og video (public prototypes)
 *   npm run playground:thumbnails -- --no-build        # reuse the existing .next build
 *
 * Writes public/playground/thumbnails/<slug>-light.png and -dark.png (800×500),
 * and with --og, public/playground/og/<slug>.png (1200×630) and .mp4 (needs ffmpeg).
 * Chromium: `npx playwright install chromium` once, or set CHROMIUM_PATH.
 */
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const portArg = args.find((a) => a.startsWith("--port="));
const PORT = Number(portArg?.split("=")[1] ?? 3210);
const BASE = `http://127.0.0.1:${PORT}`;
const requested = args.filter((a) => !a.startsWith("--"));

const protoDir = path.join(root, "src", "app", "playground", "prototypes");
const thumbs = path.join(root, "public", "playground", "thumbnails");
const ogDir = path.join(root, "public", "playground", "og");

const all = fs
  .readdirSync(protoDir)
  .filter((n) => !/^[[(_]/.test(n) && fs.existsSync(path.join(protoDir, n, "metadata.json")));
const meta = (slug) => JSON.parse(fs.readFileSync(path.join(protoDir, slug, "metadata.json"), "utf8"));

for (const s of requested) if (!all.includes(s)) fail(`Unknown prototype "${s}". Known: ${all.join(", ")}`);
let slugs = requested.length ? requested : all;
if (flag("--missing")) {
  slugs = slugs.filter((s) => !["light", "dark"].every((t) => fs.existsSync(path.join(thumbs, `${s}-${t}.png`))));
}
if (!slugs.length) {
  console.log("Nothing to capture.");
  process.exit(0);
}

function fail(msg) {
  console.error(`\n${msg}\n`);
  process.exit(1);
}
function run(cmd, cmdArgs, env = {}) {
  const r = spawnSync(cmd, cmdArgs, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (r.status !== 0) fail(`${cmd} ${cmdArgs.join(" ")} failed`);
}

// A throwaway password for the local server, so the production gate stays on.
const password = crypto.randomBytes(16).toString("hex");
const token = crypto.createHash("sha256").update(`playground-gate:${password}`).digest("hex");

if (!flag("--no-build")) run("npm", ["run", "build"]);

// Own process group, so stopping it also stops next-server's children.
const server = spawn(path.join(root, "node_modules", ".bin", "next"), ["start", "-p", String(PORT), "-H", "127.0.0.1"], {
  cwd: root,
  env: { ...process.env, PLAYGROUND_PASSWORD: password },
  stdio: "ignore",
  detached: true,
});
let stopped = false;
const stop = () => {
  if (stopped) return;
  stopped = true;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
};
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));

async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/playground/login`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  fail("Server did not start");
}

const HIDE_CHROME = "[data-thumbnail-hide]{display:none!important}";

async function open(browser, { theme, width, height }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: theme,
    reducedMotion: "no-preference",
  });
  await context.addCookies([{ name: "playground_auth", value: token, url: BASE }]);
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("playground-theme", t);
    } catch {}
  }, theme);
  return context;
}

async function shoot(page, slug, file, settle = 1800) {
  const res = await page.goto(`${BASE}/playground/prototypes/${slug}`, { waitUntil: "networkidle" });
  if (!res || res.status() !== 200) fail(`/playground/prototypes/${slug} returned ${res?.status()}`);
  await page.addStyleTag({ content: HIDE_CHROME });
  await page.waitForTimeout(settle);
  await page.screenshot({ path: file });
}

await waitForServer();
const executablePath =
  process.env.CHROMIUM_PATH || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await chromium.launch({ executablePath });
fs.mkdirSync(thumbs, { recursive: true });

try {
  for (const slug of slugs) {
    for (const theme of ["light", "dark"]) {
      const context = await open(browser, { theme, width: 800, height: 500 });
      const file = path.join(thumbs, `${slug}-${theme}.png`);
      await shoot(await context.newPage(), slug, file);
      await context.close();
      console.log(`✓ ${path.relative(root, file)}`);
    }

    if (flag("--og")) {
      if (meta(slug).public !== true) {
        console.log(`- ${slug}: not public, skipping og assets`);
        continue;
      }
      fs.mkdirSync(ogDir, { recursive: true });
      // Video from a burst of screenshots, encoded by the system ffmpeg, so it
      // needs no Playwright video support.
      const tmp = fs.mkdtempSync(path.join(root, ".og-"));
      const context = await open(browser, { theme: "dark", width: 1200, height: 630 });
      const page = await context.newPage();
      await shoot(page, slug, path.join(ogDir, `${slug}.png`), 1500);
      const started = Date.now();
      let frames = 0;
      while (Date.now() - started < 6000) {
        await page.screenshot({ path: path.join(tmp, `f${String(frames++).padStart(4, "0")}.png`) });
      }
      const fps = Math.max(1, Math.round(frames / ((Date.now() - started) / 1000)));
      await context.close();
      const mp4 = path.join(ogDir, `${slug}.mp4`);
      const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(tmp, "f%04d.png"),
        "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", "-crf", "26", mp4], { stdio: "inherit" });
      fs.rmSync(tmp, { recursive: true, force: true });
      if (ff.status !== 0) fail("ffmpeg failed or is not installed; og:video needs it (brew install ffmpeg).");
      console.log(`✓ public/playground/og/${slug}.png, .mp4`);
    }
  }
} finally {
  await browser.close();
  stop();
}

run("node", ["scripts/playground-registry.mjs"]);
console.log("\nNow look at every image before committing.");
