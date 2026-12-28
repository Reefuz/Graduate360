/**
 * Lebih Cukup Living Lab: positioning, problem framing, theory of change and the
 * team's research scaffolding. National figures are reproduced exactly as given in
 * the project brief and carry source placeholders for the team to complete.
 */

export const PRODUCT_NAME = "Lebih Cukup Living Lab";

export const POSITIONING =
  "An integrated graduate employability intelligence and career development platform that helps students demonstrate practical ability and helps universities identify hidden graduate employability risks early.";

export const CORE_PROBLEM =
  "The gaji cukup makan economy describes graduates who have jobs, but whose pay covers only the basics, such as food, rent and bills, with little left to save. A degree is expected to lead to a better life, but employment alone does not demonstrate that graduates are achieving this.";

export const CENTRAL_INSIGHT = "Graduate employment is not the same as graduate success.";

export const BIG_IDEA =
  "Our graduates are employed, but we don't know how many are only earning 'cukup makan' in jobs that don't need their degree. For them, the degree may not feel worth it. For us, that is a hidden risk to quality, reputation and future income. How might we find out early, and improve the part we can control?";

export const CAPABILITIES = [
  { title: "Help students prove their skills", body: "Through practical experience, projects and evidence verified by lecturers and employers." },
  { title: "Help leadership see hidden risk early", body: "By spotting employability patterns that headline employment rates do not show, and tracking the response." },
];

export const NON_NEGOTIABLES = [
  'Label made-up numbers "SAMPLE DATA" in the mock-up and in the video.',
  "Do not promise higher pay or profit. State what can be measured within one semester.",
];

/** National context, exactly as supplied in the brief. Sources are placeholders. */
export const NATIONAL_STATS: { value: string; text: string; dimension: number }[] = [
  { value: "65.3%", text: "of degree holders, and 95.2% of diploma holders, earn below RM3,000 per month.", dimension: 1 },
  { value: "RM1,631", text: "per month earned by 24-year-old graduates in mismatched jobs in 2021, compared with RM3,159 for matched graduates.", dimension: 2 },
  { value: "RM2,460", text: "per month earned by mismatched graduates by age 30, compared with RM4,701 for matched graduates.", dimension: 3 },
  { value: "21.3%", text: "of graduates in the cited survey felt fully prepared to start work.", dimension: 2 },
  { value: "Nearly 70%", text: "of Malaysian employers with critical vacancies struggled to fill them because of skills shortages or mismatch.", dimension: 4 },
  { value: "89.8% vs 44.1%", text: "national reported employability in 2023, compared with 44.1% when only skilled jobs were counted.", dimension: 4 },
];

export const PROBLEM_DIMENSIONS = [
  { id: 1, title: "Low pay", body: "Many graduates are employed, yet their income covers only basic living costs, leaving little for savings or progression." },
  { id: 2, title: "Degree-to-job mismatch", body: "Graduates may work in roles that do not use their qualification, which also affects how prepared and valued they feel." },
  { id: 3, title: "Long-term earnings gap", body: "Differences between matched and mismatched graduates can persist and widen years after graduation." },
  { id: 4, title: "National productivity and unused skills", body: "When skills are unused or missing, employers struggle to fill roles and graduate potential is lost to the economy." },
];

export const PERSPECTIVES = [
  {
    id: "client",
    title: "Client",
    who: "Students, graduates and parents",
    quote: "We invest years and money in a degree, but we cannot be sure it will lead to a job that uses it.",
  },
  {
    id: "employer",
    title: "Employer",
    who: "Industry",
    quote: "We receive many applications, but we cannot easily tell who can do the work.",
  },
  {
    id: "ceo",
    title: "University CEO",
    who: "Sustainability, ROI and image",
    quote: "Our employment rate looks excellent, so we may not notice when our degrees start losing value.",
  },
] as const;

/* ---------- Six-stage feedback loop (proposed theory of change) ---------- */

export interface LoopStage {
  id: number;
  title: string;
  subtext: string;
  explanation: string;
  evidence: string[];
  module: { name: string; href: string };
  /** Key of the sample indicator used to compare stages, if measurable now. */
  indicator: "verified" | "match" | "chooseAgain" | "recommend" | "enrolment" | null;
}

export const LOOP_TITLE = "Quality education can pay for itself, starting with well-matched jobs.";

export const LOOP_STAGES: LoopStage[] = [
  {
    id: 1,
    title: "Quality education",
    subtext: "Real projects, current skills.",
    explanation: "Students build current, practical skills through real projects that employers recognise.",
    evidence: ["Share of skills supported by evidence or verified", "Projects completed with industry briefs", "Employer ratings of practical execution"],
    module: { name: "Graduate Skills Passport", href: "/student" },
    indicator: "verified",
  },
  {
    id: 2,
    title: "Well-matched jobs",
    subtext: "Work that uses the degree.",
    explanation: "Graduates move into roles that use their qualification, instead of any job that pays the bills.",
    evidence: ["Degree job-match rate by programme", "Share of mismatched graduates below RM3,000", "Employer verification of required skills"],
    module: { name: "CEO Living Lab Dashboard", href: "/ceo" },
    indicator: "match",
  },
  {
    id: 3,
    title: "Satisfied graduates",
    subtext: "They recommend us.",
    explanation: "Graduates in well-matched work are more likely to feel their degree was worth it and to recommend the university.",
    evidence: ["Answers to “Was your degree worth it, and would you choose us again?”", "Graduate satisfaction score", "Share who would choose the university again"],
    module: { name: "Living Lab Experiments", href: "/lab/interviews" },
    indicator: "chooseAgain",
  },
  {
    id: 4,
    title: "Strong business image",
    subtext: "Proof, not slogans.",
    explanation: "Verified outcomes and skills records give the university evidence it can show, rather than claims.",
    evidence: ["Number of verified skills records shared with employers", "Employer participation in verification", "Graduate recommendations"],
    module: { name: "Employer Verification Portal", href: "/employer" },
    indicator: "recommend",
  },
  {
    id: 5,
    title: "Stable enrolment",
    subtext: "Steadier fee income.",
    explanation: "A credible reputation may help keep applications and enrolment steady. This link takes longer than a semester to observe.",
    evidence: ["Applications and enrolment trend by programme (not measurable within one semester)", "Prospective student enquiries citing outcomes"],
    module: { name: "University Programme Intelligence", href: "/university" },
    indicator: "enrolment",
  },
  {
    id: 6,
    title: "Return on investment",
    subtext: "Money to improve teaching.",
    explanation: "If enrolment holds, part of the income can be reinvested in teaching quality, which restarts the loop. This is a long-term hypothesis, not a forecast.",
    evidence: ["Budget reinvested in practical learning (long-term)", "Cost of interventions against the outcomes they changed"],
    module: { name: "Living Lab Experiments", href: "/lab/experiments" },
    indicator: null,
  },
];

/* ---------- Dashboard parts and the question each one answers ---------- */

export const DASHBOARD_PARTS = [
  { key: "A", name: "Key measures", audience: "Mainly for CEO", question: "Are we delivering quality?" },
  { key: "B", name: "Skills gap", audience: "Mainly for CEO and lecturers", question: "What should we teach next?" },
  { key: "C", name: "Hidden risk alert", audience: "Mainly for CEO", question: "What is going wrong, and who acts?" },
  { key: "D", name: "Skills record", audience: "Mainly for clients and employers", question: "What can this person really do?" },
  { key: "E", name: "Your own idea", audience: "Team-defined", question: "What would make the solution memorable and useful?" },
];

/* ---------- Team research scaffolding (starts empty, never pre-filled with findings) ---------- */

export const DECISION_QUESTIONS = [
  "Which one user do we serve first, and why?",
  "Why would an employer trust our skills record?",
  "Why would a department give its time to this?",
  "Which hidden risk can we show that the CEO does not already know?",
  "What does our solution cost, and what must it save or earn to be worth it?",
  "Which arrow in the loop is weakest, and how could we test it?",
  "How do we protect student data and get consent?",
  "What makes us different from a job or internship portal?",
];

export const INTERVIEW_TARGETS = { graduate: 10, employer: 5, leadership: 3 };

export const MAIN_INTERVIEW_QUESTION = "Was your degree worth it, and would you choose us again?";

/** Starting assumptions for the insight board. Statements to test, not findings. */
export const STARTING_ASSUMPTIONS: { title: string; painGroup: string; perspectives: ("client" | "employer" | "ceo")[] }[] = [
  { title: "Employed graduates in mismatched jobs feel their degree was not worth it", painGroup: "Value of the degree", perspectives: ["client"] },
  { title: "Employers cannot tell from a transcript whether a graduate can do the work", painGroup: "Trust in skills evidence", perspectives: ["employer"] },
  { title: "Leadership relies on the headline employment rate and misses job-match quality", painGroup: "Hidden institutional risk", perspectives: ["ceo"] },
  { title: "Employers would trust a skills record verified by a lecturer or supervisor", painGroup: "Trust in skills evidence", perspectives: ["employer", "client"] },
  { title: "Departments will act on programme-level evidence if actions are small and measurable", painGroup: "Departmental capacity", perspectives: ["ceo"] },
];
