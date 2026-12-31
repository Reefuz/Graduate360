// Dev helper: end-to-end checks of the cross-module scenarios in the brief.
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
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(600);
};
const main = () => page.locator("main").innerText();
const modal = () => page.getByRole("dialog");

await go("/");
await page.evaluate(() => localStorage.clear());

/* 1. Student adds a project and submits it; employer sees and verifies it */
await go("/student/projects");
await page.getByRole("button", { name: "Add project" }).first().click();
await page.fill("#pf-t", "Google Ads test for a student society");
await page.fill("#pf-d", "Ran a two-week search ad test with a RM50 budget and reported cost per sign-up.");
await page.fill("#pf-r", "Campaign analyst");
await modal().getByRole("button", { name: "Digital Analytics" }).click();
await modal().getByRole("button", { name: "SEO and Search Marketing" }).click();
await page.fill("#pf-url", "https://example.com/sample/ads-test");
await modal().getByRole("button", { name: "Add project", exact: true }).click();
await page.waitForTimeout(300);
const card = page.locator("div.rounded-2xl", { hasText: "Google Ads test for a student society" }).last();
await card.getByRole("button", { name: "Submit for verification" }).click();
await page.waitForTimeout(300);
check((await card.innerText()).includes("Awaiting verification"), "Student project submitted for verification");
await go("/student");
check((await main()).includes("Supported by evidence"), "Skills Passport shows evidence-supported skills");

await go("/employer/requests");
check((await main()).includes("Google Ads test for a student society"), "Request appears in the Employer Verification Portal");
const req = page.locator("div.rounded-2xl", { hasText: "Google Ads test for a student society" }).last();
await req.getByRole("button", { name: "Start review" }).click();
await modal().getByLabel("I reviewed the evidence").check();
await modal().getByLabel(/matches what I observed/).check();
for (const k of ["technical", "problemSolving", "communication", "teamwork", "execution"]) await page.selectOption(`#rt-${k}`, "4");
await page.fill("#rv-c", "Clear test design and honest reporting of results.");
await modal().getByRole("button", { name: "Verify skills" }).click();
await page.waitForTimeout(400);
await go("/student/projects");
const verified = page.locator("div.rounded-2xl", { hasText: "Google Ads test for a student society" }).last();
check(/Verified by Daniel Lim/.test(await verified.innerText()), "Verification by the employer appears on the student's record");
check(!(await verified.innerText()).includes("SAMPLE VERIFICATION"), "A real prototype verification is not labelled as sample");

/* 2. Employer adds a missing competency; university skills gap reflects it */
await go("/university/skills");
const before = (await main()).includes("Project Management");
await go("/employer/requirements");
await page.getByRole("button", { name: "Add a missing competency" }).click();
await page.selectOption("#rq-s", "pm");
await modal().getByRole("button", { name: "Marketing", exact: true }).click();
await modal().getByRole("button", { name: "Save" }).click();
await page.waitForTimeout(300);
await go("/university/skills");
check(!before && (await main()).includes("Project Management"), "New employer requirement appears in university skills gap analysis");

/* 3. University creates an intervention; it appears in the experiment tracker */
await page.locator("li", { hasText: "Project Management" }).getByRole("button", { name: "Create intervention" }).first().click();
await page.fill("#ui-b", "0 of 40 students (to be measured)");
await page.fill("#ui-tg", "10 of 40 students");
await modal().getByRole("button", { name: "Create intervention" }).click();
await page.waitForTimeout(300);
await go("/lab/experiments");
check((await main()).includes("Practical project management workshop"), "University intervention appears in the Living Lab experiment tracker");

/* 4. CEO assigns owner, reviews, records and completes an intervention */
await go("/ceo");
await page.getByRole("button", { name: "View details and act" }).first().click();
await page.selectOption('select[aria-label="Assign owner"]', "Career Services");
await modal().getByRole("button", { name: "Assign" }).click();
await modal().getByRole("button", { name: "Mark as under review" }).click();
await modal().getByRole("button", { name: "Record an intervention" }).click();
await page.fill("#iv-g", "12 of 40 graduates reviewed with employers");
await modal().getByRole("button", { name: "Save intervention" }).click();
await page.waitForTimeout(300);
await modal().getByRole("button", { name: "Mark intervention completed" }).click();
await page.fill("#iv-a", "9 of 40 graduates reviewed");
await page.fill("#iv-n", "Employers were slower to respond than planned.");
await modal().getByRole("button", { name: "Mark completed" }).click();
await page.waitForTimeout(300);
const m = await modal().innerText();
check(m.includes("Intervention completed") && m.includes("9 of 40 graduates reviewed"), "Alert shows completed status and measured outcome");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
check((await main()).includes("Measured: 9 of 40 graduates reviewed"), "Dashboard 'one measurable result' reflects the outcome");
await go("/lab/experiments");
check((await main()).includes("9 of 40 graduates reviewed"), "Completed CEO intervention updates the linked experiment");

/* 5. Team records a graduate interview; discovery table and progress update */
await go("/lab/interviews");
check((await main()).includes("0 / 10"), "Interview progress starts at zero");
await page.fill("#g-code", "G-01");
await page.fill("#g-year", "2024");
await page.selectOption("#g-use", "no");
await page.fill("#g-ans", "Not really yet. My job does not use my degree.");
await page.fill("#g-ch", "Could not show employers what I had actually done.");
await page.selectOption("#g-con", "given");
await page.getByRole("button", { name: "Save interview" }).click();
await page.waitForTimeout(300);
check((await main()).includes("1 / 10"), "Graduate interview progress updates");
await go("/lab/discovery");
const clientRow = page.locator("tr", { has: page.locator('textarea[aria-label="Perspective for Client"]') });
check((await clientRow.innerText()).includes("1 recorded"), "Discovery table shows the recorded interview");
await clientRow.getByRole("button", { name: /Use latest pain/ }).click();
await page.waitForTimeout(200);
check((await page.locator('textarea[aria-label="Biggest pain we heard for Client"]').inputValue()).includes("Could not show employers"), "Pain point copied from the consented interview");

/* Checklist and persistence */
await page.locator('textarea[aria-label="Notes for question 1"]').fill("Final-year students first: they can act on it this semester.");
await page.selectOption('select[aria-label="Status for question 1"]', "answered");
await page.waitForTimeout(200);
check((await main()).includes("1 of 8 answered"), "Checklist progress updates");
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(600);
check((await page.locator('textarea[aria-label="Notes for question 1"]').inputValue()).startsWith("Final-year"), "Checklist and table persist after refresh");

/* 6. Landing page: hero copy, sample gap figures, tabs, stepper and collapsible scope */
await go("/");
const home = await page.locator("body").innerText();
check(home.includes("Graduate employment isn’t graduate success.") && home.includes("94%") && home.includes("49%"), "Landing hero and 94% vs 49% SAMPLE DATA gap");
await page.getByRole("tab", { name: "Employer" }).click();
check((await page.locator("#gap-panel").innerText()).includes("transcript"), "Chapter 01 viewpoint tabs switch");
await page.getByRole("button", { name: "Stage 3: Satisfied graduates" }).click();
check(/stage 03 of 06/i.test(await page.locator("#loop").innerText()), "Chapter 02 stepper moves to stage 3");
await page.getByText("Read the scope, data labels and guardrails").click();
check(await page.locator("#scope details").evaluate((d) => d.open), "Chapter 04 guardrails expand");

/* 7. CEO dashboard sections A to G and programme focus */
await go("/ceo");
const ceo = await main();
check(["Executive overview", "Programme intelligence", "Early warning", "Risk explanation", "Recommended actions", "Intervention monitoring", "Outcome monitoring"].every((t) => ceo.includes(t)), "CEO dashboard shows sections A to G");
const mechRow = page.locator("tr", { hasText: "Mechanical Engineering" });
await mechRow.getByRole("button", { name: "Focus" }).click();
await page.waitForTimeout(300);
check((await main()).includes("Risk explanation · BEng Mechanical Engineering"), "Programme focus changes the risk explanation");
await page.locator("tr", { hasText: "Mechanical Engineering" }).getByRole("button", { name: "Show all" }).click();

/* 8. Administration: invite, change role, configuration feeds data quality */
await go("/admin/users");
await page.fill("#au-n", "Nadia Yusof");
await page.fill("#au-e", "not-an-email");
await page.fill("#au-o", "Faculty of Business (sample)");
await page.getByRole("button", { name: "Invite" }).click();
check(!(await main()).includes("nadia"), "Invalid email is rejected");
await page.fill("#au-e", "nadia.yusof@demo.graduate360.my");
await page.getByRole("button", { name: "Invite" }).click();
await page.waitForTimeout(300);
check((await main()).includes("nadia.yusof@demo.graduate360.my"), "Admin can invite a user");
check(await page.locator('select[aria-label="Role for Siti Rahman"]').isDisabled(), "Admin cannot change their own role");
await go("/admin/settings");
await page.fill("#cfg-minCohortSize", "60");
await page.getByRole("button", { name: "Save configuration" }).click();
await page.waitForTimeout(300);
await go("/admin/data");
check((await main()).includes("below the minimum of 60"), "Configuration threshold changes the data quality check");
await go("/admin");
check((await main()).includes("Configuration changed: minCohortSize = 60") && (await main()).includes("Invited Nadia Yusof"), "Audit log records admin changes");

/* 10. Showcase feed: cards render, like toggles and persists */
await go("/student/showcase");
const cards = page.locator("section[aria-label]");
check((await cards.count()) >= 3, "Showcase feed renders project cards");
const firstCard = cards.first();
check((await firstCard.innerText()).includes("SAMPLE DATA"), "Showcase card is labelled SAMPLE DATA");
await firstCard.getByRole("button", { name: "Like" }).click();
await page.waitForTimeout(200);
check((await firstCard.getByRole("button", { name: "Remove like" }).count()) === 1, "Liking a Showcase card toggles it");
await go("/employer/discover");
check((await page.locator("section[aria-label]").count()) >= 3, "Employer Discover shows the same feed");

/* Reset */
await go("/lab/discovery");
await page.getByRole("button", { name: "Account menu" }).click();
await page.getByRole("menuitem", { name: "Reset demo data" }).click();
await page.getByRole("button", { name: "Reset data" }).click();
await page.waitForTimeout(400);
check((await page.locator('textarea[aria-label="Notes for question 1"]').inputValue()) === "", "Reset restores the blank checklist");

check(errors.length === 0, `No runtime errors${errors.length ? ": " + errors.join(" | ") : ""}`);
await browser.close();
console.log(failed ? `${failed} check(s) failed` : "All flow checks passed");
process.exit(failed ? 1 : 0);
