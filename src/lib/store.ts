"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { createSeed, type DemoData } from "@/data/seed";
import { DEMO_GRADUATE_ID } from "@/data/graduates";
import { scoreMatch } from "@/lib/matching";
import { totalExperienceMonths, salarySummary } from "@/lib/calculations";
import { CURRENT } from "@/lib/selectors";
import { skillName } from "@/data/catalogue";
import type {
  ActivityEvent,
  Announcement,
  ApplicationStatus,
  Budget,
  EmploymentRecord,
  Employer,
  Graduate,
  Job,
  Level,
  Milestone,
  Opportunity,
  Partnership,
  Programme,
  Report,
  Role,
  SalaryRecord,
} from "@/types";
import { APPLICATION_LABEL } from "@/types";

/**
 * One shared store for all four demo environments. Every module reads and
 * writes the same dataset, so a change in one role is visible in the others.
 * State persists to localStorage. Each action maps to a future API call.
 */
export const STORAGE_KEY = "graduate360:demo";

let counter = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(counter++).toString(36)}`;
const now = () => new Date().toISOString();

export type AccountKind = "graduate" | "employer" | "university" | "admin";

interface Actions {
  setHydrated: () => void;
  setRole: (role: Role | null) => void;
  resetDemo: () => void;

  notify: (role: Role, title: string, body: string, href?: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: Role) => void;

  // Graduate
  updateGraduate: (patch: Partial<Graduate>) => void;
  setSkill: (skillId: string, level: Level, source?: "self_assessment" | "course" | "profile") => void;
  removeSkill: (skillId: string) => void;
  toggleSaveJob: (jobId: string) => boolean;
  applyToJob: (jobId: string, coverNote?: string) => void;
  withdrawApplication: (applicationId: string) => void;
  enrol: (programmeId: string) => void;
  setProgress: (enrolmentId: string, progress: number) => void;
  completeEnrolment: (enrolmentId: string) => void;
  applyToOpportunity: (opportunityId: string) => void;
  addEmployment: (rec: Omit<EmploymentRecord, "id">) => void;
  removeEmployment: (id: string) => void;
  addSalary: (rec: Omit<SalaryRecord, "id">) => void;
  removeSalary: (id: string) => void;
  addMilestone: (m: Omit<Milestone, "id">) => void;
  setMilestoneStatus: (id: string, status: Milestone["status"]) => void;
  removeMilestone: (id: string) => void;
  setBudget: (patch: Partial<Budget>) => void;
  addContribution: (amount: number) => void;
  setSavingsTarget: (target: number) => void;
  setInflation: (year: string, rate: number) => void;
  setTargetPath: (id: string) => void;
  setOfferedSalary: (value: number | null) => void;

  // Employer
  saveJob: (job: Omit<Job, "id" | "postedAt" | "moderation" | "employerId"> & { id?: string }) => void;
  setJobStatus: (id: string, status: Job["status"]) => void;
  deleteJob: (id: string) => void;
  setApplicationStatus: (applicationIds: string[], status: ApplicationStatus) => void;
  inviteCandidate: (graduateId: string, jobId: string) => void;
  saveOpportunity: (o: Omit<Opportunity, "id" | "createdAt" | "employerId" | "visible"> & { id?: string }) => void;
  setOpportunityStatus: (id: string, status: Opportunity["status"]) => void;
  deleteOpportunity: (id: string) => void;
  updateEmployer: (patch: Partial<Employer>) => void;

  // Collaboration (both sides)
  proposePartnership: (p: { universityId: string; employerId: string; type: Partnership["type"]; note: string; by: "university" | "employer" }) => void;
  respondPartnership: (id: string, accept: boolean) => void;

  // University
  saveProgramme: (p: Omit<Programme, "id" | "createdAt" | "visible" | "provider" | "providerType" | "providerId"> & { id?: string }) => void;

  // Admin
  setAccountActive: (kind: AccountKind, id: string, active: boolean) => boolean;
  decideEmployer: (id: string, approve: boolean, note?: string) => void;
  moderateJob: (id: string, moderation: Job["moderation"], note?: string) => void;
  setProgrammeVisible: (id: string, visible: boolean) => void;
  setOpportunityVisible: (id: string, visible: boolean) => void;
  resolveReport: (id: string, status: Report["status"]) => void;
  addAnnouncement: (a: Omit<Announcement, "id" | "createdAt" | "active">) => void;
  toggleAnnouncement: (id: string) => void;
  deleteAnnouncement: (id: string) => void;
}

export type AppState = DemoData & { hydrated: boolean; role: Role | null } & Actions;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const log = (role: Role, kind: ActivityEvent["kind"], text: string) =>
        set((s) => ({ activity: [{ id: uid("ac"), at: now(), role, kind, text }, ...s.activity].slice(0, 120) }));
      const notify = (role: Role, title: string, body: string, href?: string) =>
        set((s) => ({
          notifications: [{ id: uid("n"), role, title, body, href, read: false, createdAt: now() }, ...s.notifications].slice(0, 80),
        }));
      const me = () => get().graduates.find((g) => g.id === DEMO_GRADUATE_ID)!;
      const patchMe = (patch: Partial<Graduate>) =>
        set((s) => ({ graduates: s.graduates.map((g) => (g.id === DEMO_GRADUATE_ID ? { ...g, ...patch } : g)) }));
      const empName = (id: string) => get().employers.find((e) => e.id === id)?.name ?? "An employer";
      const uniName = (id: string) => get().universities.find((u) => u.id === id)?.shortName ?? "A university";
      const gradName = (id: string) => get().graduates.find((g) => g.id === id)?.name ?? "A graduate";

      /** Employment history drives experience, current role and employment status. */
      const syncEmployment = (employment: EmploymentRecord[]) => {
        const current = employment.find((e) => !e.end && e.type !== "Internship");
        const g = me();
        patchMe({
          experienceMonths: totalExperienceMonths(employment),
          currentTitle: current?.title,
          currentEmployer: current?.employer,
          employmentStatus: current
            ? current.fieldRelevant
              ? "employed"
              : "underemployed"
            : g.employmentStatus === "employed" || g.employmentStatus === "underemployed"
              ? "seeking"
              : g.employmentStatus,
        });
      };

      return {
        ...createSeed(),
        hydrated: false,
        role: null,

        setHydrated: () => set({ hydrated: true }),
        setRole: (role) => set({ role }),
        resetDemo: () => set({ ...createSeed() }),

        notify,
        markNotificationRead: (id) =>
          set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
        markAllNotificationsRead: (role) =>
          set((s) => ({ notifications: s.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)) })),

        /* ---------------- Graduate ---------------- */
        updateGraduate: (patch) => {
          patchMe(patch);
          log("graduate", "account", `${me().name} updated their profile`);
        },

        setSkill: (skillId, level, source = "self_assessment") => {
          const from = (me().skills[skillId] ?? 0) as Level;
          if (from === level) return;
          patchMe({ skills: { ...me().skills, [skillId]: level } });
          set((s) => ({
            career: {
              ...s.career,
              skillHistory: [{ id: uid("sh"), at: now(), skillId, from, to: level, source }, ...s.career.skillHistory],
            },
          }));
          log("graduate", "skill", `${me().name} updated ${skillName(skillId)} from level ${from} to ${level}`);
        },

        removeSkill: (skillId) => {
          const skills = { ...me().skills };
          delete skills[skillId];
          patchMe({ skills });
        },

        toggleSaveJob: (jobId) => {
          const saved = get().savedJobIds.includes(jobId);
          set((s) => ({ savedJobIds: saved ? s.savedJobIds.filter((id) => id !== jobId) : [...s.savedJobIds, jobId] }));
          return !saved;
        },

        applyToJob: (jobId, coverNote) => {
          if (get().applications.some((a) => a.jobId === jobId && a.graduateId === DEMO_GRADUATE_ID && a.status !== "withdrawn")) return;
          const job = get().jobs.find((j) => j.id === jobId);
          if (!job) return;
          const at = now();
          set((s) => ({
            applications: [
              ...s.applications.filter((a) => !(a.jobId === jobId && a.graduateId === DEMO_GRADUATE_ID)),
              { id: uid("a"), jobId, graduateId: DEMO_GRADUATE_ID, status: "submitted", coverNote, appliedAt: at, history: [{ status: "submitted", at }] },
            ],
          }));
          log("graduate", "application", `${me().name} applied for ${job.title} at ${empName(job.employerId)}`);
          if (job.employerId === CURRENT.employerId) notify("employer", "New applicant", `${me().name} applied for ${job.title}.`, "/employer/applicants");
        },

        withdrawApplication: (applicationId) => {
          const app = get().applications.find((a) => a.id === applicationId);
          if (!app) return;
          set((s) => ({
            applications: s.applications.map((a) =>
              a.id === applicationId ? { ...a, status: "withdrawn", history: [...a.history, { status: "withdrawn", at: now() }] } : a,
            ),
          }));
          const job = get().jobs.find((j) => j.id === app.jobId);
          log("graduate", "application", `${me().name} withdrew their application for ${job?.title}`);
        },

        enrol: (programmeId) => {
          if (get().enrolments.some((e) => e.programmeId === programmeId && e.graduateId === DEMO_GRADUATE_ID)) return;
          const p = get().programmes.find((x) => x.id === programmeId);
          set((s) => ({
            enrolments: [
              ...s.enrolments,
              { id: uid("en"), programmeId, graduateId: DEMO_GRADUATE_ID, progress: 0, status: "in_progress", enrolledAt: now() },
            ],
          }));
          log("graduate", "enrolment", `${me().name} enrolled in ${p?.title}`);
          if (p?.providerType === "university" && p.providerId === CURRENT.universityId)
            notify("university", "New enrolment", `${me().name} enrolled in ${p.title}.`, "/university/training");
        },

        setProgress: (enrolmentId, progress) =>
          set((s) => ({
            enrolments: s.enrolments.map((e) =>
              e.id === enrolmentId && e.status !== "completed" ? { ...e, progress: Math.max(0, Math.min(99, Math.round(progress))) } : e,
            ),
          })),

        completeEnrolment: (enrolmentId) => {
          const e = get().enrolments.find((x) => x.id === enrolmentId);
          if (!e || e.status === "completed") return;
          const p = get().programmes.find((x) => x.id === e.programmeId);
          set((s) => ({
            enrolments: s.enrolments.map((x) =>
              x.id === enrolmentId ? { ...x, status: "completed", progress: 100, completedAt: now() } : x,
            ),
          }));
          log("graduate", "enrolment", `${me().name} completed ${p?.title}`);
          notify("graduate", "Course completed", `You completed ${p?.title}. Update your proficiency to reflect it.`, "/graduate/learning");
        },

        applyToOpportunity: (opportunityId) => {
          if (get().opportunityApplications.some((a) => a.opportunityId === opportunityId && a.graduateId === DEMO_GRADUATE_ID)) return;
          const o = get().opportunities.find((x) => x.id === opportunityId);
          set((s) => ({
            opportunityApplications: [
              ...s.opportunityApplications,
              { id: uid("oa"), opportunityId, graduateId: DEMO_GRADUATE_ID, appliedAt: now() },
            ],
          }));
          log("graduate", "application", `${me().name} applied for ${o?.title}`);
          if (o?.employerId === CURRENT.employerId) notify("employer", "Opportunity applicant", `${me().name} applied for ${o.title}.`, "/employer/opportunities");
        },

        addEmployment: (rec) => {
          let employment = [...get().career.employment];
          // A new current full-time role ends the previous current role.
          if (!rec.end && rec.type !== "Internship") {
            employment = employment.map((e) => (!e.end && e.type !== "Internship" ? { ...e, end: rec.start } : e));
          }
          employment = [...employment, { ...rec, id: uid("em") }].sort((a, b) => a.start.localeCompare(b.start));
          set((s) => ({ career: { ...s.career, employment } }));
          syncEmployment(employment);
          log("graduate", "career", `${me().name} added ${rec.title} at ${rec.employer} to their career history`);
        },

        removeEmployment: (id) => {
          const employment = get().career.employment.filter((e) => e.id !== id);
          set((s) => ({ career: { ...s.career, employment } }));
          syncEmployment(employment);
        },

        addSalary: (rec) => {
          const salaries = [...get().career.salaries, { ...rec, id: uid("s") }];
          const { current } = salarySummary(salaries);
          set((s) => ({ career: { ...s.career, salaries, budget: { ...s.career.budget, income: current ?? s.career.budget.income } } }));
          patchMe({ currentSalary: current });
          log("graduate", "career", `${me().name} recorded a new monthly salary`);
        },

        removeSalary: (id) => {
          const salaries = get().career.salaries.filter((x) => x.id !== id);
          const { current } = salarySummary(salaries);
          set((s) => ({ career: { ...s.career, salaries, budget: { ...s.career.budget, income: current ?? s.career.budget.income } } }));
          patchMe({ currentSalary: current });
        },

        addMilestone: (m) => {
          set((s) => ({ career: { ...s.career, milestones: [...s.career.milestones, { ...m, id: uid("m") }] } }));
          log("graduate", "career", `${me().name} set a new career milestone: ${m.title}`);
        },
        setMilestoneStatus: (id, status) => {
          const m = get().career.milestones.find((x) => x.id === id);
          set((s) => ({ career: { ...s.career, milestones: s.career.milestones.map((x) => (x.id === id ? { ...x, status } : x)) } }));
          if (status === "done" && m) notify("graduate", "Milestone achieved", `You completed "${m.title}".`, "/graduate/career");
        },
        removeMilestone: (id) =>
          set((s) => ({ career: { ...s.career, milestones: s.career.milestones.filter((x) => x.id !== id) } })),

        setBudget: (patch) => set((s) => ({ career: { ...s.career, budget: { ...s.career.budget, ...patch } } })),
        addContribution: (amount) =>
          set((s) => ({
            career: {
              ...s.career,
              savings: {
                ...s.career.savings,
                saved: Math.max(0, s.career.savings.saved + amount),
                contributions: [...s.career.savings.contributions, { id: uid("c"), at: now(), amount }],
              },
            },
          })),
        setSavingsTarget: (target) => set((s) => ({ career: { ...s.career, savings: { ...s.career.savings, target } } })),
        setInflation: (year, rate) => set((s) => ({ career: { ...s.career, inflation: { ...s.career.inflation, [year]: rate } } })),
        setTargetPath: (id) => set((s) => ({ career: { ...s.career, targetPathId: id } })),
        setOfferedSalary: (value) => set((s) => ({ career: { ...s.career, offeredSalary: value } })),

        /* ---------------- Employer ---------------- */
        saveJob: (input) => {
          const employerId = CURRENT.employerId;
          const existing = input.id ? get().jobs.find((j) => j.id === input.id) : undefined;
          const job: Job = existing
            ? { ...existing, ...input, id: existing.id }
            : { ...input, id: uid("j"), employerId, moderation: "approved", postedAt: now().slice(0, 10) };
          set((s) => ({ jobs: existing ? s.jobs.map((j) => (j.id === job.id ? job : j)) : [job, ...s.jobs] }));
          const verb = existing ? "updated" : job.status === "published" ? "published" : "drafted";
          log("employer", "vacancy", `${empName(employerId)} ${verb} ${job.title}`);
          if (job.status === "published" && (!existing || existing.status !== "published")) {
            const score = scoreMatch(me(), job).overall;
            if (score >= 60) notify("graduate", "New job recommendation", `${job.title} at ${empName(employerId)} is a ${score}% match for you.`, "/graduate/jobs");
          }
        },

        setJobStatus: (id, status) => {
          const job = get().jobs.find((j) => j.id === id);
          set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, status } : j)) }));
          if (job) log("employer", "vacancy", `${empName(job.employerId)} ${status === "published" ? "published" : status === "paused" ? "paused" : "unpublished"} ${job.title}`);
        },

        deleteJob: (id) => {
          const job = get().jobs.find((j) => j.id === id);
          set((s) => ({
            jobs: s.jobs.filter((j) => j.id !== id),
            applications: s.applications.filter((a) => a.jobId !== id),
            savedJobIds: s.savedJobIds.filter((x) => x !== id),
          }));
          if (job) log("employer", "vacancy", `${empName(job.employerId)} deleted ${job.title}`);
        },

        setApplicationStatus: (ids, status) => {
          const at = now();
          const touched = get().applications.filter((a) => ids.includes(a.id) && a.status !== status && a.status !== "withdrawn");
          set((s) => ({
            applications: s.applications.map((a) =>
              touched.some((t) => t.id === a.id) ? { ...a, status, history: [...a.history, { status, at }] } : a,
            ),
          }));
          for (const a of touched) {
            const job = get().jobs.find((j) => j.id === a.jobId);
            log("employer", "application", `${empName(job?.employerId ?? "")} moved ${gradName(a.graduateId)} to ${APPLICATION_LABEL[status]} for ${job?.title}`);
            if (a.graduateId === DEMO_GRADUATE_ID)
              notify("graduate", "Application update", `${job?.title} at ${empName(job?.employerId ?? "")}: ${APPLICATION_LABEL[status]}.`, "/graduate/applications");
          }
        },

        inviteCandidate: (graduateId, jobId) => {
          const job = get().jobs.find((j) => j.id === jobId);
          log("employer", "application", `${empName(CURRENT.employerId)} invited ${gradName(graduateId)} to apply for ${job?.title}`);
          if (graduateId === DEMO_GRADUATE_ID)
            notify("graduate", "Invitation to apply", `${empName(CURRENT.employerId)} invited you to apply for ${job?.title}.`, "/graduate/jobs");
        },

        saveOpportunity: (input) => {
          const existing = input.id ? get().opportunities.find((o) => o.id === input.id) : undefined;
          const o: Opportunity = existing
            ? { ...existing, ...input, id: existing.id }
            : { ...input, id: uid("o"), employerId: CURRENT.employerId, visible: true, createdAt: now().slice(0, 10) };
          set((s) => ({ opportunities: existing ? s.opportunities.map((x) => (x.id === o.id ? o : x)) : [o, ...s.opportunities] }));
          log("employer", "vacancy", `${empName(CURRENT.employerId)} ${existing ? "updated" : "published"} ${o.title}`);
          if (!existing) notify("university", "New industry opportunity", `${empName(CURRENT.employerId)} published ${o.title}.`, "/university/collaboration");
        },
        setOpportunityStatus: (id, status) => set((s) => ({ opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, status } : o)) })),
        deleteOpportunity: (id) =>
          set((s) => ({
            opportunities: s.opportunities.filter((o) => o.id !== id),
            opportunityApplications: s.opportunityApplications.filter((a) => a.opportunityId !== id),
          })),
        updateEmployer: (patch) => {
          set((s) => ({ employers: s.employers.map((e) => (e.id === CURRENT.employerId ? { ...e, ...patch } : e)) }));
          log("employer", "account", `${empName(CURRENT.employerId)} updated their company profile`);
        },

        /* ---------------- Collaboration ---------------- */
        proposePartnership: ({ universityId, employerId, type, note, by }) => {
          const exists = get().partnerships.find(
            (p) => p.universityId === universityId && p.employerId === employerId && p.type === type && p.status !== "declined",
          );
          if (exists) return;
          set((s) => ({
            partnerships: [
              { id: uid("pt"), universityId, employerId, type, note, status: "proposed", initiatedBy: by, createdAt: now().slice(0, 10) },
              ...s.partnerships,
            ],
          }));
          const text = by === "university"
            ? `${uniName(universityId)} proposed a ${type.toLowerCase()} with ${empName(employerId)}`
            : `${empName(employerId)} proposed a ${type.toLowerCase()} with ${uniName(universityId)}`;
          log(by, "partnership", text);
          if (by === "university" && employerId === CURRENT.employerId) notify("employer", "Partnership request", text + ".", "/employer/universities");
          if (by === "employer" && universityId === CURRENT.universityId) notify("university", "Partnership request", text + ".", "/university/collaboration");
        },

        respondPartnership: (id, accept) => {
          const p = get().partnerships.find((x) => x.id === id);
          if (!p) return;
          set((s) => ({ partnerships: s.partnerships.map((x) => (x.id === id ? { ...x, status: accept ? "active" : "declined" } : x)) }));
          const responder = p.initiatedBy === "university" ? "employer" : "university";
          const text = `${responder === "employer" ? empName(p.employerId) : uniName(p.universityId)} ${accept ? "accepted" : "declined"} the ${p.type.toLowerCase()} partnership`;
          log(responder, "partnership", text);
          if (responder === "employer" && p.universityId === CURRENT.universityId) notify("university", "Partnership response", text + ".", "/university/collaboration");
          if (responder === "university" && p.employerId === CURRENT.employerId) notify("employer", "Partnership response", text + ".", "/employer/universities");
        },

        /* ---------------- University ---------------- */
        saveProgramme: (input) => {
          const uni = get().universities.find((u) => u.id === CURRENT.universityId)!;
          const existing = input.id ? get().programmes.find((p) => p.id === input.id) : undefined;
          const p: Programme = existing
            ? { ...existing, ...input, id: existing.id }
            : { ...input, id: uid("p"), provider: uni.name, providerType: "university", providerId: uni.id, visible: true, createdAt: now().slice(0, 10) };
          set((s) => ({ programmes: existing ? s.programmes.map((x) => (x.id === p.id ? p : x)) : [p, ...s.programmes] }));
          log("university", "programme", `${uni.shortName} ${existing ? "updated" : "published"} ${p.title}`);
          if (!existing) notify("graduate", "Training opportunity", `${uni.shortName} published ${p.title}.`, "/graduate/learning");
        },

        /* ---------------- Admin ---------------- */
        setAccountActive: (kind, id, active) => {
          const protectedIds: string[] = [CURRENT.graduateId, CURRENT.employerId, CURRENT.universityId, CURRENT.adminId];
          if (!active && protectedIds.includes(id)) return false;
          if (kind === "graduate") set((s) => ({ graduates: s.graduates.map((g) => (g.id === id ? { ...g, active } : g)) }));
          if (kind === "employer") set((s) => ({ employers: s.employers.map((e) => (e.id === id ? { ...e, active } : e)) }));
          if (kind === "university") set((s) => ({ universities: s.universities.map((u) => (u.id === id ? { ...u, active } : u)) }));
          if (kind === "admin") set((s) => ({ admins: s.admins.map((a) => (a.id === id ? { ...a, active } : a)) }));
          log("admin", "account", `Administrator ${active ? "activated" : "deactivated"} a ${kind} account`);
          return true;
        },

        decideEmployer: (id, approve, note) => {
          set((s) => ({
            employers: s.employers.map((e) => (e.id === id ? { ...e, status: approve ? "approved" : "rejected", statusNote: note } : e)),
          }));
          log("admin", "moderation", `Administrator ${approve ? "approved" : "rejected"} ${empName(id)}`);
        },

        moderateJob: (id, moderation, note) => {
          const job = get().jobs.find((j) => j.id === id);
          set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, moderation, moderationNote: note } : j)) }));
          if (job) {
            log("admin", "moderation", `Administrator set "${job.title}" to ${moderation}`);
            if (job.employerId === CURRENT.employerId)
              notify("employer", "Listing review", `"${job.title}" was marked ${moderation} by the platform team.`, "/employer/vacancies");
          }
        },

        setProgrammeVisible: (id, visible) => set((s) => ({ programmes: s.programmes.map((p) => (p.id === id ? { ...p, visible } : p)) })),
        setOpportunityVisible: (id, visible) => set((s) => ({ opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, visible } : o)) })),
        resolveReport: (id, status) => {
          set((s) => ({ reports: s.reports.map((r) => (r.id === id ? { ...r, status } : r)) }));
          log("admin", "moderation", `Administrator ${status} a content report`);
        },
        addAnnouncement: (a) =>
          set((s) => ({ announcements: [{ ...a, id: uid("an"), active: true, createdAt: now() }, ...s.announcements] })),
        toggleAnnouncement: (id) =>
          set((s) => ({ announcements: s.announcements.map((a) => (a.id === id ? { ...a, active: !a.active } : a)) })),
        deleteAnnouncement: (id) => set((s) => ({ announcements: s.announcements.filter((a) => a.id !== id) })),
      };
    },
    {
      name: STORAGE_KEY,
      version: 3,
      storage: createJSONStorage(() => (typeof window === "undefined" ? undefined! : window.localStorage)),
      skipHydration: true,
      partialize: (s) => {
        // Persist data only. Actions and the hydration flag are rebuilt on load.
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { hydrated, ...rest } = s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as Partial<AppState>;
      },
      // Older saved shapes are discarded in favour of a fresh seed.
      migrate: () => ({ ...createSeed(), role: null }) as unknown as AppState,
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

export const useHydrated = () => useAppStore((s) => s.hydrated);
