// Checks the two canvas instruments (Hex Field, Waveform) beyond what
// screenshots.mjs measures: heights at the live component's own width, the
// Original glow without ?post=0, reduced motion, and theme switches without a
// reload. The live values are read from baselines/canvases/, which --refresh
// fetches again. See compare-with-live.md.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import puppeteer from "puppeteer-core";
import { readJson, writeJson } from "./baseline.mjs";
import { deadline } from "./deadline.mjs";
import { startDemo } from "./demo-server.mjs";

const { values } = parseArgs({
  options: { refresh: { type: "boolean", default: false } },
});
const BASELINE = fileURLToPath(new URL("../baselines/canvases", import.meta.url));
const LIVE_FILE = path.join(BASELINE, "live.json");
const saved = values.refresh ? {} : await readJson(LIVE_FILE);
if (!saved) {
  console.error("canvases: there are no saved live values: run again with --refresh (needs www.ff.bio)");
  process.exit(1);
}
if (values.refresh) await mkdir(BASELINE, { recursive: true });
const run = deadline("canvases", 280);
const demo = await startDemo();
const browser = await puppeteer.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
run.watch(browser);
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok " : "BAD"} ${what}`);
  if (!ok) failed++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const phone = { width: 390, height: 844, isMobile: true, hasTouch: true };
const PARTS = { "hex-field": ".eu-atf", waveform: ".eu-wf[data-chrome]" };
try {
  const page = await browser.newPage();
  const live = await browser.newPage();
  await live.setCacheEnabled(false);
  for (const theme of ["original", "modern", "mono"]) {
    for (const [name, sel] of Object.entries(PARTS)) {
      run.step(`${theme} ${name} at 390px`);
      const demoSel = `[data-component="${name}"] ${sel}`;
      // 390px touch: at the live component's width, the heights must match
      if (values.refresh) {
        await live.setViewport(phone);
        await live.bringToFront();
        await live.goto(
          `https://www.ff.bio/ui/evangelion/components/${name}?theme=${theme}`,
          { waitUntil: "networkidle2" },
        );
        await wait(1500);
        saved[`${theme} ${name}`] = await live.$eval(`main.eu-main ${sel}`, (e) => ({
          w: e.getBoundingClientRect().width,
          h: e.getBoundingClientRect().height,
          glow: getComputedStyle(e).boxShadow,
        }));
      }
      const l = saved[`${theme} ${name}`];
      await page.bringToFront();
      await page.setViewport(phone);
      await page.goto(`${demo.url}/instruments?theme=eva-${theme}`, {
        waitUntil: "networkidle2",
        timeout: 120_000,
      });
      await page.waitForSelector(demoSel);
      await wait(800);
      // bundled Geist sets the Modern and Mono title about 4px wider than live's build,
      // and live has under 3px to spare on that line: give the demo card those 4px
      const extra = name === "waveform" && theme !== "original" ? 4 : 0;
      const d = await page.$eval(
        demoSel,
        async (e, w) => {
          e.style.width = `${w}px`;
          await new Promise((r) => setTimeout(r, 400));
          return {
            h: e.getBoundingClientRect().height,
            glow: getComputedStyle(e).boxShadow,
          };
        },
        l.w + extra,
      );
      check(
        Math.abs(d.h - l.h) <= 1,
        `${theme} ${name} 390 at live width ${l.w}+${extra}: height live=${l.h} demo=${d.h}`,
      );
      // loaded without ?post=0, live has the same glow as the demo
      check(
        d.glow === l.glow,
        `${theme} ${name} boxShadow without ?post=0 live=${l.glow} demo=${d.glow}`,
      );
    }
  }
  // reduced motion and a theme switch without a reload, in the real page
  await page.setViewport({ width: 1440, height: 900 });
  for (const reduce of [false, true]) {
    run.step(`reducedMotion=${reduce}`);
    await page.emulateMediaFeatures([
      {
        name: "prefers-reduced-motion",
        value: reduce ? "reduce" : "no-preference",
      },
    ]);
    await page.goto(`${demo.url}/instruments?theme=eva-original`, {
      waitUntil: "networkidle2",
      timeout: 120_000,
    });
    for (const name of Object.keys(PARTS)) {
      const c = `[data-component="${name}"] canvas`;
      await page.waitForSelector(c);
      await page.$eval(c, (e) => e.scrollIntoView({ block: "center" }));
      const shot = () => page.$eval(c, (e) => e.toDataURL());
      await wait(800);
      const a = await shot();
      await wait(1000);
      const b = await shot();
      check(
        (a !== b) === !reduce,
        `${name} reducedMotion=${reduce}: canvas ${a !== b ? "moves" : "holds still"}`,
      );
      if (reduce) {
        await page.evaluate(() => {
          window.__noReload = true;
        });
        const seen = [b];
        for (const theme of ["eva-modern", "eva-mono"]) {
          await page.evaluate((t) => {
            document.documentElement.dataset.theme = t;
          }, theme);
          await wait(500);
          const next = await shot();
          check(
            !seen.includes(next),
            `${name} canvas repaints on switch to ${theme}`,
          );
          seen.push(next);
        }
        check(
          await page.evaluate(() => window.__noReload === true),
          `${name}: no reload`,
        );
        await page.evaluate(() => {
          document.documentElement.dataset.theme = "eva-original";
        });
      }
    }
  }
} finally {
  await browser.close();
  demo.stop();
}
if (values.refresh) await writeJson(LIVE_FILE, saved);
console.log(failed ? `canvases: ${failed} failed` : "canvases: ok");
process.exit(failed ? 1 : 0);
