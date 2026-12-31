<div align="center">

# Graduate360

### Graduate employment is not the same as graduate success.

**University Graduate Outcome Intelligence and Early Warning Platform.** Graduate360 shows university leaders which programmes produce graduates who are employed but not in work that uses their degree, explains why, recommends what to do, and checks whether it worked.

[![Live demo](https://img.shields.io/badge/Live%20demo-graduate360.vercel.app-2f6bff?style=for-the-badge)](https://graduate360.vercel.app)
[![Enter the demo](https://img.shields.io/badge/Enter%20the%20demo-%2Fdemo-0b111d?style=for-the-badge)](https://graduate360.vercel.app/demo)

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-38bdf8?logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/State-Zustand%20%2B%20localStorage-443e38)
![Status](https://img.shields.io/badge/Status-Interactive%20prototype-d9c3a0)

<img src="docs/screenshots/landing.png" alt="Graduate360 landing page" width="900" />

</div>

> [!IMPORTANT]
> **This is an interactive stakeholder prototype.** Every made-up number is labelled **SAMPLE DATA** and describes a fictional "Sample University". The demo pages have no real login and save changes only in your own browser. A separate verification API (see [docs/BACKEND.md](docs/BACKEND.md)) enforces real sign-in and role checks when Supabase is configured.

---

## Contents

- [The problem](#the-problem)
- [Our big idea](#our-big-idea)
- [How the website flows](#how-the-website-flows)
- [Step-by-step guide](#step-by-step-guide)
- [Four environments](#four-environments)
- [How everything connects](#how-everything-connects)
- [The quality education feedback loop](#the-quality-education-feedback-loop)
- [Screenshots](#screenshots)
- [How the numbers work](#how-the-numbers-work)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Data honesty rules](#data-honesty-rules)
- [Roadmap](#roadmap)
- [FAQ](#faq)

---

## The problem

Malaysian universities may report high graduate employment rates without adequately understanding whether graduates are employed in jobs that use their qualifications, whether their skills match employer expectations, and whether interventions improve long-term career outcomes.

**The central question:** _Which programmes are at risk of producing graduates who are employed, but not achieving meaningful career outcomes?_

The CEO dashboard is organised around four strategic questions:

| | Question | Dashboard sections |
|:-:|---|---|
| 01 | **Where is the risk?** | B. Programme intelligence · C. Early warning |
| 02 | **Why is the risk occurring?** | D. Risk explanation (employment, degree-job alignment and employer-reported competency gaps) |
| 03 | **What should the university do?** | E. Recommended actions, each with a rationale and an owner |
| 04 | **Did the intervention work?** | F. Intervention monitoring · G. Before-and-after outcome monitoring |

Graduate360 looks at four dimensions that a headline employment rate hides:

| # | Dimension | Why it matters |
|:-:|---|---|
| 1 | **Low pay** | Many employed graduates earn only enough for basic living costs. |
| 2 | **Degree-to-job mismatch** | Graduates may work in roles that do not use their qualification. |
| 3 | **Long-term earnings gap** | Differences between matched and mismatched graduates can persist for years. |
| 4 | **Unused skills** | Employers struggle to fill roles while graduate potential goes unused. |

<details>
<summary><b>National context from the project brief</b> (click to expand)</summary>
<br />

These figures are reproduced exactly as supplied in the project brief. **Each source still needs to be verified and cited by the team before any public presentation.** They come from different years, populations and definitions, so they should not be compared as one dataset. They are separate from the SAMPLE DATA used inside the prototype.

| Figure | Statement | Source |
|---|---|---|
| **65.3%** | of degree holders, and 95.2% of diploma holders, earn below RM3,000 per month. | _To be verified_ |
| **RM1,631 vs RM3,159** | monthly pay of 24-year-old mismatched versus matched graduates in 2021. | _To be verified_ |
| **RM2,460 vs RM4,701** | monthly pay of mismatched versus matched graduates by age 30. | _To be verified_ |
| **21.3%** | of graduates in the cited survey felt fully prepared to start work. | _To be verified_ |
| **Nearly 70%** | of Malaysian employers with critical vacancies struggled to fill them because of skills shortages or mismatch. | _To be verified_ |
| **89.8% vs 44.1%** | national reported employability in 2023, versus when only skilled jobs were counted. | _To be verified_ |

</details>

### Three perspectives, one problem

| Who | What they say |
|---|---|
| 🎓 **Client:** students, graduates and parents | _"We invest years and money in a degree, but we cannot be sure it will lead to a job that uses it."_ |
| 🏢 **Employer:** industry | _"We receive many applications, but we cannot easily tell who can do the work."_ |
| 🏛️ **University CEO:** sustainability, ROI and image | _"Our employment rate looks excellent, so we may not notice when our degrees start losing value."_ |

They share one central problem: **nobody can see early whether a degree is turning into well-matched, sustainable work, or prove what a graduate can actually do.**

> These statements frame the problem from the brief. They are not interview quotations.

---

## Our big idea

> _"Our graduates are employed, but we don't know how many are in jobs that don't need their degree. For them, the degree may not feel worth it. For us, that is a hidden risk to quality, reputation and future income. **How might we find out early, and improve the part we can control?**"_

Graduate360 answers with two connected capabilities:

1. **Help students prove their skills** through practical projects, evidence and verification by lecturers and employers.
2. **Help university leadership see hidden risk early**, decide who acts, and measure what changed.

> Graduate360 is **not** a job portal, internship portal, recruitment platform or salary calculator. It helps universities move from asking _"are our graduates employed?"_ to _"is our education turning into meaningful, well-matched and sustainable careers?"_

---

## How the website flows

Graduate360 has three layers: a public **landing page**, a **Demo Access** page where you pick an environment, and the **workspaces** inside each environment. All workspaces share one dataset, so an action in one shows up in the others.

```mermaid
flowchart TD
    L["Landing page /<br/>Chapters 01 to 04"] -- Enter Living Lab --> D["Demo Access /demo<br/>choose an environment"]
    L -- CEO Dashboard --> CEO

    D --> UNI
    D --> GRAD
    D --> EMP
    D --> ADM

    subgraph UNI["University environment"]
        CEO["CEO Dashboard /ceo<br/>(flagship)"]
        PI["Programme Intelligence /university"]
        LAB["Living Lab /lab"]
    end
    subgraph GRAD["Graduate environment"]
        SP["Skills Passport /student"]
    end
    subgraph EMP["Employer environment"]
        EV["Employer Verification /employer"]
    end
    subgraph ADM["Administration environment"]
        AD["Administration /admin"]
    end
```

### 1. Landing page (`/`)

| Part | What it does |
|---|---|
| **Hero** | States the idea and offers two ways in: **Enter Living Lab** (goes to Demo Access) and **CEO Dashboard** (goes straight to `/ceo`). |
| **Chapter 01: The gap** | Shows 94% employed against 49% in a degree-aligned job (SAMPLE DATA). The **Student / Employer / CEO** tabs show the same problem from each viewpoint. |
| **Chapter 02: The feedback loop** | A six-stage stepper. Each stage shows the proof that would show it is working. |
| **Chapter 03: The ecosystem** | The five products, each with an **Open** link. |
| **Chapter 04: Scope and guardrails** | A collapsible panel with the data rules, labels, SDG notes and national statistics. |

### 2. Demo Access (`/demo`)

Cards grouped by environment. Click **Enter** on a card to open that workspace. There is no login: you play each role in turn.

### 3. Inside a workspace

Every workspace has the same frame:

| Element | Where | What it does |
|---|---|---|
| **Sidebar** | Left | The environment name, the workspace name and its pages. |
| **Breadcrumb** | Top bar, left | Where you are, for example _University / Living Lab / Interviews_. |
| **SAMPLE DATA** | Top bar | Reminds you the figures are fictional. |
| **Bell** | Top bar | Notifications caused by actions in other workspaces. |
| **Viewing as** | Top bar | Switch to any other workspace, grouped by environment. |
| **Account menu** (initials) | Top bar, right | **Reset demo data** and **Exit to Demo Access**. |

### 4. Reading the CEO dashboard

The CEO dashboard reads from top to bottom, answering four questions in order:

```mermaid
flowchart LR
    A["A. Executive overview<br/>headline measures"] --> Q1
    subgraph Q1["01 Where is the risk?"]
        B["B. Programme intelligence"] --> C["C. Early warning"]
    end
    Q1 --> Q2
    subgraph Q2["02 Why?"]
        DD["D. Risk explanation"]
    end
    Q2 --> Q3
    subgraph Q3["03 What should we do?"]
        E["E. Recommended actions"]
    end
    Q3 --> Q4
    subgraph Q4["04 Did it work?"]
        F["F. Intervention monitoring"] --> G["G. Before and after"]
    end
```

### 5. How data travels between environments

```mermaid
flowchart LR
    G1["Graduate<br/>adds and submits a project"] --> E1["Employer<br/>verifies it"]
    G1 --> U0["Programme Intelligence<br/>lecturer verifies it"]
    E1 --> G2["Graduate<br/>skill shows as Verified"]
    U0 --> G2
    G2 --> C1["CEO<br/>verified skills coverage rises"]
    E2["Employer<br/>adds a missing competency"] --> U1["Programme Intelligence<br/>skills gap updates"]
    E2 --> C2["CEO<br/>skills gap updates"]
    U1 -- Create intervention --> L1["Living Lab<br/>experiment tracker"]
    C3["CEO<br/>early warning: assign, act"] -- Record an intervention --> L1
    C3 --> C4["CEO<br/>section G: before, target, after"]
    L2["Living Lab<br/>consented interviews"] --> L3["Discovery table and checklist"]
    A1["Administration<br/>thresholds and users"] --> A2["Data quality checks and audit log"]
```

---

## Step-by-step guide

Follow these steps in order to see one story travel through every environment. Each step names the exact page and button. It takes about 10 minutes.

> [!TIP]
> Start fresh: open the **account menu** (your initials, top right) and choose **Reset demo data**. Use **Viewing as** in the top bar to switch workspace at any step.

<details open>
<summary><b>Part 1. Understand the problem (landing page)</b></summary>
<br />

1. Open **[graduate360.vercel.app](https://graduate360.vercel.app)**.
2. Scroll to **Chapter 01: The gap**. Compare **94% employed** with **49% in a job that uses the degree**.
3. Click the **Student**, **Employer** and **CEO** tabs to see each viewpoint.
4. In **Chapter 02**, click through the six stages with the arrow buttons.
5. In **Chapter 04**, click **Read the scope, data labels and guardrails** to see the rules for the data.
6. Click **Enter Living Lab** at the top. Demo Access opens.

</details>

<details open>
<summary><b>Part 2. Find the risk (CEO Dashboard)</b></summary>
<br />

1. On Demo Access, under **University**, click **Enter** on **CEO Dashboard**.
2. Read the central question at the top, then section **A. Executive overview**.
3. In **B. Programme intelligence**, see that **BBA Marketing** has high employment but falling degree-job alignment and a **High risk** warning.
4. Click **Focus** on another programme, such as Mechanical Engineering. Section **D. Risk explanation** switches to it. Click **Show all** to go back.
5. In **D. Risk explanation**, read the chart and the **Evidence behind the warning**.
6. In **E. Recommended actions**, read the suggested action and its rationale.

</details>

<details open>
<summary><b>Part 3. Act on the risk (CEO Dashboard)</b></summary>
<br />

1. In **C. Early warning**, click **View details and act** on the Marketing alert.
2. Under **Action owner**, choose **Career Services** and click **Assign**.
3. Click **Mark as under review**.
4. Click **Record an intervention**. Enter a **Target**, for example _12 of 40 graduates reviewed with employers_, and click **Save intervention**.
5. Close the window. The intervention now appears in **F. Intervention monitoring** and in the Living Lab experiment tracker.

</details>

<details open>
<summary><b>Part 4. Prove a skill (Graduate)</b></summary>
<br />

1. Switch **Viewing as** to **Graduate**. The **Skills Passport** opens.
2. In the sidebar, open **Projects and evidence** and click **Add project**.
3. Fill in the title, description and your role. Pick at least one skill, add an **evidence link** and choose **Nusa Digital Agency (sample)** as the verifier.
4. Click **Add project**, then **Submit for verification** on the new project. Its status becomes **Awaiting verification**.

</details>

<details open>
<summary><b>Part 5. Verify the skill (Employer)</b></summary>
<br />

1. Switch **Viewing as** to **Employer**. The bell shows a new request.
2. Open **Verification requests** and click **Start review** on the project.
3. Tick **I reviewed the evidence** and the confirmation that the work matches what you observed.
4. Rate the five competencies, write a comment and click **Verify skills**.
5. Switch back to **Graduate**. The project and its skills now show **Verified by Daniel Lim**.
6. Switch to **CEO**, open **Five-part board** and see **Verified skills coverage** rise.

</details>

<details open>
<summary><b>Part 6. Flag a missing skill (Employer, then Programme Intelligence)</b></summary>
<br />

1. As **Employer**, open **Industry requirements** and click **Add a missing competency**.
2. Choose a skill such as **Project Management**, select **Marketing**, and click **Save**.
3. Switch **Viewing as** to **Programme Intelligence** and open **Skills gap analysis**. The new requirement now appears.
4. Click **Create intervention** next to it, enter a baseline and a target, and click **Create intervention**.

</details>

<details open>
<summary><b>Part 7. Record real research (Living Lab)</b></summary>
<br />

1. Switch **Viewing as** to **Living Lab**.
2. Open **Evidence standards** to see the five data labels, the metric definitions and the validation questions.
3. Open **Experiment tracker**. The interventions from Parts 3 and 6 are listed there.
4. Open **Interviews**. Record an interview you actually held: a participant code (never a name), the answers, and **Consent: given**. Click **Save interview**. Progress moves to **1 / 10**.
5. Open **Discovery and decisions**. In the **Client** row, click **Use latest pain** to copy the pain point from the interview.
6. In the checklist, write notes for a question and set it to **Answered**.

</details>

<details open>
<summary><b>Part 8. Check whether it worked (CEO Dashboard)</b></summary>
<br />

1. Switch **Viewing as** to **CEO**.
2. In **C. Early warning**, click **View details and act** on the Marketing alert again.
3. Click **Mark intervention completed**. Enter the **Measured result**, for example _9 of 40 graduates reviewed_, and what you learned. Click **Mark completed**.
4. Close the window. **G. Outcome monitoring** now shows the before, the target and the measured after. Nothing is called an improvement until an after result exists.

</details>

<details open>
<summary><b>Part 9. Govern the platform (Administration)</b></summary>
<br />

1. Switch **Viewing as** to **Administration**.
2. Open **User management**. Enter a name, a valid email, a role and an organisation, then click **Invite**. Note that you cannot change your own role or status.
3. Open **Configuration**, change **Minimum cohort size** to 60 and click **Save configuration**.
4. Open **Data governance**. The cohort size check now fails against the new threshold.
5. Open **Overview**. The audit log lists the invitation and the configuration change, and **Service status** shows whether the verification API is configured.

</details>

When you are done, open the **account menu** and choose **Reset demo data** to start again.

---

## Four environments

| Environment | Workspace | Route | Demo persona | Answers the question |
|---|---|---|---|---|
| **University** | ⭐ **CEO Dashboard** (flagship) | `/ceo` | Prof. Hana Aziz | _Where is the risk, why, what should we do, and did it work?_ |
| | 🏛️ **Programme Intelligence** | `/university` | Dr. Kamal Hisham, Academic Quality Office | _What should we teach next?_ |
| | 🧪 **Living Lab** | `/lab` | Living Lab team | _Is the problem real, and does our fix work?_ |
| **Graduate** | 🎓 **Graduate Skills Passport** | `/student` | Aina Sofea, BBA Marketing | _What can this person really do?_ |
| **Employer** | ✅ **Employer Verification** | `/employer` | Daniel Lim, Nusa Digital Agency (sample) | _Can this candidate do the work?_ |
| **Administration** | 🛡️ **Administration** | `/admin` | Siti Rahman, platform administrator | _Who has access, and is the data fit to report?_ |

All personas, employers and the institution are fictional.

<details>
<summary><b>⭐ CEO Dashboard</b>: the flagship executive view</summary>
<br />

| Page | What you can do |
|---|---|
| **CEO dashboard** `/ceo` | Sections A to G around the four strategic questions: executive overview, programme intelligence table with **Focus**, early warning, risk explanation chart (employment vs degree-job alignment vs employer-reported competency gaps), recommended actions with rationale, intervention monitoring, and before/after outcome monitoring that claims no improvement until an after measure exists. |
| **Five-part board** `/ceo/board` | The five-part dashboard: key measures, skills gap bars, hidden risk alert, student skills record and **Your own idea**, plus a table of the question each part answers. |
| **Risks and actions** `/ceo/risks` | Full alert workflow: view evidence, assign an owner, mark under review, record an intervention, mark it complete and view the outcome. Includes the Decision and Action Centre. |
| **Graduate outcomes** `/ceo/outcomes` | Matched and mismatched employment, salary bands, satisfaction, readiness and employment quality trends by programme. |
| **Skills gap** `/ceo/skills` | Employer demand against graduate proficiency, with programme-level gaps and skills needing curriculum attention. |
| **Feedback loop** `/ceo/loop` | The interactive six-stage theory of change, with a weakest-link explorer. |

**Key measures:** graduate employment rate, degree-job alignment, employer-reported competency gap, employed but under-utilised (employed, not degree-aligned and earning below RM3,000), and programmes on early warning.

</details>

<details>
<summary><b>🎓 Graduate Skills Passport</b>: evidence-based skills record</summary>
<br />

- Add projects with title, description, role, skills, tools, an evidence link, a lecturer or employer verifier and a completion date.
- Every skill is shown at one of three levels, which are never merged:

  | Level | Meaning |
  |---|---|
  | 💬 **Self-reported** | The student says so. No evidence yet. |
  | 📄 **Supported by evidence** | Used in a project with an evidence link. |
  | ✅ **Verified** | Confirmed by a lecturer or employer after a review. |

- Submit a project for verification. It goes to the employer portal or the lecturer queue.
- See skills development over time and preview the shareable profile an employer would see.
- **Showcase** (`/student/showcase`): a full-screen, vertical, swipeable feed of project videos, one per screen, with like, save and a copy-candidate-link action. Each card is labelled SAMPLE DATA and shows whether the project is verified or evidenced.
- Editing a verified project's title, skills or evidence removes the verification until it is reviewed again.

</details>

<details>
<summary><b>✅ Employer Verification Portal</b>: review real work, not just transcripts</summary>
<br />

- Review verification requests: open the evidence, confirm the student's role, rate **technical competence, problem-solving, communication, teamwork and practical execution**, then verify or request changes.
- Compare a **transcript** with a **verified skills record** for the same candidate.
- **Discover** (`/employer/discover`): the same Showcase feed, read-only, to browse graduate project videos and jump to a candidate's record.
- Maintain **industry-required skills**. Changes flow straight into the university and CEO skills gap views.
- Propose collaborations with programmes based on the gaps you see.

</details>

<details>
<summary><b>🏛️ University Programme Intelligence</b>: department workspace</summary>
<br />

- Graduate outcome analytics by programme and year, with the risks and actions raised for that programme.
- A sample programme comparison, side by side.
- Skills gap analysis against employer requirements, with curriculum improvement opportunities and one-click **Create intervention**.
- Training and intervention tracking with measured results.
- Lecturer verification of student projects.
- Graduate feedback, consented Living Lab interview answers, and industry collaboration records.
- CSV export on outcome, comparison, skills gap, intervention and collaboration tables.

</details>

<details>
<summary><b>🧪 Living Lab Experiments</b>: prove the problem, test the fix</summary>
<br />

- **Interviews** with graduates, employers and university leadership, built around the central question: _"Was your degree worth it, and would you choose us again?"_ Targets: 10 graduates, 5 employers, 3 leadership interviews. Progress starts at zero.
- **Insight board** with unvalidated assumptions, validated insights and invalidated ones. Quotes can only be copied word for word from consented interviews.
- **Experiment tracker** with hypothesis, risk, target group, intervention, owner, baseline, target, dates, actual outcome, evidence and learning. Limited to one semester.
- **Stakeholder discovery table** (Client, Employer, University CEO), editable and blank to start, with buttons that pull recorded interview data in.
- **Team decision checklist** of eight questions, each marked _not started_, _in progress_ or _answered_ with notes. A question cannot be marked answered without notes.
- **Evidence standards** (`/lab/evidence`): the five data labels (verified real, user-submitted, demo, simulated, generated recommendation), metric definitions (employment, skilled employment, degree-job alignment, salary, satisfaction, progression, employer feedback), the fields a real statistic needs before it is shown as verified, validation questions, the convenience-sample caveat, and how the work relates to SDG 4 and SDG 8.

</details>

<details>
<summary><b>🛡️ Administration</b>: accounts, access, data governance and monitoring</summary>
<br />

| Page | What you can do |
|---|---|
| **Overview and monitoring** `/admin` | Account counts, data quality issues, live verification-backend status from `/api/health`, the audit log and platform activity. |
| **User management** `/admin/users` | Invite users (validated), change role or status. Administrators cannot change their own account. Every change is audited. |
| **Access control** `/admin/access` | The intended permission matrix per workspace and the rules the verification API enforces on the server. |
| **Data governance and quality** `/admin/data` | Every data source with its provenance label, owner and retention, plus quality checks (cohort size, employer form volume, uncited statistics, consent, retention, stale verifications, interventions without baselines). |
| **Configuration** `/admin/settings` | Thresholds used by the quality checks, and the privacy rules that cannot be switched off. |

</details>

---

## How everything connects

All workspaces read and write **one shared store** ([`src/lib/store.ts`](src/lib/store.ts)), saved in the browser's localStorage. A change made in one experience shows up in the others straight away.

```mermaid
flowchart LR
    S["🎓 Skills Passport<br/>student adds project"] -- submit for verification --> E["✅ Employer Portal<br/>reviews and verifies"]
    E -- verified skills --> S
    S -- verified skills coverage --> C["⭐ CEO Dashboard"]
    E -- industry requirements --> U["🏛️ Programme Intelligence<br/>skills gap"]
    E -- employer demand --> C
    C -- risk alert: owner and intervention --> L["🧪 Living Lab<br/>experiment tracker"]
    U -- training intervention --> L
    U -- lecturer verification --> S
    L -- interviews and insights --> D["Discovery table<br/>and checklist"]
    L -- measured outcome --> C
```

| When this happens… | …this updates |
|---|---|
| A student submits a project | It appears in the employer's **Verification requests** or the university's **Lecturer verification** queue. |
| An employer verifies it | The student's skills become **Verified** and the CEO's _verified skills coverage_ rises. |
| An employer adds a missing competency | University **skills gap analysis** and the CEO **skills gap** reflect the new demand. |
| The university creates an intervention | It appears in the Living Lab **experiment tracker** and the CEO **action centre**. |
| The CEO records and completes an intervention | The alert status, the dashboard's _measurable result_ and the linked experiment all update. |
| The team records an interview | **Research progress** and the **stakeholder discovery table** update. |

---

## The quality education feedback loop

> **"Quality education can pay for itself, starting with well-matched jobs."**

```mermaid
flowchart LR
    A["1 · Quality education<br/><i>Real projects, current skills</i>"] --> B["2 · Well-matched jobs<br/><i>Work that uses the degree</i>"]
    B --> C["3 · Satisfied graduates<br/><i>They recommend us</i>"]
    C --> D["4 · Strong business image<br/><i>Proof, not slogans</i>"]
    D --> E["5 · Stable enrolment<br/><i>Steadier fee income</i>"]
    E --> F["6 · Return on investment<br/><i>Money to improve teaching</i>"]
    F --> A
    style B fill:#dbe7ff,stroke:#2f6bff,stroke-width:3px,color:#0b111d
```

This is a **proposed theory of change**, not a guarantee. In the app, select any stage to see the evidence that could show progress and the module that supports it. **Explore the weakest link** highlights the stage with the lowest measurable SAMPLE indicator, as a prompt for what to test first. Stages 5 and 6 cannot be measured within one semester.

---

## Screenshots

<table>
  <tr>
    <td width="50%"><b>CEO dashboard</b><br /><img src="docs/screenshots/ceo-dashboard.png" alt="CEO dashboard" /></td>
    <td width="50%"><b>Five-part board</b><br /><img src="docs/screenshots/dashboard-board.png" alt="Five-part dashboard board" /></td>
  </tr>
  <tr>
    <td><b>Interactive feedback loop</b><br /><img src="docs/screenshots/feedback-loop.png" alt="Six-stage feedback loop" /></td>
    <td><b>Graduate Skills Passport</b><br /><img src="docs/screenshots/skills-passport.png" alt="Skills Passport" /></td>
  </tr>
  <tr>
    <td><b>Employer Verification Portal</b><br /><img src="docs/screenshots/employer-verification.png" alt="Employer verification requests" /></td>
    <td><b>University Programme Intelligence</b><br /><img src="docs/screenshots/programme-intelligence.png" alt="Programme skills gap analysis" /></td>
  </tr>
  <tr>
    <td colspan="2"><b>Living Lab: stakeholder discovery and team checklist</b><br /><img src="docs/screenshots/living-lab.png" alt="Discovery table and checklist" /></td>
  </tr>
</table>

---

## How the numbers work

<details>
<summary><b>Sample outcome data</b></summary>
<br />

[`src/data/cohort.ts`](src/data/cohort.ts) generates SAMPLE survey responses for six fictional programmes over four cohorts (2022 to 2025), 50 respondents each. Rates are fixed by design so the demo story is stable. For example, **Marketing's employment rate rises to 94% while its degree-job alignment falls from 66% to 49%, and the share of employer feedback forms reporting a competency gap rises from 22% to 46%.** This storyline is a simulated scenario, labelled SIMULATED in the app. A fixed-seed generator only varies salary, satisfaction and skill self-ratings, so the numbers are identical on every load.

</details>

<details>
<summary><b>Key measures</b></summary>
<br />

| Measure | Definition |
|---|---|
| Employment rate | Employed respondents ÷ all respondents |
| Degree-job alignment | Respondents whose job uses their degree ÷ employed respondents |
| Employer-reported competency gap | Employer feedback forms reporting a competency gap ÷ forms received |
| Feel ready for work | Respondents who report feeling ready ÷ all respondents |
| Employed but under-utilised | Employed, not degree-aligned and earning below RM3,000 ÷ employed respondents |
| Verified skills coverage | Verified skills ÷ all claimed skills across Skills Passports |
| Skills gap | Employer-required level − average graduate self-reported level (1 to 5 scale) |

</details>

<details>
<summary><b>Hidden risk alerts</b></summary>
<br />

Alerts are raised by two visible rules in [`src/lib/metrics.ts`](src/lib/metrics.ts):

1. A programme's degree-job alignment fell in **each of the last two reporting periods**.
2. **One in four or more** employed graduates are mismatched **and** earn below RM3,000.

Each alert shows what changed, why it matters, a suggested action with its rationale, who decides, the risk level, supporting evidence, the date detected and its status. **An alert identifies a pattern that needs investigation. It does not prove what caused it.**

</details>

<details>
<summary><b>Salary information</b></summary>
<br />

Salary bands are shown as context for under-utilisation risk only. They are not salary predictions, and Graduate360 does not promise higher pay.

</details>

---

## Run it locally

**Requirements:** Node.js 20 or newer and npm.

```bash
git clone https://github.com/Reefuz/Graduate360.git
cd Graduate360
npm install
npm run dev
```

Open **http://localhost:3000** and choose **Enter Living Lab**. The demo needs no environment variables, database or accounts. The verification API returns 503 until `NEXT_PUBLIC_SUPABASE_URL` (or `SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` are set in `.env.local`; see [docs/BACKEND.md](docs/BACKEND.md).

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler |
| `npm test` | Run the Vitest unit tests (237 tests, including the verification backend) |

---

## Project structure

<details>
<summary><b>Show the folder tree</b></summary>

```text
src/
├── app/
│   ├── page.tsx              # Editorial landing page: hero and chapters 01 to 04
│   ├── demo/                 # Demo Access, grouped by environment
│   ├── ceo/                  # CEO Dashboard (sections A to G, board, risks, outcomes, skills, loop)
│   ├── student/              # Graduate Skills Passport (passport, projects, shareable profile)
│   ├── employer/             # Employer Verification Portal (requests, candidates, requirements, collaboration)
│   ├── university/           # Programme Intelligence (outcomes, comparison, skills, interventions, verification, feedback)
│   ├── lab/                  # Living Lab (evidence standards, interviews, insights, experiments, discovery)
│   ├── admin/                # Administration (monitoring, users, access, data governance, configuration)
│   └── api/                  # Verification API routes and /api/health
├── components/
│   ├── ceo/                  # KPI cards, risk workflow, action centre, outcome charts
│   ├── passport/             # Skill profile, project form, candidate record
│   ├── employer/             # Verification review workflow
│   ├── university/           # Intervention form, programme filter
│   ├── loop/                 # Interactive six-stage feedback loop
│   ├── landing/              # Editorial landing chapters, navbar, footer
│   ├── layout/               # App shell, role switcher, navigation, logo
│   └── dashboard/ · ui/      # Shared kit and shadcn/ui primitives
├── data/                     # Fictional institution, cohort, passport, personas, framework copy, seed
├── lib/                      # Shared store, metrics and alert rules, CSV export, verification backend
└── types/                    # Domain types
scripts/
├── smoke.mjs                 # Visits every route and reports runtime errors
├── flows.mjs                 # End-to-end cross-module scenarios
└── shots.mjs                 # Screenshot helper for visual checks
```

</details>

**Design system:** one palette for the landing page and every environment, defined in [`src/app/globals.css`](src/app/globals.css). Near-black and neutral greys for surfaces and text, one blue accent for primary actions, selection and the data series that matters, and green, amber and red only for status (good, warning, risk). One sans-serif type family, flat cards with a single border, and one SAMPLE DATA label in the top bar of every page.

**Tech stack:** Next.js (App Router) · React · TypeScript · Tailwind CSS · shadcn/ui (Base UI) · Lucide · Recharts · Framer Motion · Zustand with localStorage · deployed on Vercel.

The store is designed so each action maps to an API call. The curated verification backend (Supabase, zero self-ranking) already exists under `src/lib` and `src/app/api`; wiring the demo pages to it is the next step.

---

## Testing

With the app running on port 3000 (or pass a URL, for example the live site):

```bash
node scripts/smoke.mjs                                # every route loads without runtime errors
node scripts/flows.mjs                                # cross-module scenarios, persistence and reset
node scripts/mobile.mjs                               # no route is wider than a 390px phone screen
node scripts/flows.mjs https://graduate360.vercel.app # run against the live deployment
```

<details>
<summary><b>What <code>flows.mjs</code> checks</b></summary>
<br />

- A student project is submitted, appears for the employer, is verified, and shows as verified on the student's record without a sample label.
- An employer requirement appears in the university skills gap analysis.
- A university intervention appears in the experiment tracker.
- A CEO alert is assigned, reviewed, given an intervention and completed, and the dashboard and experiment show the measured result.
- A graduate interview updates research progress and the discovery table, and can supply the pain point.
- The landing page shows the hero copy and the 94% vs 49% gap, and its tabs, stepper and guardrails work.
- The CEO dashboard shows sections A to G, and Focus changes the risk explanation.
- Administration rejects invalid invites, blocks self-changes, feeds configuration into quality checks and writes the audit log.
- The checklist updates, everything survives a page refresh, and reset restores the original data.
- No runtime errors occur.

</details>

---

## Data honesty rules

These two rules are non-negotiable and are applied throughout the app:

> [!WARNING]
> **1.** Label made-up numbers **"SAMPLE DATA"** in the mock-up and in the video.
>
> **2.** Do not promise higher pay or profit. State what can be measured **within one semester**.

In practice this means:

- Every made-up figure, chart and record carries a **SAMPLE DATA** label.
- Seeded verifications are labelled **SAMPLE VERIFICATION**. Only reviews made during a demo appear as verifications without that label.
- Interviews, the discovery table and the checklist **start empty** and are never pre-filled with findings.
- Sample employers are marked **(sample)** and are not presented as real partners.
- Showcase videos use a public placeholder clip, never fabricated graduate footage, and the feed only shows projects from graduates who chose to share their profile.
- National statistics keep their **source placeholders** until the team records source, year, definition, method, population and limitations.
- Every record carries one provenance label: **verified real**, **user-submitted**, **demo (SAMPLE DATA)**, **simulated** or **generated recommendation**.
- Interviews are a convenience sample and are never presented as representative.
- SDG 4 and SDG 8 are named as related goals only. No contribution is claimed.

---

## Roadmap

- [x] Four environments (University, Graduate, Employer, Administration) on one shared dataset
- [x] CEO dashboard sections A to G around four strategic questions
- [x] Curated verification backend with server-side role checks
- [x] Hidden risk alerts with an owner, intervention and outcome workflow
- [x] Three-level skills evidence with lecturer and employer verification
- [x] Showcase feed: swipeable project videos for graduates and employers
- [x] Interactive feedback loop with weakest-link explorer
- [x] Stakeholder discovery table and team decision checklist
- [ ] Verify and cite every national statistic
- [ ] Record at least 10 real, consented graduate interviews
- [ ] Wire the demo pages to the verification backend and real authentication
- [ ] A backend database to replace browser storage
- [ ] Consent and data-protection process for real student records

---

## FAQ

<details>
<summary><b>Is any of the data real?</b></summary>
<br />

No. The institution, programmes, students, employers, outcomes and verifications are fictional SAMPLE DATA. The only real-world figures are the national statistics on the landing page, which still need their sources verified.

</details>

<details>
<summary><b>Where is my demo data stored?</b></summary>
<br />

Only in your browser's localStorage. Nothing is sent to a server. Use **Account menu → Reset demo data** to restore the original sample dataset.

</details>

<details>
<summary><b>Can anyone verify a skill?</b></summary>
<br />

In this prototype, yes: you can play the employer or lecturer role. In a real system only the named, authorised lecturer or employer could verify a project.

</details>

<details>
<summary><b>Where did the earlier version go?</b></summary>
<br />

The earlier four-environment Graduate360 prototype (graduate, employer, university and administrator dashboards with job matching and salary tools) is preserved on the [`graduate360-archive`](https://github.com/Reefuz/Graduate360/tree/graduate360-archive) branch.

</details>

---

<div align="center">

**Graduate360** · Interactive stakeholder prototype · © 2026

_Graduate employment is not the same as graduate success._

</div>
