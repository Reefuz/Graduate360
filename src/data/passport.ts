import type { Project, Student } from "@/types";

/**
 * Placeholder clip for the Showcase feed. A public sample video (Google's test
 * assets), not real graduate footage. Shown only as SAMPLE DATA so the feed has
 * something to play. Replace with the graduate's own clip in a real deployment.
 */
const SAMPLE_CLIP = "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4";

/**
 * SAMPLE DATA. Fictional students and projects for the Skills Passport demo.
 * Seeded verifications are flagged `sample: true` and always displayed as
 * "Sample verification", never as a real lecturer or employer endorsement.
 */

export const CURRENT_STUDENT_ID = "s-aina";

export const STUDENTS: Student[] = [
  {
    id: "s-aina",
    name: "Aina Sofea",
    programmeId: "mkt",
    year: "Final year, BBA Marketing",
    headline: "Marketing student focused on digital campaigns and measurable results.",
    selfSkills: { analytics: 3, seo: 3, content: 4, dataviz: 2, communication: 4, client: 3, presentation: 4, excel: 3 },
    shareWithEmployers: true,
  },
  {
    id: "s-hakim",
    name: "Muhammad Hakim",
    programmeId: "ds",
    year: "Graduate, class of 2025",
    headline: "Data science graduate who builds dashboards for operations teams.",
    selfSkills: { python: 4, sql: 4, dataviz: 3, ml: 3, communication: 3, presentation: 3 },
    shareWithEmployers: true,
  },
  {
    id: "s-mei",
    name: "Tan Mei Ling",
    programmeId: "acc",
    year: "Final year, Bachelor of Accounting",
    headline: "Accounting student with internship experience in audit fieldwork.",
    selfSkills: { accounting: 4, audit: 3, excel: 4, communication: 3, problem: 3 },
    shareWithEmployers: true,
  },
  {
    id: "s-arjun",
    name: "Arjun Raman",
    programmeId: "mech",
    year: "Final year, BEng Mechanical Engineering",
    headline: "Mechanical engineering student interested in product design.",
    selfSkills: { cad: 4, simulation: 3, pm: 2, problem: 4, teamwork: 4 },
    shareWithEmployers: true,
  },
  {
    id: "s-farah",
    name: "Nur Farah",
    programmeId: "media",
    year: "Graduate, class of 2025",
    headline: "Media graduate producing short-form video for brands.",
    selfSkills: { video: 4, content: 4, seo: 2, communication: 4, presentation: 3, teamwork: 4 },
    shareWithEmployers: true,
  },
];

const ratings = (t: number, p: number, c: number, tw: number, e: number) => ({ technical: t, problemSolving: p, communication: c, teamwork: tw, execution: e });

export const PROJECTS: Project[] = [
  {
    id: "p-aina-1",
    studentId: "s-aina",
    title: "Social campaign for a campus food stall",
    description: "Planned and ran a four-week Instagram campaign for a student-run food stall, tracking reach and sales.",
    role: "Campaign lead",
    skills: ["content", "analytics", "client"],
    tools: ["Instagram Insights", "Canva", "Google Sheets"],
    evidenceUrl: "https://example.com/sample/aina-campaign-report",
    videoUrl: SAMPLE_CLIP,
    verifierType: "lecturer",
    verifierName: "Dr. Siti Rahmah (sample lecturer)",
    dateCompleted: "2025-11-20",
    status: "verified",
    submittedAt: "2025-11-25",
    verification: {
      reviewer: "Dr. Siti Rahmah (sample lecturer)",
      organisation: "Sample University, Faculty of Business",
      at: "2025-12-02",
      ratings: ratings(4, 3, 4, 4, 4),
      comment: "Sample verification for demonstration.",
      sample: true,
    },
  },
  {
    id: "p-aina-2",
    studentId: "s-aina",
    title: "SEO audit for a local bakery website",
    description: "Audited a small business website, identified keyword opportunities and wrote a prioritised improvement plan.",
    role: "Analyst",
    skills: ["seo", "analytics", "presentation"],
    tools: ["Google Search Console", "Looker Studio"],
    evidenceUrl: "https://example.com/sample/aina-seo-audit",
    videoUrl: SAMPLE_CLIP,
    verifierType: "employer",
    verifierEmployerId: "e-nusa",
    verifierName: "Nusa Digital Agency (sample)",
    dateCompleted: "2026-03-14",
    status: "draft",
  },
  {
    id: "p-hakim-1",
    studentId: "s-hakim",
    title: "Warehouse stock dashboard",
    description: "Built a dashboard that flags low stock and slow-moving items for a logistics internship host.",
    role: "Data analyst intern",
    skills: ["sql", "dataviz", "python"],
    tools: ["PostgreSQL", "Power BI", "pandas"],
    evidenceUrl: "https://example.com/sample/hakim-dashboard",
    videoUrl: SAMPLE_CLIP,
    verifierType: "employer",
    verifierEmployerId: "e-kirana",
    verifierName: "Kirana Analytics (sample)",
    dateCompleted: "2025-08-30",
    status: "verified",
    submittedAt: "2025-09-02",
    verification: {
      reviewer: "Sample supervisor",
      organisation: "Kirana Analytics (sample)",
      at: "2025-09-10",
      ratings: ratings(4, 4, 3, 4, 5),
      comment: "Sample verification for demonstration.",
      sample: true,
    },
  },
  {
    id: "p-mei-1",
    studentId: "s-mei",
    title: "Audit sampling working papers",
    description: "Prepared sampling and testing papers for revenue and receivables during an audit internship.",
    role: "Audit intern",
    skills: ["audit", "excel", "accounting"],
    tools: ["Excel", "Audit software (sample)"],
    evidenceUrl: "https://example.com/sample/mei-working-papers",
    verifierType: "employer",
    verifierEmployerId: "e-amanah",
    verifierName: "Amanah Audit Partners (sample)",
    dateCompleted: "2026-01-15",
    status: "pending",
    submittedAt: "2026-01-20",
  },
  {
    id: "p-arjun-1",
    studentId: "s-arjun",
    title: "Lightweight bracket redesign",
    description: "Redesigned a steel bracket using simulation to cut weight while keeping the required safety factor.",
    role: "Design lead (team of 3)",
    skills: ["cad", "simulation", "teamwork"],
    tools: ["SolidWorks", "ANSYS"],
    evidenceUrl: "https://example.com/sample/arjun-bracket",
    videoUrl: SAMPLE_CLIP,
    verifierType: "lecturer",
    verifierName: "Ir. Dr. Lim Wei (sample lecturer)",
    dateCompleted: "2025-12-05",
    status: "pending",
    submittedAt: "2025-12-08",
  },
  {
    id: "p-farah-1",
    studentId: "s-farah",
    title: "Brand video series for a retail client",
    description: "Scripted, shot and edited three short videos and reported engagement for a retail brand.",
    role: "Producer and editor",
    skills: ["video", "content", "analytics"],
    tools: ["Premiere Pro", "TikTok Analytics"],
    evidenceUrl: "https://example.com/sample/farah-videos",
    videoUrl: SAMPLE_CLIP,
    verifierType: "employer",
    verifierEmployerId: "e-nusa",
    verifierName: "Nusa Digital Agency (sample)",
    dateCompleted: "2025-10-11",
    status: "pending",
    submittedAt: "2025-10-15",
  },
];

/** Sample transcript used to contrast a transcript with a skills record. */
export const SAMPLE_TRANSCRIPT: Record<string, { code: string; course: string; grade: string }[]> = {
  "s-aina": [
    { code: "MKT2013", course: "Digital Marketing", grade: "A-" },
    { code: "MKT3023", course: "Consumer Behaviour", grade: "B+" },
    { code: "MKT3043", course: "Marketing Analytics", grade: "B" },
    { code: "BUS2013", course: "Business Communication", grade: "A" },
  ],
  "s-hakim": [
    { code: "DSC2013", course: "Database Systems", grade: "A" },
    { code: "DSC3023", course: "Data Visualisation", grade: "A-" },
    { code: "DSC3033", course: "Machine Learning", grade: "B+" },
  ],
  "s-mei": [
    { code: "ACC2013", course: "Financial Accounting II", grade: "A-" },
    { code: "ACC3023", course: "Auditing", grade: "B+" },
    { code: "ACC3033", course: "Taxation", grade: "B" },
  ],
  "s-arjun": [
    { code: "MEC2013", course: "Engineering Design", grade: "A" },
    { code: "MEC3023", course: "Finite Element Analysis", grade: "B+" },
    { code: "MEC3043", course: "Project Management", grade: "B-" },
  ],
  "s-farah": [
    { code: "MED2013", course: "Video Production", grade: "A" },
    { code: "MED3023", course: "Digital Media Strategy", grade: "B+" },
  ],
};
