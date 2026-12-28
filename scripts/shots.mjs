// Dev helper: capture screenshots and report console errors for visual QA.
// Usage: node scripts/shots.mjs <outDir> <width>x<height> <path[,path...]> [full|slices]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [outDir = ".shots", size = "1440x900", paths = "/", mode = "slices"] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

for (const p of paths.split(",")) {
  await page.goto(`http://localhost:3000${p}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const base = (p === "/" ? "home" : p.replace(/\//g, "_").replace(/^_/, "")) + `-${width}`;
  if (mode === "slices") {
    let i = 0;
    for (let y = 0; y < total; y += height - 80) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `${outDir}/${base}-s${i}.png` });
      i++;
      if (i >= 8) break;
    }
    console.log(`shots ${base} slices=${i} total=${total}`);
  } else {
    for (let y = 0; y < total; y += 600) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${outDir}/${base}.png`, fullPage: true });
    console.log("shot", base);
  }
}
console.log(errors.length ? errors.join("\n") : "no console errors");
await browser.close();
