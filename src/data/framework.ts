/**
 * Graduate360: positioning, problem framing, theory of change, metric definitions
 * and the team's research scaffolding. National figures are reproduced exactly as
 * given in the project brief and carry source placeholders for the team to complete.
 */

export const PRODUCT_NAME = "Graduate360";
export const PRODUCT_TAGLINE = "University Graduate Outcome Intelligence and Early Warning Platform";

export const POSITIONING =
  "Graduate360 helps university leadership see which programmes are producing graduates who are employed but not achieving meaningful career outcomes, explain why, act early and check whether the action worked.";

export const CORE_PROBLEM =
  "Malaysian universities may report high graduate employment rates without adequately understanding whether graduates are employed in jobs that utilise their qualifications, whether their skills match employer expectations, and whether interventions improve long-term career outcomes.";

export const CENTRAL_QUESTION =
  "Which programmes are at risk of producing graduates who are employed, but not achieving meaningful career outcomes?";

export const CENTRAL_INSIGHT = "Graduate employment is not the same as graduate success.";

/** The four questions the CEO dashboard is organised around. */
export const STRATEGIC_QUESTIONS = [
  { id: "where", n: "01", question: "Where is the risk?", answer: "Programme intelligence and early warning", sections: ["B", "C"] },
  { id: "why", n: "02", question: "Why is the risk occurring?", answer: "Risk explanation from outcome, skills and employer evidence", sections: ["D"] },
  { id: "what", n: "03", question: "What should the university do?", answer: "Recommended actions with rationale and an owner", sections: ["E"] },
  { id: "worked", n: "04", question: "Did the intervention work?", answer: "Intervention and before-and-after outcome monitoring", sections: ["F", "G"] },
] as const;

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
    evidence: ["Degree-job alignment by programme", "Share of mismatched graduates below RM3,000", "Employer verification of required skills"],
    module: { name: "CEO Dashboard", href: "/ceo" },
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
  { title: "Leadership relies on the headline employment rate and misses degree-job alignment", painGroup: "Hidden institutional risk", perspectives: ["ceo"] },
  { title: "Employers would trust a skills record verified by a lecturer or supervisor", painGroup: "Trust in skills evidence", perspectives: ["employer", "client"] },
  { title: "Departments will act on programme-level evidence if actions are small and measurable", painGroup: "Departmental capacity", perspectives: ["ceo"] },
];

/* ---------- Evidence standards: provenance, definitions, validation ---------- */

export type Provenance = "verified" | "user" | "demo" | "simulated" | "generated";

/** Every figure or record in the platform belongs to exactly one of these classes. */
export const PROVENANCE: Record<Provenance, { label: string; short: string; meaning: string; examples: string }> = {
  verified: {
    label: "Verified real data",
    short: "VERIFIED",
    meaning: "Real data from a named source, checked against the original, with year, population and method recorded.",
    examples: "None in this prototype yet. National statistics become verified only once the team cites the original report.",
  },
  user: {
    label: "User-submitted data",
    short: "USER-SUBMITTED",
    meaning: "Entered in this browser by someone using the prototype: interviews, projects, requirements, interventions and results.",
    examples: "Interview records, discovery table, intervention results, employer verifications made during a demo.",
  },
  demo: {
    label: "Demo data",
    short: "SAMPLE DATA",
    meaning: "Fictional records for the fictional Sample University, created to show how the platform works.",
    examples: "Graduate outcome survey responses, sample students, sample employers, seeded verifications.",
  },
  simulated: {
    label: "Simulated scenario",
    short: "SIMULATED",
    meaning: "A deliberately constructed storyline in the demo data, used to show what an early warning looks like.",
    examples: "Marketing employment rising to 94% while degree-job alignment falls to 49%.",
  },
  generated: {
    label: "Generated recommendation",
    short: "GENERATED",
    meaning: "Text produced by a fixed rule in the platform. A prompt for human judgement, not a finding or a decision.",
    examples: "Alert wording, suggested actions and their rationale.",
  },
};

/**
 * Outcome measures that are often conflated. Each one answers a different question
 * and must be reported separately, with its own definition and denominator.
 */
export const METRIC_DEFINITIONS: { term: string; definition: string; denominator: string; caution: string }[] = [
  { term: "Employment rate", definition: "Share of respondents in any paid work at the survey date, including part-time and contract work.", denominator: "All survey respondents", caution: "Says nothing about whether the job uses the degree or pays enough." },
  { term: "Skilled employment", definition: "Share of employed graduates in occupations classed as skilled (for example MASCO major groups 1 to 3).", denominator: "Employed respondents", caution: "Depends on the occupational classification used. Not measured in the sample data." },
  { term: "Degree-job alignment", definition: "Share of employed graduates whose current job uses the knowledge and skills of their qualification. Self-reported in the sample survey.", denominator: "Employed respondents", caution: "Self-report can differ from an employer's or an occupational view of the same job." },
  { term: "Salary band", definition: "Gross monthly pay band at the survey date.", denominator: "Employed respondents who reported pay", caution: "Context only. Not a salary prediction and not a promise of higher pay." },
  { term: "Graduate satisfaction", definition: "Self-rated satisfaction with the degree on a 1 to 5 scale, plus whether the graduate would choose the university again.", denominator: "All survey respondents", caution: "Opinion measure; response bias is likely." },
  { term: "Career progression", definition: "Change in role, responsibility or pay band between two follow-up surveys of the same graduates.", denominator: "Graduates surveyed at both points", caution: "Needs longitudinal tracking. Not available within one semester or in the sample data." },
  { term: "Employer-reported competency gap", definition: "Share of employer feedback records that report at least one required competency below the expected level.", denominator: "Employer feedback records for the programme", caution: "Small numbers of employers can swing the rate. Always show the count." },
];

/** What must accompany any real statistic before it is shown as verified. */
export const CITATION_FIELDS = ["Source (publisher and report title)", "Year of data collection", "Definition of the measure", "Methodology", "Population and sample size", "Known limitations"];

/** Questions the team must answer with real stakeholders before claiming the problem is proven. */
export const VALIDATION_QUESTIONS: { group: string; questions: string[] }[] = [
  { group: "University leadership", questions: ["Which graduate outcome measures do you review today, and how often?", "Have you ever seen a programme with high employment but weak degree-job alignment?", "Who would own the response if such a programme were flagged?", "What evidence would you need before changing a programme?"] },
  { group: "Graduates", questions: ["Does your current job use what you learned in your degree?", "Was your degree worth it, and would you choose the university again?", "What could you not show employers when you applied for work?"] },
  { group: "Employers", questions: ["Which competencies are hardest to find in recent graduates?", "Would you trust a skills record verified by a lecturer or supervisor?", "Would you give structured feedback to a university, and how often?"] },
];

export const SAMPLE_CAVEAT =
  "Interviews recorded here are a convenience sample. They can show that a problem exists for some people and suggest what to test next. They cannot show how common the problem is, and must not be presented as representative of all graduates, employers or universities.";

export const SDG_NOTES = [
  { sdg: "SDG 4", title: "Quality Education", link: "Target 4.4 concerns the number of youth and adults with relevant skills for employment. Graduate360 is designed to make the relevance of graduate skills visible at programme level." },
  { sdg: "SDG 8", title: "Decent Work and Economic Growth", link: "Target 8.6 concerns young people not in employment, education or training, and the goal covers productive employment. Degree-job alignment is one view of whether employment is productive." },
];

export const SDG_CAVEAT = "These are areas the platform relates to. The prototype has not measured any contribution to either goal.";
