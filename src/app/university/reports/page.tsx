"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Field, Section, Select } from "@/components/dashboard/kit";
import { useUniversityData } from "@/hooks/use-university";
import { downloadCSV } from "@/lib/calculations";
import { employerName } from "@/lib/selectors";
import { EDUCATION_LABEL, EMPLOYMENT_LABEL, OPPORTUNITY_LABEL } from "@/types";
import { SKILL_BY_ID } from "@/data/catalogue";

type Row = Record<string, string | number | null>;

export default function ReportsPage() {
  const d = useUniversityData();
  const { university, graduates, gaps, demand, partnerships, opportunities, opportunityApplications, employers } = d;
  const [faculty, setFaculty] = useState("");
  const [year, setYear] = useState("");
  const years = [...new Set(graduates.map((g) => g.graduationYear))].sort();
  const scope = useMemo(() => graduates.filter((g) => (!faculty || g.faculty === faculty) && (!year || g.graduationYear === Number(year))), [graduates, faculty, year]);
  const scopeIds = new Set(scope.map((g) => g.id));

  const reports: { id: string; title: string; description: string; rows: () => Row[]; usesFilters: boolean }[] = [
    {
      id: "employment",
      title: "Graduate employment information",
      description: "One row per graduate with programme, status, role and salary.",
      usesFilters: true,
      rows: () =>
        scope.map((g) => ({
          graduate: g.name,
          faculty: g.faculty,
          programme: g.programme,
          qualification: EDUCATION_LABEL[g.level],
          graduation_year: g.graduationYear,
          employment_status: EMPLOYMENT_LABEL[g.employmentStatus],
          current_role: g.currentTitle ?? "",
          current_employer: g.currentEmployer ?? "",
          monthly_salary_rm: g.currentSalary,
        })),
    },
    {
      id: "skill-gaps",
      title: "Skill gap statistics",
      description: "Industry expectation against graduate competency for each demanded skill.",
      usesFilters: true,
      rows: () =>
        d.gaps.length
          ? (scope.length === graduates.length ? gaps : gaps.map((g) => {
              const lv: number[] = scope.map((x) => x.skills[g.skillId] ?? 0);
              const req = Math.round(g.avgRequired);
              return { ...g, avgGraduate: lv.reduce((a, b) => a + b, 0) / Math.max(1, lv.length), meetingPct: (lv.filter((l) => l >= req).length / Math.max(1, lv.length)) * 100, missingPct: (lv.filter((l) => l === 0).length / Math.max(1, lv.length)) * 100 };
            })).map((g) => ({
              skill: g.name,
              type: g.type,
              demand: g.demand,
              postings: g.postings,
              avg_required_level: g.avgRequired.toFixed(2),
              avg_graduate_level: g.avgGraduate.toFixed(2),
              graduates_meeting_level_pct: Math.round(g.meetingPct),
              graduates_missing_skill_pct: Math.round(g.missingPct),
            }))
          : [],
    },
    {
      id: "readiness",
      title: "Graduate readiness",
      description: "Readiness score and skill count per graduate.",
      usesFilters: true,
      rows: () => scope.map((g) => ({ graduate: g.name, programme: g.programme, graduation_year: g.graduationYear, readiness_score: g.readiness, skills_listed: Object.keys(g.skills).length, experience_months: g.experienceMonths, top_skill: SKILL_BY_ID[Object.entries(g.skills).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ""]?.name ?? "" })),
    },
    {
      id: "demand",
      title: "Industry demand",
      description: "Postings requiring each skill, by industry.",
      usesFilters: false,
      rows: () => demand.map((x) => ({ skill: x.name, demand: x.demand, postings: x.postings, avg_required_level: x.avgRequired.toFixed(2), industries: Object.entries(x.industries).map(([i, n]) => `${i}: ${n}`).join("; ") })),
    },
    {
      id: "collaboration",
      title: "Collaboration information",
      description: "Partnerships and graduate participation in industry opportunities.",
      usesFilters: true,
      rows: () => [
        ...partnerships.filter((p) => p.universityId === university.id).map((p) => ({ record: "Partnership", employer: employerName(d, p.employerId), type: p.type, status: p.status, initiated_by: p.initiatedBy, date: p.createdAt, graduates_applied: "" as string | number })),
        ...opportunities.map((o) => ({ record: "Opportunity", employer: employerName({ employers }, o.employerId), type: OPPORTUNITY_LABEL[o.type], status: o.status, initiated_by: "employer", date: o.createdAt, graduates_applied: opportunityApplications.filter((a) => a.opportunityId === o.id && scopeIds.has(a.graduateId)).length })),
      ],
    },
  ];

  return (
    <>
      <PageHeader eyebrow="University reports" title="Reports" description="Download CSV reports built from the live demonstration dataset. Filters apply to graduate-based reports." />
      <Section className="mb-5" title="Filters">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Faculty" htmlFor="rf">
            <Select id="rf" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
              <option value="" className="bg-ink-800">All faculties</option>
              {university.faculties.map((f) => <option key={f.name} className="bg-ink-800">{f.name}</option>)}
            </Select>
          </Field>
          <Field label="Graduation year" htmlFor="ry">
            <Select id="ry" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="" className="bg-ink-800">All years</option>
              {years.map((y) => <option key={y} className="bg-ink-800">{y}</option>)}
            </Select>
          </Field>
          <div className="flex items-end text-xs text-muted-foreground">{scope.length} graduates in scope</div>
        </div>
      </Section>
      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((r) => {
          const count = r.rows().length;
          return (
            <Section key={r.id}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-soft"><FileSpreadsheet className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{r.title}</p>
                  <p className="text-sm text-muted-foreground">{r.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{count} rows{r.usesFilters ? " · uses filters" : ""}</p>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  variant="outline"
                  disabled={count === 0}
                  onClick={() => {
                    downloadCSV(`graduate360-${university.shortName.toLowerCase()}-${r.id}-${new Date().toISOString().slice(0, 10)}.csv`, r.rows());
                    toast.success(`${r.title} downloaded`, { description: "Labelled as fictional prototype data." });
                  }}
                >
                  <Download className="size-4" /> Download CSV
                </Button>
              </div>
            </Section>
          );
        })}
      </div>
      <PrototypeNotice className="mt-5">Every CSV starts with a note that the data is fictional prototype data, not official statistics.</PrototypeNotice>
    </>
  );
}
