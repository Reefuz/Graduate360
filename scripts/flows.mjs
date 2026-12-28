// Dev helper: end-to-end checks of the cross-environment scenarios.
// Usage: node scripts/flows.mjs [baseUrl]
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${msg}`);
  if (!ok) failed++;
};
const go = async (path) => {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
};
const statValue = async (label) => (await page.locator(`p:text-is("${label}") >> xpath=../..`).locator("p").nth(1).innerText()).trim();
const mainText = async () => page.locator("main").innerText();

// Fresh dataset
await go("/");
await page.evaluate(() => localStorage.clear());

/* 1. Graduate raises SQL from Beginner to Advanced */
await go("/employer/candidates");
await page.selectOption("#cs", "sql");
await page.waitForTimeout(300);
const before = (await mainText()).includes("Aisyah Rahman");
check(!before, "Employer skill filter (SQL Intermediate+) excludes Aisyah before the update");

await go("/graduate/skills");
const readyBefore = Number(await statValue("Graduate Readiness Score"));
const skillBefore = await statValue("Skill readiness for Data Analyst");
const matchBefore = await statValue("Average job compatibility");
await page.selectOption('select[aria-label="Your SQL level"]', "4");
await page.waitForTimeout(600);
const readyAfter = Number(await statValue("Graduate Readiness Score"));
const skillAfter = await statValue("Skill readiness for Data Analyst");
const matchAfter = await statValue("Average job compatibility");
check(readyAfter > readyBefore, `Readiness recalculated ${readyBefore} -> ${readyAfter}`);
check(skillAfter !== skillBefore, `Skill readiness recalculated ${skillBefore} -> ${skillAfter}`);
check(matchAfter !== matchBefore, `Average job compatibility recalculated ${matchBefore} -> ${matchAfter}`);

await go("/employer/candidates");
await page.selectOption("#cs", "sql");
await page.waitForTimeout(300);
check((await mainText()).includes("Aisyah Rahman"), "Employer candidate discovery reflects Aisyah's new SQL level");

/* 2. Employer publishes a Data Analyst vacancy */
await go("/graduate/jobs");
const countBefore = Number((await page.getByText(/ of \d+ vacancies/).innerText()).match(/of (\d+)/)[1]);
await go("/employer/vacancies");
await page.getByRole("button", { name: "Create vacancy" }).first().click();
await page.getByRole("button", { name: "Fill with a Data Analyst example" }).click();
await page.getByRole("button", { name: "Publish vacancy" }).click();
await page.waitForTimeout(500);
await go("/graduate/jobs");
const countAfter = Number((await page.getByText(/ of \d+ vacancies/).innerText()).match(/of (\d+)/)[1]);
check(countAfter === countBefore + 1, `Marketplace vacancies ${countBefore} -> ${countAfter}`);
check(await page.getByRole("button", { name: "Data Analyst", exact: true }).count() > 0, "New Data Analyst vacancy is visible to graduates");
await go("/university/skills");
check((await mainText()).includes("Power BI"), "University demand analytics include the vacancy's skills");

/* 3. Graduate applies for a vacancy */
await go("/graduate/jobs");
await page.getByRole("button", { name: "Junior Data Analyst", exact: true }).first().click();
await page.getByRole("button", { name: "Apply now" }).click();
await page.getByRole("button", { name: "Submit application" }).click();
await page.waitForTimeout(500);
await go("/employer/applicants");
check((await mainText()).includes("Aisyah Rahman"), "Application appears in the employer applicant list");
await go("/admin/dashboard");
check((await mainText()).includes("Aisyah Rahman applied for Junior Data Analyst"), "Admin activity feed records the application");

/* 4. Employer shortlists; graduate sees it */
await go("/employer/applicants");
const aisyahRow = page.locator("tr", { hasText: "Aisyah Rahman" }).filter({ hasText: "Junior Data Analyst" });
await aisyahRow.locator("select").selectOption("shortlisted");
await page.waitForTimeout(400);
await go("/graduate/applications");
const card = page.locator("div.glass", { has: page.getByRole("button", { name: "Junior Data Analyst", exact: true }) });
check((await card.innerText()).includes("Shortlisted"), "Graduate application tracker shows the employer's status change");
await go("/graduate/notifications");
check((await mainText()).includes("Junior Data Analyst at Nusantara Digital Sdn Bhd: Shortlisted"), "Graduate received a notification");

/* 5. University publishes a training programme; graduate enrols */
await go("/university/training");
await page.getByRole("button", { name: "Publish programme" }).first().click();
await page.fill("#pt", "Cloud Data Pipelines");
await page.fill("#pd", "Build data pipelines on cloud services with real datasets.");
await page.selectOption('select[aria-label="Add skill"]', "cloud");
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.getByRole("button", { name: "Publish", exact: true }).click();
await page.waitForTimeout(400);
await go("/graduate/learning");
await page.getByRole("tab", { name: /All programmes/ }).click();
const prog = page.locator("div.glass", { hasText: "Cloud Data Pipelines" }).last();
check((await prog.count()) > 0, "University programme appears in graduate learning");
await prog.getByRole("button", { name: "Enrol" }).click();
await page.waitForTimeout(300);
await go("/university/training");
const uniCard = page.locator("div.glass", { hasText: "Cloud Data Pipelines" }).last();
check(/1\s*Enrolled/.test(await uniCard.innerText()), "Enrolment appears in university training analytics");

/* 6. Persistence and reset */
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(600);
check((await mainText()).includes("Cloud Data Pipelines"), "Data persists after a browser refresh");
await page.getByRole("button", { name: "Account menu" }).click();
await page.getByRole("menuitem", { name: "Reset demo data" }).click();
await page.getByRole("button", { name: "Reset data" }).click();
await page.waitForTimeout(400);
check(!(await mainText()).includes("Cloud Data Pipelines"), "Reset restores the original dataset");
await go("/graduate/skills");
check((await page.locator('select[aria-label="Your SQL level"]').inputValue()) === "1", "Reset restores Aisyah's SQL to Beginner");

check(errors.length === 0, `No runtime errors${errors.length ? ": " + errors.join(" | ") : ""}`);
await browser.close();
console.log(failed ? `${failed} check(s) failed` : "All flow checks passed");
process.exit(failed ? 1 : 0);
