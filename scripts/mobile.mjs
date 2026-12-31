// Dev helper: report routes whose content is wider than a phone screen (horizontal overflow).
// Usage: node scripts/mobile.mjs [baseUrl]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const routes = [
  "/", "/demo",
  "/ceo", "/ceo/board", "/ceo/risks", "/ceo/outcomes", "/ceo/skills", "/ceo/loop",
  "/student", "/student/projects", "/student/profile", "/student/showcase",
  "/employer", "/employer/discover", "/employer/requests", "/employer/candidates", "/employer/requirements", "/employer/collaboration",
  "/university", "/university/programmes", "/university/skills", "/university/interventions", "/university/verification", "/university/feedback",
  "/lab", "/lab/evidence", "/lab/interviews", "/lab/insights", "/lab/experiments", "/lab/discovery",
  "/admin", "/admin/users", "/admin/access", "/admin/data", "/admin/settings",
];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
let failures = 0;
for (const r of routes) {
  await page.goto(base + r, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(500);
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  const ok = w <= 391;
  if (!ok) failures++;
  console.log(`${ok ? "OK  " : "WIDE"} ${r} ${w}px`);
}
await browser.close();
console.log(failures ? `${failures} route(s) overflow at 390px` : "No horizontal overflow at 390px");
process.exit(failures ? 1 : 0);
