"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { createSeed, type DemoData } from "@/data/seed";
import { CURRENT_STUDENT_ID } from "@/data/passport";
import { EMPLOYER_BY_ID, skillName } from "@/data/institution";
import { ALERT_BY_ID } from "@/lib/metrics";
import type {
  AlertStatus,
  ChecklistItem,
  CompetencyRatings,
  DiscoveryRow,
  EmployerInterview,
  Experiment,
  GraduateInterview,
  IndustryRequirement,
  Insight,
  Intervention,
  LeadershipInterview,
  Level,
  OwnIdea,
  Project,
  Role,
  Student,
  CollaborationRecord,
  ConsentStatus,
  DemoUser,
  PlatformSettings,
} from "@/types";

/**
 * One shared, persisted store for every Graduate360 workspace. Actions map to
 * future API calls. Nothing here is real data or real authentication.
 */
export const STORAGE_KEY = "graduate360:demo";
/** The demo employer persona. */
export const CURRENT_EMPLOYER_ID = "e-nusa";
/** The demo administrator's own account. */
export const CURRENT_ADMIN_ID = "u-admin";

let counter = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(counter++).toString(36)}`;
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);

type InterviewKind = "graduate" | "employer" | "leadership";
export type NewIntervention = Pick<Intervention, "title" | "department" | "measure" | "baseline" | "target" | "startDate" | "reviewDate"> & { hypothesis?: string; targetGroup?: string };

interface Actions {
  setHydrated: () => void;
  setRole: (r: Role | null) => void;
  resetDemo: () => void;
  notify: (role: Role, title: string, body: string, href?: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: Role) => void;
  setCeoFilters: (f: Partial<DemoData["ceoFilters"]>) => void;

  // Skills Passport
  updateStudent: (patch: Partial<Student>) => void;
  setSelfSkill: (skillId: string, level: Level) => void;
  saveProject: (p: Omit<Project, "id" | "studentId" | "status"> & { id?: string }) => string;
  deleteProject: (id: string) => void;
  submitProject: (id: string) => void;

  // Verification (employer or lecturer)
  reviewProject: (id: string, decision: "verified" | "changes_requested", review: { reviewer: string; organisation: string; ratings: CompetencyRatings; comment: string }) => void;

  // Employer requirements
  saveRequirement: (r: Omit<IndustryRequirement, "id" | "addedAt" | "employerId"> & { id?: string }) => void;
  removeRequirement: (id: string) => void;

  // CEO risk workflow
  assignAlertOwner: (alertId: string, owner: string) => void;
  setAlertStatus: (alertId: string, status: AlertStatus) => void;
  addAlertNote: (alertId: string, text: string) => void;
  recordIntervention: (alertId: string, data: NewIntervention) => void;
  completeIntervention: (interventionId: string, actual: string, note: string) => void;

  // University
  createIntervention: (data: NewIntervention) => void;
  saveCollaboration: (c: Omit<CollaborationRecord, "id"> & { id?: string }) => void;

  // Living Lab
  addInterview: (kind: InterviewKind, record: Omit<GraduateInterview, "id" | "recordedAt"> | Omit<EmployerInterview, "id" | "recordedAt"> | Omit<LeadershipInterview, "id" | "recordedAt">) => void;
  deleteInterview: (kind: InterviewKind, id: string) => void;
  setInterviewConsent: (kind: InterviewKind, id: string, consent: ConsentStatus) => void;
  saveInsight: (i: Omit<Insight, "id" | "createdAt" | "quotes"> & { id?: string }) => void;
  deleteInsight: (id: string) => void;
  addQuote: (insightId: string, interviewId: string, text: string) => void;
  removeQuote: (insightId: string, index: number) => void;
  saveExperiment: (e: Omit<Experiment, "id" | "createdAt" | "source"> & { id?: string }) => void;
  deleteExperiment: (id: string) => void;
  updateDiscovery: (id: string, patch: Partial<DiscoveryRow>) => void;
  addDiscoveryRow: () => void;
  removeDiscoveryRow: (id: string) => void;
  updateChecklist: (id: string, patch: Partial<ChecklistItem>) => void;
  setOwnIdea: (patch: Partial<OwnIdea>) => void;

  // Showcase feed
  toggleShowcaseLike: (projectId: string) => void;
  toggleShowcaseSave: (projectId: string) => void;

  // Administration
  updateUser: (id: string, patch: Partial<Pick<DemoUser, "role" | "status">>) => void;
  inviteUser: (u: Pick<DemoUser, "name" | "email" | "role" | "organisation">) => boolean;
  updateSettings: (patch: Partial<Pick<PlatformSettings, "minCohortSize" | "minEmployerForms" | "interviewRetentionMonths">>) => void;
}

export type AppState = DemoData & { hydrated: boolean; role: Role | null } & Actions;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const notify = (role: Role, title: string, body: string, href?: string) =>
        set((s) => ({ notifications: [{ id: uid("n"), role, title, body, href, read: false, createdAt: now() }, ...s.notifications].slice(0, 80) }));
      const studentName = (id: string) => get().students.find((s) => s.id === id)?.name ?? "A student";

      /** Every intervention gets a linked experiment so it is tracked in the Living Lab. */
      const addInterventionWithExperiment = (data: NewIntervention, source: "ceo" | "university", alertId?: string) => {
        const ivId = uid("iv");
        const exId = uid("ex");
        const alert = alertId ? ALERT_BY_ID[alertId] : undefined;
        const iv: Intervention = { ...data, id: ivId, status: "in_progress", source, alertId, experimentId: exId };
        const ex: Experiment = {
          id: exId,
          title: data.title,
          hypothesis: data.hypothesis ?? `If we run "${data.title}", ${data.measure.toLowerCase()} will move from the baseline towards the target within one semester.`,
          risk: alert?.title ?? "Programme skills gap",
          targetGroup: data.targetGroup ?? (alert ? "Students and graduates in the affected programme" : "Students in the selected programme"),
          intervention: data.title,
          owner: data.department,
          baseline: data.baseline,
          target: data.target,
          startDate: data.startDate,
          endDate: data.reviewDate,
          actualOutcome: "",
          evidence: "",
          learning: "",
          status: "running",
          source,
          createdAt: now(),
          interventionId: ivId,
        };
        set((s) => ({ interventions: [iv, ...s.interventions], experiments: [ex, ...s.experiments] }));
        notify("lab", "New experiment from an intervention", `"${data.title}" was added to the experiment tracker by ${source === "ceo" ? "the CEO dashboard" : "Programme Intelligence"}.`, "/lab/experiments");
        return ivId;
      };

      return {
        ...createSeed(),
        hydrated: false,
        role: null,

        setHydrated: () => set({ hydrated: true }),
        setRole: (role) => set({ role }),
        resetDemo: () => set({ ...createSeed() }),
        notify,
        markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
        markAllNotificationsRead: (role) => set((s) => ({ notifications: s.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)) })),
        setCeoFilters: (f) => set((s) => ({ ceoFilters: { ...s.ceoFilters, ...f } })),

        /* ---------- Skills Passport ---------- */
        updateStudent: (patch) => set((s) => ({ students: s.students.map((x) => (x.id === CURRENT_STUDENT_ID ? { ...x, ...patch } : x)) })),
        setSelfSkill: (skillId, level) =>
          set((s) => ({
            students: s.students.map((x) => {
              if (x.id !== CURRENT_STUDENT_ID) return x;
              const selfSkills = { ...x.selfSkills };
              if (level === 0) delete selfSkills[skillId];
              else selfSkills[skillId] = level;
              return { ...x, selfSkills };
            }),
          })),
        saveProject: (input) => {
          const existing = input.id ? get().projects.find((p) => p.id === input.id) : undefined;
          const id = existing?.id ?? uid("p");
          const changed = existing && existing.status === "verified" && (existing.title !== input.title || existing.skills.join() !== input.skills.join() || existing.evidenceUrl !== input.evidenceUrl);
          const project: Project = existing
            ? {
                ...existing,
                ...input,
                id,
                // Editing verified content removes the verification: it must be re-verified.
                status: changed ? "draft" : existing.status,
                verification: changed ? undefined : existing.verification,
              }
            : { ...input, id, studentId: CURRENT_STUDENT_ID, status: "draft" };
          set((s) => ({ projects: existing ? s.projects.map((p) => (p.id === id ? project : p)) : [project, ...s.projects] }));
          return id;
        },
        deleteProject: (id) => set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),
        submitProject: (id) => {
          const p = get().projects.find((x) => x.id === id);
          if (!p) return;
          set((s) => ({ projects: s.projects.map((x) => (x.id === id ? { ...x, status: "pending", submittedAt: today(), feedback: undefined } : x)) }));
          if (p.verifierType === "employer" && p.verifierEmployerId === CURRENT_EMPLOYER_ID)
            notify("employer", "Verification request", `${studentName(p.studentId)} asked you to verify "${p.title}".`, "/employer/requests");
          if (p.verifierType === "lecturer") notify("university", "Lecturer verification request", `${studentName(p.studentId)} submitted "${p.title}" for ${p.verifierName}.`, "/university/verification");
        },

        reviewProject: (id, decision, review) => {
          const p = get().projects.find((x) => x.id === id);
          if (!p) return;
          set((s) => ({
            projects: s.projects.map((x) =>
              x.id === id
                ? decision === "verified"
                  ? { ...x, status: "verified", feedback: review.comment, verification: { ...review, at: today(), sample: false } }
                  : { ...x, status: "changes_requested", feedback: review.comment, verification: undefined }
                : x,
            ),
          }));
          if (p.studentId === CURRENT_STUDENT_ID)
            notify("student", decision === "verified" ? "Project verified" : "Changes requested", `${review.organisation} ${decision === "verified" ? "verified" : "asked for changes to"} "${p.title}".`, "/student/projects");
        },

        /* ---------- Employer requirements ---------- */
        saveRequirement: (input) => {
          const existing = input.id ? get().requirements.find((r) => r.id === input.id) : undefined;
          const r: IndustryRequirement = existing ? { ...existing, ...input, id: existing.id } : { ...input, id: uid("r"), employerId: CURRENT_EMPLOYER_ID, addedAt: today() };
          set((s) => ({ requirements: existing ? s.requirements.map((x) => (x.id === r.id ? r : x)) : [r, ...s.requirements] }));
          const text = `${EMPLOYER_BY_ID[CURRENT_EMPLOYER_ID].name} ${existing ? "updated" : "added"} a requirement: ${skillName(r.skillId)} at level ${r.level}.`;
          notify("university", "Industry requirement changed", text, "/university/skills");
          notify("ceo", "Employer demand changed", text, "/ceo/skills");
        },
        removeRequirement: (id) => set((s) => ({ requirements: s.requirements.filter((r) => r.id !== id) })),

        /* ---------- CEO risk workflow ---------- */
        assignAlertOwner: (alertId, owner) => {
          set((s) => ({ alertStates: { ...s.alertStates, [alertId]: { ...s.alertStates[alertId], owner, notes: [...s.alertStates[alertId].notes, { at: today(), text: `Action owner assigned: ${owner}.` }] } } }));
          notify("university", "Risk assigned", `${owner} was assigned "${ALERT_BY_ID[alertId]?.title}".`, "/university");
        },
        setAlertStatus: (alertId, status) =>
          set((s) => ({ alertStates: { ...s.alertStates, [alertId]: { ...s.alertStates[alertId], status, notes: [...s.alertStates[alertId].notes, { at: today(), text: `Status changed to ${status.replace("_", " ")}.` }] } } })),
        addAlertNote: (alertId, text) =>
          set((s) => ({ alertStates: { ...s.alertStates, [alertId]: { ...s.alertStates[alertId], notes: [...s.alertStates[alertId].notes, { at: today(), text }] } } })),
        recordIntervention: (alertId, data) => {
          const ivId = addInterventionWithExperiment(data, "ceo", alertId);
          set((s) => ({
            alertStates: {
              ...s.alertStates,
              [alertId]: {
                ...s.alertStates[alertId],
                status: "intervention",
                owner: s.alertStates[alertId].owner ?? data.department,
                interventionId: ivId,
                notes: [...s.alertStates[alertId].notes, { at: today(), text: `Intervention recorded: ${data.title}.` }],
              },
            },
          }));
        },
        completeIntervention: (interventionId, actual, note) => {
          const iv = get().interventions.find((x) => x.id === interventionId);
          if (!iv) return;
          set((s) => ({
            interventions: s.interventions.map((x) => (x.id === interventionId ? { ...x, status: "completed", actual, outcomeNote: note } : x)),
            experiments: s.experiments.map((e) => (e.id === iv.experimentId ? { ...e, status: "completed", actualOutcome: actual, learning: e.learning || note } : e)),
            alertStates: iv.alertId
              ? { ...s.alertStates, [iv.alertId]: { ...s.alertStates[iv.alertId], status: "completed", notes: [...s.alertStates[iv.alertId].notes, { at: today(), text: `Intervention completed. Result: ${actual}.` }] } }
              : s.alertStates,
          }));
          notify("ceo", "Intervention completed", `"${iv.title}": ${actual}.`, "/ceo/risks");
        },

        /* ---------- University ---------- */
        createIntervention: (data) => {
          addInterventionWithExperiment(data, "university");
          notify("ceo", "New programme intervention", `${data.department} started "${data.title}".`, "/ceo");
        },
        saveCollaboration: (input) => {
          const existing = input.id ? get().collaborations.find((c) => c.id === input.id) : undefined;
          const c: CollaborationRecord = existing ? { ...existing, ...input, id: existing.id } : { ...input, id: uid("c") };
          set((s) => ({ collaborations: existing ? s.collaborations.map((x) => (x.id === c.id ? c : x)) : [c, ...s.collaborations] }));
        },

        /* ---------- Living Lab ---------- */
        addInterview: (kind, record) => {
          const r = { ...record, id: uid("iv"), recordedAt: now() };
          if (kind === "graduate") set((s) => ({ graduateInterviews: [r as GraduateInterview, ...s.graduateInterviews] }));
          if (kind === "employer") set((s) => ({ employerInterviews: [r as EmployerInterview, ...s.employerInterviews] }));
          if (kind === "leadership") set((s) => ({ leadershipInterviews: [r as LeadershipInterview, ...s.leadershipInterviews] }));
        },
        deleteInterview: (kind, id) => {
          if (kind === "graduate") set((s) => ({ graduateInterviews: s.graduateInterviews.filter((x) => x.id !== id) }));
          if (kind === "employer") set((s) => ({ employerInterviews: s.employerInterviews.filter((x) => x.id !== id) }));
          if (kind === "leadership") set((s) => ({ leadershipInterviews: s.leadershipInterviews.filter((x) => x.id !== id) }));
          set((s) => ({ insights: s.insights.map((i) => ({ ...i, quotes: i.quotes.filter((q) => q.interviewId !== id) })) }));
        },
        setInterviewConsent: (kind, id, consent) => {
          const key = kind === "graduate" ? "graduateInterviews" : kind === "employer" ? "employerInterviews" : "leadershipInterviews";
          set((s) => ({ [key]: (s[key] as { id: string }[]).map((x) => (x.id === id ? { ...x, consent } : x)) }) as Partial<AppState>);
          // Without consent, quotes from that interview cannot be used.
          if (consent !== "given") set((s) => ({ insights: s.insights.map((i) => ({ ...i, quotes: i.quotes.filter((q) => q.interviewId !== id) })) }));
        },
        saveInsight: (input) => {
          const existing = input.id ? get().insights.find((i) => i.id === input.id) : undefined;
          const i: Insight = existing ? { ...existing, ...input, id: existing.id } : { ...input, id: uid("in"), quotes: [], createdAt: now() };
          set((s) => ({ insights: existing ? s.insights.map((x) => (x.id === i.id ? i : x)) : [i, ...s.insights] }));
        },
        deleteInsight: (id) => set((s) => ({ insights: s.insights.filter((i) => i.id !== id) })),
        addQuote: (insightId, interviewId, text) =>
          set((s) => ({ insights: s.insights.map((i) => (i.id === insightId ? { ...i, quotes: [...i.quotes, { interviewId, text }] } : i)) })),
        removeQuote: (insightId, index) =>
          set((s) => ({ insights: s.insights.map((i) => (i.id === insightId ? { ...i, quotes: i.quotes.filter((_, k) => k !== index) } : i)) })),
        saveExperiment: (input) => {
          const existing = input.id ? get().experiments.find((e) => e.id === input.id) : undefined;
          const e: Experiment = existing ? { ...existing, ...input, id: existing.id } : { ...input, id: uid("ex"), source: "lab", createdAt: now() };
          set((s) => ({ experiments: existing ? s.experiments.map((x) => (x.id === e.id ? e : x)) : [e, ...s.experiments] }));
        },
        deleteExperiment: (id) => set((s) => ({ experiments: s.experiments.filter((e) => e.id !== id), ownIdea: s.ownIdea.experimentId === id ? { ...s.ownIdea, experimentId: undefined } : s.ownIdea })),
        updateDiscovery: (id, patch) => set((s) => ({ discovery: s.discovery.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
        addDiscoveryRow: () => set((s) => ({ discovery: [...s.discovery, { id: uid("d"), perspective: "", spokeTo: "", pain: "", feature: "", proof: "" }] })),
        removeDiscoveryRow: (id) => set((s) => ({ discovery: s.discovery.filter((r) => r.id !== id) })),
        updateChecklist: (id, patch) => set((s) => ({ checklist: s.checklist.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
        setOwnIdea: (patch) => set((s) => ({ ownIdea: { ...s.ownIdea, ...patch } })),

        /* ---------- Showcase feed ---------- */
        toggleShowcaseLike: (projectId) =>
          set((s) => {
            const liked = s.showcase.liked.includes(projectId) ? s.showcase.liked.filter((id: string) => id !== projectId) : [...s.showcase.liked, projectId];
            return { showcase: { ...s.showcase, liked } };
          }),
        toggleShowcaseSave: (projectId) =>
          set((s) => {
            const saved = s.showcase.saved.includes(projectId) ? s.showcase.saved.filter((id: string) => id !== projectId) : [...s.showcase.saved, projectId];
            return { showcase: { ...s.showcase, saved } };
          }),

        /* ---------- Administration ---------- */
        updateUser: (id, patch) => {
          const u = get().users.find((x) => x.id === id);
          // Administrators cannot change their own role or status (prevents self-lockout and self-escalation).
          if (!u || id === CURRENT_ADMIN_ID) return;
          const changes = Object.entries(patch).map(([k, v]) => `${k} → ${v}`).join(", ");
          set((s) => ({
            users: s.users.map((x) => (x.id === id ? { ...x, ...patch } : x)),
            auditLog: [{ id: uid("a"), at: now(), actor: "Siti Rahman (admin)", action: `Updated ${u.name}: ${changes}.` }, ...s.auditLog].slice(0, 100),
          }));
        },
        inviteUser: (input) => {
          const email = input.email.trim().toLowerCase();
          if (get().users.some((x) => x.email.toLowerCase() === email)) return false;
          set((s) => ({
            users: [...s.users, { ...input, email, name: input.name.trim(), organisation: input.organisation.trim(), id: uid("u"), status: "invited", lastActive: "" }],
            auditLog: [{ id: uid("a"), at: now(), actor: "Siti Rahman (admin)", action: `Invited ${input.name.trim()} as ${input.role}.` }, ...s.auditLog].slice(0, 100),
          }));
          return true;
        },
        updateSettings: (patch) => {
          const changes = Object.entries(patch).map(([k, v]) => `${k} = ${v}`).join(", ");
          set((s) => ({
            settings: { ...s.settings, ...patch },
            auditLog: [{ id: uid("a"), at: now(), actor: "Siti Rahman (admin)", action: `Configuration changed: ${changes}.` }, ...s.auditLog].slice(0, 100),
          }));
        },      };
    },
    {
      name: STORAGE_KEY,
      version: 3,
      storage: createJSONStorage(() => (typeof window === "undefined" ? undefined! : window.localStorage)),
      skipHydration: true,
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { hydrated, ...rest } = s;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as Partial<AppState>;
      },
      migrate: () => ({ ...createSeed(), role: null }) as unknown as AppState,
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

export const useHydrated = () => useAppStore((s) => s.hydrated);
