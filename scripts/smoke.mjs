// Dev helper: visit every route, report runtime errors, save a first-viewport screenshot.
// Usage: node scripts/smoke.mjs [baseUrl]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const routes = [
  "/", "/demo",
  "/graduate/dashboard", "/graduate/profile", "/graduate/jobs", "/graduate/applications", "/graduate/skills", "/graduate/learning", "/graduate/salary", "/graduate/career", "/graduate/notifications",
  "/employer/dashboard", "/employer/vacancies", "/employer/candidates", "/employer/matching", "/employer/applicants", "/employer/opportunities", "/employer/universities", "/employer/notifications",
  "/university/dashboard", "/university/analytics", "/university/graduates", "/university/skills", "/university/collaboration", "/university/training", "/university/reports", "/university/notifications",
  "/admin/dashboard", "/admin/analytics", "/admin/users", "/admin/employers", "/admin/listings", "/admin/content", "/admin/insights", "/admin/notifications",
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
  const res = await page.goto(base + r, { waitUntil: "networkidle" });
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
