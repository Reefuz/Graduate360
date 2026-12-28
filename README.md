# Lebih Cukup Living Lab

**Graduate employment is not the same as graduate success.**

An integrated graduate employability intelligence and career development platform that helps students demonstrate practical ability and helps universities identify hidden graduate employability risks early.

This is an interactive stakeholder prototype. Made-up numbers are labelled **SAMPLE DATA** and describe a fictional "Sample University". There is no real login, student data, data security or verification.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:3000 and choose **Enter the Living Lab**.

## Five connected experiences

| Experience | Route | Demo persona |
|---|---|---|
| CEO Living Lab Dashboard (main product) | `/ceo` | Prof. Hana Aziz |
| Graduate Skills Passport | `/student` | Aina Sofea, BBA Marketing |
| Employer Verification Portal | `/employer` | Daniel Lim, Nusa Digital Agency (sample) |
| University Programme Intelligence | `/university` | Dr. Kamal Hisham, Academic Quality Office |
| Living Lab Experiments | `/lab` | Living Lab team |

All five share one persisted store (`src/lib/store.ts`, saved in localStorage). Examples:

- A student submits a project; it appears in the Employer Verification Portal, and the verification updates the Skills Passport and the CEO "verified skills coverage" measure.
- An employer adds a missing competency; university skills gap analysis and the CEO skills gap update.
- A university creates an intervention; it appears in the Living Lab experiment tracker and the CEO action centre.
- The CEO assigns an owner, records and completes an intervention on a hidden risk alert; the dashboard shows the measured result.
- The team records a graduate interview; research progress and the stakeholder discovery table update.

**Reset demo data** in the account menu restores the original dataset.

## How the numbers work

- Outcome survey responses are generated from fixed counts per programme and year (`src/data/cohort.ts`) so the story is stable: for example, Marketing's employment rate stays high while its degree job-match rate falls.
- Hidden risk alerts are raised by visible rules (`src/lib/metrics.ts`): job-match falling in each of the last two periods, or a quarter or more of employed graduates mismatched and below RM3,000. Alerts flag patterns to investigate. They do not establish causes.
- Skills are self-reported, supported by evidence (a project with a link) or verified (after a lecturer or employer review). These are never merged.
- Interviews, the discovery table and the team checklist start empty and are never pre-filled with findings. Quotes on the insight board can only be copied from consented interviews.

## National statistics

The landing page reproduces the national figures supplied in the project brief, each with a source placeholder. Verify and cite every original report before public presentation. The figures refer to different years, populations and definitions and must not be compared as one dataset.

## Two non-negotiable rules

1. Label made-up numbers "SAMPLE DATA" in the mock-up and in the video.
2. Do not promise higher pay or profit. State what can be measured within one semester.

## Checks

With the app running on port 3000:

```
node scripts/smoke.mjs   # every route loads without runtime errors
node scripts/flows.mjs   # the five cross-module scenarios, persistence and reset
```

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui (Base UI), Lucide, Recharts, Framer Motion, Zustand with localStorage.

The previous Graduate360 prototype is preserved on the `graduate360-archive` branch.
