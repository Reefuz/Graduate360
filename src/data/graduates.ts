import type { EducationLevel, EmploymentStatus, Graduate, Level, Location } from "@/types";
import { UNIVERSITIES } from "@/data/organisations";

/** The signed-in demo graduate. Handcrafted so the demo story is predictable. */
export const DEMO_GRADUATE_ID = "g-aisyah";

const aisyah: Graduate = {
  id: DEMO_GRADUATE_ID,
  name: "Aisyah Rahman",
  universityId: "u-utsm",
  faculty: "Faculty of Business & Management",
  programme: "BSc Business Analytics",
  fieldId: "business-analytics",
  level: "bachelor",
  graduationYear: 2025,
  cgpa: 3.62,
  location: "Kuala Lumpur",
  skills: {
    sql: 1,
    python: 3,
    excel: 4,
    powerbi: 2,
    dataviz: 3,
    stats: 3,
    communication: 4,
    teamwork: 4,
    problem: 4,
    presentation: 3,
  },
  experienceMonths: 0, // derived from the career tracker at seed time
  interests: ["data", "finance"],
  employmentStatus: "underemployed",
  currentTitle: "Retail Operations Assistant",
  currentEmployer: "Bayu Retail Group",
  currentSalary: 2600,
  expectedSalary: 3800,
  active: true,
  discoverable: true,
  bio: "Business Analytics graduate who enjoys turning messy data into clear decisions. Looking for an analyst role in Kuala Lumpur.",
  resumeName: "Aisyah_Rahman_CV_2026.pdf",
  email: "aisyah.rahman@demo.graduate360.my",
  registeredAt: "2025-09-14",
};

/* ------------------------------------------------------------------ */
/* Deterministic sample generator (fixed seed, identical every load).  */
/* It only creates fictional sample people. Scores are always computed */
/* from these records by the documented formulas, never generated.     */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ProgrammeTemplate {
  fieldId: string;
  level: EducationLevel;
  interests: string[];
  /** Typical skill levels for graduates of this programme. */
  skills: Record<string, number>;
  employedTitle: string;
  underTitle: string;
  salary: number;
}

const TEMPLATES: Record<string, ProgrammeTemplate> = {
  "BSc Data Science": {
    fieldId: "data-science",
    level: "bachelor",
    interests: ["data", "software"],
    skills: { python: 4, sql: 3, stats: 4, ml: 3, dataviz: 3, excel: 3, powerbi: 2, communication: 3, problem: 4, teamwork: 3 },
    employedTitle: "Data Analyst",
    underTitle: "Admin Executive",
    salary: 4100,
  },
  "BSc Software Engineering": {
    fieldId: "software-eng",
    level: "bachelor",
    interests: ["software"],
    skills: { javascript: 4, react: 3, java: 3, git: 3, sql: 3, cloud: 2, problem: 4, teamwork: 3, communication: 3 },
    employedTitle: "Software Engineer",
    underTitle: "IT Support Technician",
    salary: 4500,
  },
  "Diploma in Information Technology": {
    fieldId: "it",
    level: "diploma",
    interests: ["software", "customer"],
    skills: { javascript: 3, sql: 2, excel: 3, git: 2, communication: 3, teamwork: 3, time: 3 },
    employedTitle: "IT Executive",
    underTitle: "Retail Assistant",
    salary: 2700,
  },
  "BSc Business Analytics": {
    fieldId: "business-analytics",
    level: "bachelor",
    interests: ["data", "finance"],
    skills: { excel: 4, sql: 3, powerbi: 3, dataviz: 3, stats: 3, python: 2, communication: 4, presentation: 3, teamwork: 3 },
    employedTitle: "Business Analyst",
    underTitle: "Customer Service Executive",
    salary: 3900,
  },
  "MSc Business Analytics": {
    fieldId: "business-analytics",
    level: "master",
    interests: ["data"],
    skills: { python: 4, sql: 4, powerbi: 4, stats: 4, ml: 3, dataviz: 4, communication: 4, presentation: 4, leadership: 3 },
    employedTitle: "Senior Data Analyst",
    underTitle: "Research Assistant",
    salary: 5200,
  },
  "BBA Marketing": {
    fieldId: "marketing",
    level: "bachelor",
    interests: ["marketing", "media"],
    skills: { social: 4, content: 3, seo: 2, ga: 2, excel: 3, communication: 4, presentation: 4, teamwork: 3 },
    employedTitle: "Marketing Executive",
    underTitle: "Sales Promoter",
    salary: 3300,
  },
  "BAcc Finance & Accounting": {
    fieldId: "finance",
    level: "bachelor",
    interests: ["finance"],
    skills: { accounting: 4, excel: 4, finmodel: 3, powerbi: 2, communication: 3, time: 4, teamwork: 3 },
    employedTitle: "Audit Associate",
    underTitle: "Bank Teller",
    salary: 3700,
  },
  "BEng Electrical & Electronic": {
    fieldId: "electrical",
    level: "bachelor",
    interests: ["engineering"],
    skills: { plc: 3, autocad: 3, stats: 3, python: 2, lean: 2, problem: 4, teamwork: 3, communication: 3 },
    employedTitle: "Electrical Engineer",
    underTitle: "Technician",
    salary: 4000,
  },
  "BEng Mechanical": {
    fieldId: "mechanical",
    level: "bachelor",
    interests: ["engineering", "supply"],
    skills: { autocad: 4, lean: 3, stats: 3, pm: 2, problem: 4, teamwork: 3, communication: 3 },
    employedTitle: "Process Engineer",
    underTitle: "Production Supervisor",
    salary: 3900,
  },
  "BBus Logistics & Supply Chain": {
    fieldId: "logistics",
    level: "bachelor",
    interests: ["supply"],
    skills: { scm: 4, excel: 4, sql: 2, lean: 3, communication: 3, problem: 3, time: 4 },
    employedTitle: "Logistics Executive",
    underTitle: "Warehouse Clerk",
    salary: 3300,
  },
  "BA Media & Communication": {
    fieldId: "media",
    level: "bachelor",
    interests: ["media", "marketing"],
    skills: { content: 4, social: 4, presentation: 4, communication: 4, seo: 2, teamwork: 3 },
    employedTitle: "Content Executive",
    underTitle: "Event Crew",
    salary: 3000,
  },
  "BSc Biomedical Science": {
    fieldId: "biomedical",
    level: "bachelor",
    interests: ["data"],
    skills: { stats: 3, excel: 3, python: 2, communication: 3, teamwork: 4, time: 3 },
    employedTitle: "Laboratory Scientist",
    underTitle: "Pharmacy Assistant",
    salary: 3200,
  },
};

const FIRST = [
  "Nur Izzati", "Muhammad Hakim", "Lim Jia Hui", "Arjun Subramaniam", "Siti Nabilah", "Tan Kok Wei", "Kavitha Raman", "Ahmad Firdaus",
  "Chong Mei Yee", "Haziq Iskandar", "Priya Devi", "Wong Zi Xuan", "Nurul Ain", "Lee Chun Hao", "Farhan Azmi", "Deepa Krishnan",
  "Ng Pei Shan", "Amirul Asyraf", "Yap Sze Min", "Sharifah Nadia", "Ravi Shankar", "Goh Li Ting", "Izzat Danial", "Low Kai Xin",
  "Nadia Syafiqah", "Teoh Jun Jie", "Anitha Velu", "Khairul Anuar", "Ho Wen Qi", "Aqilah Zulkifli", "Vikram Nair", "Chan Hui Min",
  "Syafiq Rahman", "Ooi Yi Ling", "Meera Pillai", "Danial Haikal", "Koh Xin Yi", "Aina Batrisyia", "Ganesh Murthy", "Liew Shu Qi",
  "Hafizah Omar", "Lau Zhen Yu", "Nabil Hariz", "Saranya Rao", "Cheah Wei Lun", "Puteri Balqis", "Kumar Selvam", "Yeoh Mun Kit",
  "Irdina Sofea", "Foo Chee Keong", "Lavanya Siva", "Azim Shah", "Teh Hui Wen", "Zarina Hamid", "Ong Boon Hock", "Hidayah Yusof",
  "Suresh Kannan", "Pang Yee Ling", "Luqman Hakimi", "Thivya Raj", "Soo Jun Wei",
];

const LOCATION_BY_UNI: Record<string, Location[]> = {
  "u-utsm": ["Penang", "Penang", "Kuala Lumpur", "Selangor"],
  "u-umkl": ["Kuala Lumpur", "Kuala Lumpur", "Selangor"],
  "u-usse": ["Selangor", "Selangor", "Kuala Lumpur"],
  "u-uskj": ["Johor Bahru", "Johor Bahru", "Kuala Lumpur"],
};

const COUNT_BY_UNI: Record<string, number> = { "u-utsm": 32, "u-umkl": 12, "u-usse": 9, "u-uskj": 8 };

const EMPLOYERS_FOR_TITLE = ["Nusantara Digital", "Seri Ledang Capital", "Petra Logistik", "Mutiara Semikonduktor", "Bayu Retail Group", "Langkawi Media Works", "Tanjung Health Systems"];

function generate(): Graduate[] {
  const rand = mulberry32(360);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const out: Graduate[] = [];
  let n = 0;

  for (const uni of UNIVERSITIES) {
    const programmes = uni.faculties.flatMap((f) => f.programmes.map((p) => ({ faculty: f.name, programme: p })));
    for (let i = 0; i < COUNT_BY_UNI[uni.id]; i++) {
      const { faculty, programme } = programmes[i % programmes.length];
      const t = TEMPLATES[programme];
      const name = FIRST[n % FIRST.length];
      n++;

      const skills: Record<string, Level> = {};
      for (const [id, base] of Object.entries(t.skills)) {
        const v = Math.round(base + (rand() * 2.4 - 1.3));
        if (v >= 1) skills[id] = Math.min(5, v) as Level;
      }
      const year = 2022 + Math.floor(rand() * 4); // 2022 to 2025
      const cgpa = Math.round((2.55 + rand() * 1.35) * 100) / 100;
      const experienceMonths = Math.round(rand() * (2026 - year) * 9);

      // Employment outcome leans on CGPA, skills breadth and time since graduation.
      const strength = (cgpa - 2.5) / 1.5 + Object.keys(skills).length / 10 + (2026 - year) / 6;
      const roll = rand() + strength * 0.35;
      let status: EmploymentStatus;
      if (programme.startsWith("MSc") || (roll < 0.55 && rand() < 0.25)) status = "further_study";
      else if (roll > 1.05) status = "employed";
      else if (roll > 0.8) status = "underemployed";
      else if (roll > 0.55) status = "seeking";
      else status = "unemployed";
      if (programme.startsWith("MSc") && rand() > 0.4) status = "employed";

      const salary =
        status === "employed"
          ? Math.round((t.salary + (rand() - 0.4) * 900 + (2026 - year) * 180) / 50) * 50
          : status === "underemployed"
            ? Math.round((2200 + rand() * 700) / 50) * 50
            : null;

      out.push({
        id: `g-${uni.shortName.toLowerCase()}-${String(i + 1).padStart(2, "0")}`,
        name,
        universityId: uni.id,
        faculty,
        programme,
        fieldId: t.fieldId,
        level: t.level,
        graduationYear: year,
        cgpa,
        location: pick(LOCATION_BY_UNI[uni.id]),
        skills,
        experienceMonths,
        interests: t.interests,
        employmentStatus: status,
        currentTitle: status === "employed" ? t.employedTitle : status === "underemployed" ? t.underTitle : undefined,
        currentEmployer: status === "employed" || status === "underemployed" ? pick(EMPLOYERS_FOR_TITLE) : undefined,
        currentSalary: salary,
        expectedSalary: Math.round((t.salary + 200) / 100) * 100,
        active: !(i === 7 && uni.id === "u-umkl"),
        discoverable: rand() > 0.12,
        email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@demo.graduate360.my`,
        registeredAt: `${year}-${String(1 + Math.floor(rand() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rand() * 27)).padStart(2, "0")}`,
      });
    }
  }
  return out;
}

export const createGraduates = (): Graduate[] => [{ ...aisyah, skills: { ...aisyah.skills } }, ...generate()];
