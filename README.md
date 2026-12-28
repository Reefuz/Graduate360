# Graduate360

**Bridging Graduate Potential with Industry Opportunities.**

Stakeholder demonstration prototype of an integrated graduate employability and career development platform for Malaysia. All people, companies, salaries and statistics are fictional.

Live demo: https://graduate360.vercel.app

## Run locally

```
npm install
npm run dev
```

Open http://localhost:3000 and choose **Enter demo**. No sign-in is needed.

## Demo environments

| Environment | Demo account | Highlights |
|---|---|---|
| Graduate | Aisyah Rahman, BSc Business Analytics | Readiness Score, job matching, skill gap, learning, salary calculator, career tracker |
| University | Dr. Nurul Huda, Universiti Teknologi Seri Mutiara | Employability analytics, graduate directory, skill gap intelligence, collaboration, CSV reports |
| Employer | Daniel Lim, Nusantara Digital Sdn Bhd | Vacancies, candidate discovery and matching, applicants, opportunities, university partnerships |
| Administrator | Farid Ismail, Graduate360 Operations | Platform overview, analytics, users, employer approvals, listing moderation, content, national insights |

Switch environments from **Viewing as** in the top bar. **Reset demo data** in the account menu restores the original dataset.

## Shared data

All four environments read and write one Zustand store (`src/lib/store.ts`), saved to localStorage. For example:

- A graduate raises a skill. Skill readiness, the Readiness Score, job matches, employer candidate views and university gap analytics all update.
- An employer publishes a vacancy. It appears in the graduate marketplace and in university demand analytics.
- A graduate applies. The application appears for the employer and in the admin activity feed. Status changes notify the graduate.
- A university publishes a programme. Graduates can enrol, and enrolments appear in university training analytics.

## Formulas

- **Job match** (`src/lib/matching.ts`): 30% qualification relevance + 40% skill compatibility + 20% experience + 10% career interest. Deterministic, no random values.
- **Readiness Score** (`src/lib/readiness.ts`): 25% academic + 35% skills + 20% experience + 20% career preparation. A guidance indicator, not a prediction of employment.
- **Skill readiness** (`src/lib/calculations.ts`): sum of min(current, required) divided by sum of required.
- **Budget**: expenses = rent + food + transport + utilities + other. Disposable = income − expenses. Savings = disposable − commitments.

## Checks

With the app running on port 3000:

```
node scripts/smoke.mjs   # every route loads without errors
node scripts/flows.mjs   # cross-environment scenarios
```

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui (Base UI), Lucide, Recharts, Framer Motion, Zustand. Each store action maps to a future API call, so a backend such as Supabase can replace localStorage later.
