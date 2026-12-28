import type {
  ActivityEvent,
  AdminUser,
  Announcement,
  AppNotification,
  Application,
  ApplicationStatus,
  CareerData,
  Employer,
  Enrolment,
  Graduate,
  Job,
  Opportunity,
  OpportunityApplication,
  Partnership,
  Programme,
  Report,
  University,
} from "@/types";
import { ADMINS, EMPLOYERS, UNIVERSITIES } from "@/data/organisations";
import { JOBS, OPPORTUNITIES, PROGRAMMES } from "@/data/jobs";
import { createGraduates, DEMO_GRADUATE_ID } from "@/data/graduates";
import { DEFAULT_INFLATION } from "@/data/catalogue";
import { scoreMatch } from "@/lib/matching";
import { totalExperienceMonths } from "@/lib/calculations";

export interface DemoData {
  graduates: Graduate[];
  employers: Employer[];
  universities: University[];
  admins: AdminUser[];
  jobs: Job[];
  applications: Application[];
  savedJobIds: string[];
  programmes: Programme[];
  enrolments: Enrolment[];
  opportunities: Opportunity[];
  opportunityApplications: OpportunityApplication[];
  partnerships: Partnership[];
  activity: ActivityEvent[];
  notifications: AppNotification[];
  reports: Report[];
  announcements: Announcement[];
  career: CareerData;
}

const daysAgo = (d: number, h = 10) => {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(h, (d * 17) % 60, 0, 0);
  return t.toISOString();
};
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

function seedApplications(graduates: Graduate[], jobs: Job[]): Application[] {
  const apps: Application[] = [];
  const flows: ApplicationStatus[][] = [
    ["submitted", "review", "shortlisted", "interview"],
    ["submitted", "review", "shortlisted"],
    ["submitted", "review"],
    ["submitted"],
    ["submitted", "review", "rejected"],
    ["submitted"],
  ];
  const seekers = graduates.filter((g) => g.id !== DEMO_GRADUATE_ID && g.active && g.employmentStatus !== "further_study");
  jobs
    .filter((j) => j.status === "published" && j.moderation === "approved")
    .forEach((job, ji) => {
      const ranked = seekers
        .map((g) => ({ g, s: scoreMatch(g, job).overall }))
        .sort((a, b) => b.s - a.s || a.g.id.localeCompare(b.g.id));
      const take = job.employerId === "e-nusantara" ? 6 : 3;
      ranked.slice(ji % 2, ji % 2 + take).forEach(({ g }, i) => {
        const flow = flows[(i + ji) % flows.length];
        const start = 3 + ((i * 3 + ji * 2) % 20);
        apps.push({
          id: `a-${job.id}-${g.id}`,
          jobId: job.id,
          graduateId: g.id,
          status: flow.at(-1)!,
          appliedAt: daysAgo(start),
          history: flow.map((s, k) => ({ status: s, at: daysAgo(Math.max(0, start - k * 2)) })),
        });
      });
    });

  // The demo graduate's own applications.
  apps.push(
    {
      id: "a-aisyah-bi",
      jobId: "j-sl-bi",
      graduateId: DEMO_GRADUATE_ID,
      status: "shortlisted",
      coverNote: "I enjoy building Power BI reports and would love to grow in banking analytics.",
      appliedAt: daysAgo(12),
      history: [
        { status: "submitted", at: daysAgo(12) },
        { status: "review", at: daysAgo(8) },
        { status: "shortlisted", at: daysAgo(2) },
      ],
    },
    {
      id: "a-aisyah-mkt",
      jobId: "j-br-mkt",
      graduateId: DEMO_GRADUATE_ID,
      status: "review",
      appliedAt: daysAgo(6),
      history: [
        { status: "submitted", at: daysAgo(6) },
        { status: "review", at: daysAgo(3) },
      ],
    },
  );
  return apps;
}

function seedEnrolments(graduates: Graduate[]): Enrolment[] {
  const out: Enrolment[] = [
    { id: "en-aisyah-python", programmeId: "p-python", graduateId: DEMO_GRADUATE_ID, progress: 60, status: "in_progress", enrolledAt: daysAgo(30) },
  ];
  const plan: [string, string, number][] = [
    ["p-sql", "u-utsm", 9],
    ["p-powerbi", "u-utsm", 6],
    ["p-storytelling", "u-utsm", 4],
    ["p-python", "u-umkl", 4],
    ["p-excel", "u-umkl", 5],
    ["p-lean", "u-usse", 5],
    ["p-scm", "u-usse", 3],
    ["p-digital-mkt", "u-uskj", 2],
  ];
  plan.forEach(([pid, uid, count]) => {
    graduates
      .filter((g) => g.universityId === uid && g.id !== DEMO_GRADUATE_ID)
      .slice(0, count)
      .forEach((g, i) => {
        const done = i % 3 === 0;
        out.push({
          id: `en-${pid}-${g.id}`,
          programmeId: pid,
          graduateId: g.id,
          progress: done ? 100 : 20 + ((i * 23) % 70),
          status: done ? "completed" : "in_progress",
          enrolledAt: daysAgo(10 + i * 4),
          completedAt: done ? daysAgo(3 + i) : undefined,
        });
      });
  });
  return out;
}

const PARTNERSHIPS: Partnership[] = [
  { id: "pt-1", universityId: "u-utsm", employerId: "e-nusantara", type: "Internship pipeline", status: "active", initiatedBy: "employer", note: "8 analytics interns per intake.", createdAt: "2026-03-14" },
  { id: "pt-2", universityId: "u-utsm", employerId: "e-petra", type: "Industry project", status: "active", initiatedBy: "university", note: "Final-year route optimisation projects.", createdAt: "2026-05-02" },
  { id: "pt-3", universityId: "u-utsm", employerId: "e-mutiara", type: "Training collaboration", status: "active", initiatedBy: "university", note: "Industrial training for engineering students.", createdAt: "2026-02-20" },
  { id: "pt-4", universityId: "u-utsm", employerId: "e-langkawi", type: "Curriculum advisory", status: "proposed", initiatedBy: "employer", note: "Advise on digital marketing electives and guest lectures.", createdAt: "2026-12-18" },
  { id: "pt-5", universityId: "u-umkl", employerId: "e-seriledang", type: "Internship pipeline", status: "active", initiatedBy: "employer", note: "Banking analytics internships.", createdAt: "2025-11-05" },
  { id: "pt-6", universityId: "u-umkl", employerId: "e-nusantara", type: "Training collaboration", status: "proposed", initiatedBy: "university", note: "Co-deliver a cloud fundamentals module.", createdAt: "2026-12-15" },
  { id: "pt-7", universityId: "u-usse", employerId: "e-petra", type: "Internship pipeline", status: "active", initiatedBy: "university", note: "Logistics internships at Port Klang.", createdAt: "2026-01-12" },
  { id: "pt-8", universityId: "u-uskj", employerId: "e-tanjung", type: "Training collaboration", status: "active", initiatedBy: "employer", note: "Digital health records training.", createdAt: "2026-06-08" },
  { id: "pt-9", universityId: "u-utsm", employerId: "e-seriledang", type: "Industry project", status: "declined", initiatedBy: "university", note: "Capacity full for 2026 intake.", createdAt: "2026-04-01" },
];

function seedActivity(): ActivityEvent[] {
  const e = (m: number, role: ActivityEvent["role"], kind: ActivityEvent["kind"], text: string): ActivityEvent => ({
    id: `ac-${m}`,
    at: minutesAgo(m),
    role,
    kind,
    text,
  });
  return [
    e(14, "graduate", "application", "Nur Izzati applied for Junior Data Analyst at Nusantara Digital"),
    e(38, "employer", "vacancy", "Mutiara Semikonduktor published Manufacturing Data Analyst"),
    e(65, "university", "programme", "UTSM published SQL for Data Analysis"),
    e(120, "employer", "partnership", "Langkawi Media Works proposed a curriculum advisory partnership with UTSM"),
    e(180, "graduate", "registration", "New graduate registered from Universiti Selatan Johor"),
    e(240, "employer", "registration", "Kilat Kerja Agency submitted an employer registration"),
    e(320, "graduate", "enrolment", "12 graduates enrolled in Power BI Dashboard Bootcamp this week"),
    e(410, "employer", "application", "Seri Ledang Capital shortlisted Aisyah Rahman for Business Intelligence Trainee"),
    e(600, "university", "partnership", "UMKL proposed a training collaboration with Nusantara Digital"),
    e(900, "employer", "registration", "Orkid Analytics PLT submitted an employer registration"),
    e(1300, "admin", "moderation", "Listing \"Sales Executive (Commission Only)\" was reported by a graduate"),
    e(2100, "graduate", "skill", "Graduates updated 46 skill proficiencies in the last 24 hours"),
  ];
}

function seedNotifications(): AppNotification[] {
  const n = (id: string, role: AppNotification["role"], m: number, title: string, body: string, href: string, read = false): AppNotification => ({
    id,
    role,
    title,
    body,
    href,
    read,
    createdAt: minutesAgo(m),
  });
  return [
    n("n-g-1", "graduate", 12, "New job recommendation", "Junior Data Analyst at Nusantara Digital is a potential match for you.", "/graduate/jobs"),
    n("n-g-2", "graduate", 95, "Application update", "Your application for Business Intelligence Trainee was shortlisted.", "/graduate/applications"),
    n("n-g-3", "graduate", 300, "Skill improvement suggestion", "SQL is required by 9 open roles. Raising it to Advanced closes your biggest gap.", "/graduate/skills"),
    n("n-g-4", "graduate", 1300, "Training opportunity", "UTSM published SQL for Data Analysis. It is free for alumni.", "/graduate/learning", true),
    n("n-g-5", "graduate", 2900, "Career milestone", "You are 60% through Python for Analysts. Keep going.", "/graduate/career", true),
    n("n-e-1", "employer", 25, "New applicant", "Nur Izzati applied for Junior Data Analyst.", "/employer/applicants"),
    n("n-e-2", "employer", 360, "Partnership request", "UMKL proposed a training collaboration.", "/employer/universities"),
    n("n-e-3", "employer", 1500, "Vacancy performance", "Graduate Software Engineer received 6 applications this week.", "/employer/vacancies", true),
    n("n-u-1", "university", 40, "Skill gap alert", "SQL and Power BI are the most frequent gaps among your graduates.", "/university/skills"),
    n("n-u-2", "university", 130, "Partnership request", "Langkawi Media Works proposed a curriculum advisory partnership.", "/university/collaboration"),
    n("n-u-3", "university", 1400, "Programme enrolment", "9 graduates enrolled in SQL for Data Analysis.", "/university/training", true),
    n("n-a-1", "admin", 18, "Employer registrations", "3 employer registrations are awaiting review.", "/admin/employers"),
    n("n-a-2", "admin", 190, "Listing reported", "A listing was reported for requesting payment from applicants.", "/admin/content"),
    n("n-a-3", "admin", 260, "Listings awaiting review", "2 job listings need moderation.", "/admin/listings"),
  ];
}

function seedCareer(): CareerData {
  return {
    employment: [
      { id: "em-1", title: "Data Analytics Intern", employer: "Petra Logistik Bhd", type: "Internship", start: "2024-06-01", end: "2024-12-01", fieldRelevant: true },
      { id: "em-2", title: "Research Assistant (part-time)", employer: "Universiti Teknologi Seri Mutiara", type: "Part-time", start: "2025-01-01", end: "2025-09-01", fieldRelevant: true },
      { id: "em-3", title: "Retail Operations Assistant", employer: "Bayu Retail Group", type: "Full-time", start: "2026-09-01", fieldRelevant: false },
    ],
    salaries: [
      { id: "s-1", date: "2024-06-01", amount: 1000, note: "Internship allowance" },
      { id: "s-2", date: "2025-01-01", amount: 1500, note: "Research assistant (part-time)" },
      { id: "s-3", date: "2026-09-01", amount: 2600, note: "Retail Operations Assistant" },
    ],
    milestones: [
      { id: "m-1", title: "Graduated BSc Business Analytics", category: "Education", targetDate: "2025-08-15", status: "done" },
      { id: "m-2", title: "Complete Python for Analysts", category: "Skills", targetDate: "2027-01-31", status: "in_progress" },
      { id: "m-3", title: "Secure a data analyst role", category: "Career", targetDate: "2027-03-31", status: "planned" },
      { id: "m-4", title: "Build a RM 5,000 emergency fund", category: "Financial", targetDate: "2027-06-30", status: "in_progress" },
    ],
    skillHistory: [
      { id: "sh-1", at: daysAgo(120), skillId: "excel", from: 3, to: 4, source: "course" },
      { id: "sh-2", at: daysAgo(75), skillId: "python", from: 2, to: 3, source: "self_assessment" },
      { id: "sh-3", at: daysAgo(40), skillId: "dataviz", from: 2, to: 3, source: "self_assessment" },
    ],
    budget: { income: 2600, rent: 750, food: 600, transport: 250, utilities: 150, other: 300, savingsCommitment: 200 },
    savings: {
      title: "Emergency fund",
      target: 5000,
      saved: 1850,
      contributions: [
        { id: "c-1", at: daysAgo(90), amount: 600 },
        { id: "c-2", at: daysAgo(60), amount: 450 },
        { id: "c-3", at: daysAgo(30), amount: 400 },
        { id: "c-4", at: daysAgo(2), amount: 400 },
      ],
    },
    inflation: { ...DEFAULT_INFLATION },
    targetPathId: "data-analyst",
    offeredSalary: null,
  };
}

/** Fresh copy of the whole demo dataset. Used on first load and by "Reset demo data". */
export function createSeed(): DemoData {
  const career = seedCareer();
  const graduates = createGraduates().map((g) =>
    g.id === DEMO_GRADUATE_ID ? { ...g, experienceMonths: totalExperienceMonths(career.employment) } : g,
  );
  const jobs = JOBS.map((j) => ({ ...j, requirements: j.requirements.map((r) => ({ ...r })), fieldIds: [...j.fieldIds] }));

  const opportunityApplications: OpportunityApplication[] = graduates
    .filter((g) => g.id !== DEMO_GRADUATE_ID && (g.employmentStatus === "seeking" || g.employmentStatus === "unemployed"))
    .slice(0, 14)
    .map((g, i) => ({
      id: `oa-${i}`,
      opportunityId: OPPORTUNITIES[i % OPPORTUNITIES.length].id,
      graduateId: g.id,
      appliedAt: daysAgo(2 + i),
    }));

  return {
    graduates,
    employers: EMPLOYERS.map((e) => ({ ...e })),
    universities: UNIVERSITIES.map((u) => ({ ...u })),
    admins: ADMINS.map((a) => ({ ...a })),
    jobs,
    applications: seedApplications(graduates, jobs),
    savedJobIds: ["j-nd-analyst", "j-th-health"],
    programmes: PROGRAMMES.map((p) => ({ ...p, skills: p.skills.map((s) => ({ ...s })) })),
    enrolments: seedEnrolments(graduates),
    opportunities: OPPORTUNITIES.map((o) => ({ ...o })),
    opportunityApplications,
    partnerships: PARTNERSHIPS.map((p) => ({ ...p })),
    activity: seedActivity(),
    notifications: seedNotifications(),
    reports: [
      { id: "r-1", targetType: "job", targetId: "j-kk-sales", reason: "Asks applicants to pay a registration fee", reportedBy: "Graduate (anonymous)", status: "open", createdAt: daysAgo(0, 8) },
      { id: "r-2", targetType: "opportunity", targetId: "o-lm-training", reason: "Possible duplicate of an earlier masterclass listing", reportedBy: "University administrator", status: "open", createdAt: daysAgo(1) },
      { id: "r-3", targetType: "job", targetId: "j-br-ops", reason: "Salary range unclear", reportedBy: "Graduate (anonymous)", status: "resolved", createdAt: daysAgo(9) },
    ],
    announcements: [
      { id: "an-1", title: "Graduate360 Career Week 2027", body: "Virtual career fair registrations are open until 15 January.", audience: "all", active: true, createdAt: daysAgo(3) },
      { id: "an-2", title: "Verify your company registration", body: "Employers should confirm their SSM registration number by 31 January.", audience: "employer", active: true, createdAt: daysAgo(5) },
    ],
    career,
  };
}
