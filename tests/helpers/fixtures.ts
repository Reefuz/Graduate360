import crypto from "node:crypto";
import type { AuthResolver, AppRole, Viewer } from "@/lib/verification-auth";
import type {
  AuditRunInsert,
  AuditRunRecord,
  RecordAiVerificationInput,
  ThirdPartyVerificationInput,
  ThirdPartyVerificationResult,
  VerificationStore,
  VerifiedSkillRecord,
} from "@/lib/verification-store";
import type { GraduateDataRepository, ReadinessCounts, VisibleJob } from "@/lib/server-graduate";
import { SKILL_RUBRICS } from "@/lib/rubrics";
import { combineVerification } from "@/lib/scoring";
import type { Graduate, Job, Level } from "@/types";

/* -------------------------------------------------------------------------- */
/* Domain fixtures                                                            */
/* -------------------------------------------------------------------------- */

export const GRADUATE_A = "g-aisyah";
export const GRADUATE_B = "g-daniel";
export const UNIVERSITY_A = "u-utsm";
export const UNIVERSITY_B = "u-um";

export function makeGraduate(overrides: Partial<Graduate> = {}): Graduate {
  return {
    id: GRADUATE_A,
    name: "Aisyah Rahman",
    universityId: UNIVERSITY_A,
    faculty: "Faculty of Computing",
    programme: "BSc Business Analytics",
    fieldId: "data-science",
    level: "bachelor",
    graduationYear: 2026,
    cgpa: 3.72,
    location: "Kuala Lumpur",
    skills: { sql: 5, python: 5, excel: 5, communication: 5 },
    experienceMonths: 12,
    interests: ["data"],
    employmentStatus: "seeking",
    currentSalary: null,
    expectedSalary: 4500,
    active: true,
    discoverable: true,
    bio: "Business analytics graduate with a strong interest in data storytelling.",
    avatar: "avatar://aisyah",
    resumeName: "aisyah-resume.pdf",
    email: "aisyah@student.example.edu",
    registeredAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  };
}

export function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "j-001",
    employerId: "e-nusantara",
    title: "Junior Data Analyst",
    department: "Data",
    industry: "Technology",
    categoryId: "data",
    location: "Kuala Lumpur",
    employmentType: "Full-time",
    salaryMin: 3800,
    salaryMax: 5200,
    minEducation: "bachelor",
    fieldIds: ["data-science", "computer-science"],
    minExperienceMonths: 6,
    requirements: [
      { skillId: "sql", level: 4, importance: "required" },
      { skillId: "python", level: 3, importance: "required" },
      { skillId: "excel", level: 3, importance: "preferred" },
    ],
    description: "Analyse product and placement data for regional employers.",
    status: "published",
    moderation: "approved",
    postedAt: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeVisibleJob(overrides: Partial<VisibleJob> = {}): VisibleJob {
  return { ...makeJob(overrides), employerName: "Nusantara Digital Sdn Bhd" };
}

export function makeViewer(role: AppRole, overrides: Partial<Viewer> = {}): Viewer {
  const base: Viewer = {
    userId: `user-${role}`,
    role,
    graduateId: role === "graduate" ? GRADUATE_A : null,
    universityId: role === "university" ? UNIVERSITY_A : null,
    employerId: role === "employer" ? "e-nusantara" : null,
    email: role === "graduate" ? "aisyah@student.example.edu" : `${role}@example.edu`,
  };
  return { ...base, ...overrides };
}

export class FakeAuthResolver implements AuthResolver {
  constructor(private viewer: Viewer | null) {}
  setViewer(viewer: Viewer | null) {
    this.viewer = viewer;
  }
  async resolve(): Promise<Viewer | null> {
    return this.viewer;
  }
}

export function makeVerifiedRecord(args: {
  graduateId?: string;
  skillId: string;
  thirdParty?: { level: number; issuer?: string; reference?: string; verifiedAt?: string } | null;
  aiAudit?: { level: number; confidenceScore: number; modelUsed?: string; artifactHash?: string; auditedAt?: string } | null;
  status?: VerifiedSkillRecord["status"];
}): VerifiedSkillRecord {
  const combined = combineVerification({
    thirdParty: args.thirdParty ?? null,
    aiAudit: args.aiAudit ?? null,
  });
  const now = "2026-02-01T00:00:00.000Z";
  return {
    id: "vs-fixture",
    graduateId: args.graduateId ?? GRADUATE_A,
    skillId: args.skillId,
    thirdPartyLevel: args.thirdParty?.level ?? null,
    thirdPartyIssuer: args.thirdParty?.issuer ?? (args.thirdParty ? "utm-careers" : null),
    thirdPartyReference: args.thirdParty?.reference ?? null,
    thirdPartyVerifiedAt: args.thirdParty?.verifiedAt ?? (args.thirdParty ? now : null),
    aiAuditLevel: args.aiAudit?.level ?? null,
    aiConfidenceScore: args.aiAudit?.confidenceScore ?? null,
    aiModelUsed: args.aiAudit?.modelUsed ?? (args.aiAudit ? "glm-5.3" : null),
    aiArtifactHash: args.aiAudit?.artifactHash ?? null,
    aiAuditedAt: args.aiAudit?.auditedAt ?? (args.aiAudit ? now : null),
    verifiedLevel: combined.verifiedLevel,
    confidenceScore: combined.confidenceScore,
    sourceType: combined.sourceType,
    status: args.status ?? "attested",
    updatedAt: now,
  };
}

export function makeLevelMap(entries: Array<[string, Level]>): Record<string, Level> {
  return Object.fromEntries(entries);
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function artifactHash(graduateId: string, skillId: string, sha: string): string {
  return sha256(`${graduateId}:${skillId}:${sha}`);
}

/* -------------------------------------------------------------------------- */
/* In-memory verification store (mirrors the Supabase RPC semantics)          */
/* -------------------------------------------------------------------------- */

export class InMemoryVerificationStore implements VerificationStore {
  audits: AuditRunRecord[] = [];
  skills = new Map<string, VerifiedSkillRecord>();
  events = new Map<string, { input: ThirdPartyVerificationInput }>();
  discardedAuditIds: string[] = [];
  calls = {
    countAuditRunsSince: 0,
    findAuditRunByHash: 0,
    insertAuditRun: 0,
    recordAiVerification: 0,
    recordThirdPartyVerification: 0,
  };
  private seq = 0;

  private key(graduateId: string, skillId: string): string {
    return `${graduateId}::${skillId}`;
  }

  async countAuditRunsSince(graduateId: string, skillId: string, sinceIso: string): Promise<number> {
    this.calls.countAuditRunsSince += 1;
    return this.audits.filter(
      (run) => run.graduateId === graduateId && run.skillId === skillId && run.createdAt >= sinceIso
    ).length;
  }

  async findAuditRunByHash(hash: string): Promise<AuditRunRecord | null> {
    this.calls.findAuditRunByHash += 1;
    return this.audits.find((run) => run.artifactHash === hash) ?? null;
  }

  async discardCorruptAuditRun(id: string): Promise<void> {
    this.discardedAuditIds.push(id);
    this.audits = this.audits.filter((run) => run.id !== id);
  }

  async insertAuditRun(input: AuditRunInsert): Promise<{ run: AuditRunRecord; inserted: boolean }> {
    this.calls.insertAuditRun += 1;
    const existing = this.audits.find((run) => run.artifactHash === input.artifactHash);
    if (existing) return { run: { ...existing }, inserted: false };

    const run: AuditRunRecord = {
      id: `audit-${++this.seq}`,
      graduateId: input.graduateId,
      skillId: input.skillId,
      artifactUrl: input.artifactUrl,
      artifactHash: input.artifactHash,
      rubric: input.rubric,
      provenance: input.provenance,
      llmOutput: input.llmOutput,
      modelUsed: input.modelUsed,
      latencyMs: input.latencyMs,
      isDemo: input.isDemo,
      createdAt: input.createdAt ?? new Date().toISOString(),
    };
    this.audits.push(run);
    return { run: { ...run }, inserted: true };
  }

  async recordAiVerification(input: RecordAiVerificationInput): Promise<VerifiedSkillRecord> {
    this.calls.recordAiVerification += 1;
    const key = this.key(input.graduateId, input.skillId);
    const existing = this.skills.get(key);
    const combined = combineVerification({
      thirdParty: existing?.thirdPartyLevel != null ? { level: existing.thirdPartyLevel } : null,
      aiAudit: { level: input.level, confidenceScore: input.confidenceScore },
    });
    const now = input.auditedAt ?? new Date().toISOString();
    const record: VerifiedSkillRecord = {
      id: existing?.id ?? `vs-${++this.seq}`,
      graduateId: input.graduateId,
      skillId: input.skillId,
      thirdPartyLevel: existing?.thirdPartyLevel ?? null,
      thirdPartyIssuer: existing?.thirdPartyIssuer ?? null,
      thirdPartyReference: existing?.thirdPartyReference ?? null,
      thirdPartyVerifiedAt: existing?.thirdPartyVerifiedAt ?? null,
      aiAuditLevel: input.level,
      aiConfidenceScore: input.confidenceScore,
      aiModelUsed: input.modelUsed,
      aiArtifactHash: input.artifactHash,
      aiAuditedAt: now,
      verifiedLevel: combined.verifiedLevel,
      confidenceScore: combined.confidenceScore,
      sourceType: combined.sourceType,
      status: "attested",
      updatedAt: now,
    };
    this.skills.set(key, record);
    return { ...record };
  }

  async recordThirdPartyVerification(input: ThirdPartyVerificationInput): Promise<ThirdPartyVerificationResult> {
    this.calls.recordThirdPartyVerification += 1;
    const eventKey = `${input.issuer}::${input.eventId}`;
    const existingEvent = this.events.get(eventKey);
    if (existingEvent) {
      // Mirror the curated RPC: redelivery resolves against the ORIGINAL event.
      return {
        duplicate: true,
        verification: this.skills.get(this.key(existingEvent.input.graduateId, existingEvent.input.skillId)) ?? null,
      };
    }
    this.events.set(eventKey, { input });

    const key = this.key(input.graduateId, input.skillId);
    const existing = this.skills.get(key);
    const combined = combineVerification({
      thirdParty: { level: input.level },
      aiAudit:
        existing?.aiAuditLevel != null && existing.aiConfidenceScore != null
          ? { level: existing.aiAuditLevel, confidenceScore: existing.aiConfidenceScore }
          : null,
    });
    const record: VerifiedSkillRecord = {
      id: existing?.id ?? `vs-${++this.seq}`,
      graduateId: input.graduateId,
      skillId: input.skillId,
      thirdPartyLevel: input.level,
      thirdPartyIssuer: input.issuer,
      thirdPartyReference: input.externalRef ?? null,
      thirdPartyVerifiedAt: input.issuedAt,
      aiAuditLevel: existing?.aiAuditLevel ?? null,
      aiConfidenceScore: existing?.aiConfidenceScore ?? null,
      aiModelUsed: existing?.aiModelUsed ?? null,
      aiArtifactHash: existing?.aiArtifactHash ?? null,
      aiAuditedAt: existing?.aiAuditedAt ?? null,
      verifiedLevel: combined.verifiedLevel,
      confidenceScore: combined.confidenceScore,
      sourceType: combined.sourceType,
      status: "attested",
      updatedAt: new Date().toISOString(),
    };
    this.skills.set(key, record);
    return { duplicate: false, verification: { ...record } };
  }

  async getVerifiedSkill(graduateId: string, skillId: string): Promise<VerifiedSkillRecord | null> {
    const record = this.skills.get(this.key(graduateId, skillId));
    return record ? { ...record } : null;
  }

  async listVerifiedSkillsForGraduate(graduateId: string): Promise<VerifiedSkillRecord[]> {
    return [...this.skills.values()].filter((record) => record.graduateId === graduateId).map((record) => ({ ...record }));
  }
}

/* -------------------------------------------------------------------------- */
/* In-memory graduate repository                                              */
/* -------------------------------------------------------------------------- */

export class InMemoryGraduateRepository implements GraduateDataRepository {
  graduates: Graduate[];
  jobs: VisibleJob[];
  counts = new Map<string, ReadinessCounts>();

  constructor(args: { graduates?: Graduate[]; jobs?: VisibleJob[]; counts?: Record<string, ReadinessCounts> } = {}) {
    this.graduates = args.graduates ?? [makeGraduate()];
    this.jobs = args.jobs ?? [makeVisibleJob()];
    for (const [id, value] of Object.entries(args.counts ?? {})) this.counts.set(id, value);
  }

  async getGraduate(graduateId: string): Promise<Graduate | null> {
    return this.graduates.find((graduate) => graduate.id === graduateId) ?? null;
  }

  async getReadinessCounts(graduateId: string): Promise<ReadinessCounts> {
    return this.counts.get(graduateId) ?? { completedCourses: 0, applications: 0, activeMilestones: 0 };
  }

  async listVisibleJobs(): Promise<VisibleJob[]> {
    return this.jobs;
  }

  async listGraduatesByUniversity(universityId: string): Promise<Graduate[]> {
    return this.graduates.filter((graduate) => graduate.universityId === universityId);
  }
}

/* -------------------------------------------------------------------------- */
/* GitHub mock                                                                */
/* -------------------------------------------------------------------------- */

export interface MockCommit {
  sha: string;
  email: string;
  date: string;
}

export function makeCommits(args: { email?: string; count?: number; startIso?: string; stepMinutes?: number } = {}): MockCommit[] {
  const email = args.email ?? "aisyah@student.example.edu";
  const count = args.count ?? 3;
  const stepMinutes = args.stepMinutes ?? 90;
  const startIso = args.startIso ?? "2026-02-01T08:00:00.000Z";
  const start = Date.parse(startIso);
  // GitHub returns commits newest-first, so reverse the chronological series.
  return Array.from({ length: count }, (_, index) => ({
    sha: sha256(`commit-${index}-${email}-${startIso}`).slice(0, 40),
    email,
    date: new Date(start + index * stepMinutes * 60_000).toISOString(),
  })).reverse();
}

export interface GitHubMockOptions {
  owner?: string;
  repo?: string;
  fork?: boolean;
  commits?: MockCommit[];
  /** Newest first. */
  tree?: Array<{ path: string; type: string; size?: number }>;
  files?: Record<string, string>;
  truncated?: boolean;
  repoStatus?: number;
  commitsStatus?: number;
  treeStatus?: number;
  rawFailures?: string[];
  delayMs?: number;
}

export interface FetchCall {
  url: string;
  init?: RequestInit;
}

export function makeGitHubFetch(options: GitHubMockOptions = {}) {
  const owner = options.owner ?? "aisyah";
  const repo = options.repo ?? "analytics-project";
  const commits = options.commits ?? makeCommits();
  const tree = options.tree ?? [
    { path: "README.md", type: "blob", size: 120 },
    { path: "src/analysis.py", type: "blob", size: 200 },
  ];
  const files = options.files ?? {
    "README.md": "# Analytics project\nSQL and Python analysis of placement data.",
    "src/analysis.py": "import pandas as pd\n\ndef clean(frame):\n    return frame.dropna()\n",
  };
  const calls: FetchCall[] = [];

  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, options.delayMs));

    const base = `https://api.github.com/repos/${owner}/${repo}`;
    if (url === base) {
      if (options.repoStatus) return new Response("{}", { status: options.repoStatus });
      return Response.json({ fork: options.fork ?? false, full_name: `${owner}/${repo}` });
    }
    if (url.startsWith(`${base}/commits`)) {
      if (options.commitsStatus) return new Response("{}", { status: options.commitsStatus });
      return Response.json(
        commits.map((commit) => ({
          sha: commit.sha,
          commit: { author: { email: commit.email, date: commit.date } },
        }))
      );
    }
    if (url.startsWith(`${base}/git/trees/`)) {
      if (options.treeStatus) return new Response("{}", { status: options.treeStatus });
      return Response.json({ tree, truncated: options.truncated ?? false });
    }
    const rawPrefix = `https://raw.githubusercontent.com/${owner}/${repo}/`;
    if (url.startsWith(rawPrefix)) {
      const rest = url.slice(rawPrefix.length);
      const path = rest.slice(rest.indexOf("/") + 1)
        .split("/")
        .map((part) => decodeURIComponent(part))
        .join("/");
      if (options.rawFailures?.includes(path)) return new Response("not found", { status: 404 });
      if (path in files) return new Response(files[path], { status: 200 });
      return new Response("not found", { status: 404 });
    }
    throw new Error(`Unexpected fetch URL in test: ${url}`);
  };

  return { fetchImpl, calls, commits, tree, files };
}

/* -------------------------------------------------------------------------- */
/* LLM mock                                                                   */
/* -------------------------------------------------------------------------- */

export interface LlmCall {
  url: string;
  body: Record<string, unknown>;
  headers: Record<string, string>;
}

export function llmChecklistResponse(args: {
  skill: string;
  criteria: Array<{ criterion: string; status: boolean; evidence_snippet?: string | null; file_path?: string | null }>;
  extra?: Record<string, unknown>;
  content?: string;
  status?: number;
  wrapInFence?: boolean;
}): Response {
  if (args.status && args.status >= 400) {
    return new Response(JSON.stringify({ error: { message: "upstream failure" } }), { status: args.status });
  }
  const payload = {
    skill: args.skill,
    criteria_checklist: args.criteria.map((item) => ({
      evidence_snippet: item.evidence_snippet ?? null,
      file_path: item.file_path ?? null,
      ...item,
    })),
    ...(args.extra ?? {}),
  };
  const raw = JSON.stringify(payload);
  const content = args.content ?? (args.wrapInFence ? `\`\`\`json\n${raw}\n\`\`\`` : raw);
  return Response.json({ choices: [{ message: { role: "assistant", content } }] });
}

/** Build a schema-valid checklist response for any supported rubric. */
export function rubricLlmResponse(
  skillId: string,
  statuses: boolean[],
  opts: { wrapInFence?: boolean; extra?: Record<string, unknown> } = {}
): Response {
  const rubric = SKILL_RUBRICS[skillId];
  if (!rubric) throw new Error(`No rubric for skill ${skillId}`);
  return llmChecklistResponse({
    skill: skillId,
    criteria: rubric.criteria.map((criterion, index) => ({
      criterion: criterion.id,
      status: statuses[index] ?? false,
      evidence_snippet: statuses[index] ? `evidence-${index}` : null,
      file_path: statuses[index] ? "README.md" : null,
    })),
    extra: opts.extra,
    wrapInFence: opts.wrapInFence,
  });
}

export function makeLlmFetch(handlers: {
  glm?: (call: LlmCall) => Response | Promise<Response>;
  nvidia?: (call: LlmCall) => Response | Promise<Response>;
}) {
  const calls: LlmCall[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    if (init?.headers && typeof init.headers === "object" && !Array.isArray(init.headers)) {
      for (const [key, value] of Object.entries(init.headers as Record<string, string>)) headers[key.toLowerCase()] = value;
    }
    const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    const call: LlmCall = { url, body, headers };
    calls.push(call);
    const isNvidia =
      url.includes("nvidia") ||
      url.includes("integrate.api") ||
      String(body.model ?? "").includes("nemotron") ||
      "reasoning_effort" in body;
    if (isNvidia) {
      if (!handlers.nvidia) throw new Error("Unexpected NVIDIA call");
      return handlers.nvidia(call);
    }
    if (!handlers.glm) throw new Error("Unexpected GLM call");
    return handlers.glm(call);
  };
  return { fetchImpl, calls };
}

/** Composite fetch that routes GitHub URLs and LLM URLs to separate mocks. */
export function makeCompositeFetch(args: { github?: typeof fetch; llm?: typeof fetch }): typeof fetch {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url.includes("github")) {
      if (!args.github) throw new Error(`Unexpected GitHub call: ${url}`);
      return args.github(input, init);
    }
    if (!args.llm) throw new Error(`Unexpected LLM call: ${url}`);
    return args.llm(input, init);
  };
}
