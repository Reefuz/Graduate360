import type { Budget, EmploymentRecord, Level, Requirement, SalaryRecord } from "@/types";

/* ---------------- Skill gap ---------------- */

export interface GapRow {
  skillId: string;
  required: Level;
  current: Level;
  status: "achieved" | "improve" | "missing";
}

/** Skill readiness = Σ min(current, required) ÷ Σ required. */
export function analyseGap(skills: Record<string, Level>, requirements: Requirement[]) {
  const rows: GapRow[] = requirements.map((r) => {
    const current = (skills[r.skillId] ?? 0) as Level;
    return {
      skillId: r.skillId,
      required: r.level,
      current,
      status: current >= r.level ? "achieved" : current > 0 ? "improve" : "missing",
    };
  });
  const req = rows.reduce((a, r) => a + r.required, 0);
  const got = rows.reduce((a, r) => a + Math.min(r.current, r.required), 0);
  return { rows, readiness: req === 0 ? 100 : Math.round((100 * got) / req) };
}

/** Minimal programme shape used by recommendProgrammes. */
interface ProgrammeEntry {
  id: string;
  visible: boolean;
  skills: { skillId: string; level: Level }[];
  costRM: number;
  hours: number;
}

/** Rank programmes by how many proficiency points they close for the given gaps. */
export function recommendProgrammes(gaps: GapRow[], programmes: ProgrammeEntry[], excludeIds: string[] = []) {
  return programmes
    .filter((p) => p.visible && !excludeIds.includes(p.id))
    .map((p) => {
      let closes = 0;
      const covers: string[] = [];
      for (const g of gaps) {
        const taught = p.skills.find((s) => s.skillId === g.skillId);
        if (!taught) continue;
        const gain = Math.max(0, Math.min(taught.level, g.required) - g.current);
        if (gain > 0) {
          closes += gain;
          covers.push(g.skillId);
        }
      }
      return { programme: p, closes, covers };
    })
    .filter((x) => x.closes > 0)
    .sort((a, b) => b.closes - a.closes || a.programme.costRM - b.programme.costRM || a.programme.hours - b.programme.hours);
}

/* ---------------- Finance ---------------- */

/** Calculations use integer sen so RM values never drift from float rounding. */
const toSen = (rm: number) => Math.round((Number.isFinite(rm) ? rm : 0) * 100);
const toRM = (sen: number) => sen / 100;

export function calculateBudget(b: Budget) {
  const expensesSen = [b.rent, b.food, b.transport, b.utilities, b.other].reduce((a, v) => a + toSen(v), 0);
  const disposableSen = toSen(b.income) - expensesSen;
  const savingsSen = disposableSen - toSen(b.savingsCommitment);
  return {
    totalExpenses: toRM(expensesSen),
    disposable: toRM(disposableSen),
    estimatedSavings: toRM(savingsSen),
    expenseRatio: b.income > 0 ? toRM(expensesSen) / b.income : null,
  };
}

/* ---------------- Career ---------------- */

export function monthsBetween(start: string, end?: string, now: Date = new Date()): number {
  const s = new Date(start);
  const e = end ? new Date(end) : now;
  return Math.max(0, (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()));
}

export function totalExperienceMonths(records: EmploymentRecord[], now: Date = new Date()): number {
  return records.reduce((a, r) => a + monthsBetween(r.start, r.end, now), 0);
}

export function formatDuration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m} month${m === 1 ? "" : "s"}`;
  return `${y} yr${y > 1 ? "s" : ""}${m ? ` ${m} mo` : ""}`;
}

export function salarySummary(records: SalaryRecord[]) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const current = sorted.at(-1)?.amount ?? null;
  const previous = sorted.length > 1 ? sorted.at(-2)!.amount : null;
  const growth = current !== null && previous ? ((current - previous) / previous) * 100 : null;
  const first = sorted[0]?.amount ?? null;
  const totalGrowth = current !== null && first ? ((current - first) / first) * 100 : null;
  return { sorted, current, previous, growth, totalGrowth };
}

/**
 * Inflation-adjusted value in base-year RM:
 *   real(y) = nominal(y) ÷ Π (1 + rate(k)/100) for k in (baseYear, y]
 */
export function realValue(nominal: number, year: number, baseYear: number, rates: Record<string, number>): number | null {
  let index = 1;
  for (let y = baseYear + 1; y <= year; y++) {
    const r = rates[String(y)];
    if (r === undefined) return null;
    index *= 1 + r / 100;
  }
  return nominal / index;
}

/* ---------------- CSV ---------------- */

export function toCSV(rows: Record<string, string | number | null | undefined>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export function downloadCSV(filename: string, rows: Record<string, string | number | null | undefined>[]) {
  const note = "# Graduate360 stakeholder prototype. Fictional demonstration data, not official statistics.\n";
  const blob = new Blob([note + toCSV(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
