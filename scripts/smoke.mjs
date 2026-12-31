// Dev helper: visit every route, report runtime errors, save a first-viewport screenshot.
// Usage: node scripts/smoke.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const routes = [
  "/", "/demo",
  "/ceo", "/ceo/board", "/ceo/risks", "/ceo/outcomes", "/ceo/skills", "/ceo/loop", "/ceo/notifications",
  "/student", "/student/projects", "/student/profile", "/student/showcase", "/student/notifications",
  "/employer", "/employer/discover", "/employer/requests", "/employer/candidates", "/employer/requirements", "/employer/collaboration", "/employer/notifications",
  "/university", "/university/programmes", "/university/skills", "/university/interventions", "/university/verification", "/university/feedback", "/university/notifications",
  "/lab", "/lab/evidence", "/lab/interviews", "/lab/insights", "/lab/experiments", "/lab/discovery", "/lab/notifications",
  "/admin", "/admin/users", "/admin/access", "/admin/data", "/admin/settings", "/admin/notifications",
];

mkdirSync(".shots/smoke", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let failures = 0;
for (const r of routes) {
  const errors = [];
  const onConsole = (m) => m.type() === "error" && errors.push(m.text());
  const onError = (e) => errors.push(e.message);
  page.on("console", onConsole);
  page.on("pageerror", onError);
  const res = await page.goto(base + r, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(900);
  const text = await page.locator("main, body").first().innerText();
  const broken = /Application error|Unhandled Runtime Error|This page could not be found/i.test(text);
  await page.screenshot({ path: `.shots/smoke/${r === "/" ? "home" : r.slice(1).replace(/\//g, "_")}.png` });
  page.off("console", onConsole);
  page.off("pageerror", onError);
  const ok = res?.status() === 200 && !broken && errors.length === 0;
  if (!ok) failures++;
  console.log(`${ok ? "OK  " : "FAIL"} ${r} ${res?.status()}${broken ? " [error page]" : ""}${errors.length ? " :: " + errors.slice(0, 2).join(" | ").slice(0, 300) : ""}`);
}
await browser.close();
console.log(failures ? `${failures} route(s) failed` : "All routes OK");
process.exit(failures ? 1 : 0);
