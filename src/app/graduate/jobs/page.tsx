"use client";

import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { EmptyState, Field, SearchInput, Section, Select } from "@/components/dashboard/kit";
import { JobCard, JobDetailModal } from "@/components/graduate/job-detail";
import { useScoredJobs } from "@/hooks/use-demo";
import { skillName } from "@/data/catalogue";
import { EMPLOYMENT_TYPES, INDUSTRIES, LOCATIONS } from "@/types";

const SALARY_FLOORS = [0, 2500, 3000, 3500, 4000, 4500];

export default function JobsPage() {
  const scored = useScoredJobs();
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [minSalary, setMinSalary] = useState(0);
  const [sort, setSort] = useState<"match" | "salary" | "newest">("match");
  const [openId, setOpenId] = useState<string | null>(null);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = scored.filter(({ job, employer }) => {
      if (term) {
        const hay = [job.title, employer.name, job.department, job.description, ...job.requirements.map((r) => skillName(r.skillId))].join(" ").toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (industry && job.industry !== industry) return false;
      if (location && job.location !== location) return false;
      if (type && job.employmentType !== type) return false;
      if (minSalary && job.salaryMax < minSalary) return false;
      return true;
    });
    if (sort === "salary") return [...list].sort((a, b) => b.job.salaryMax - a.job.salaryMax);
    if (sort === "newest") return [...list].sort((a, b) => b.job.postedAt.localeCompare(a.job.postedAt));
    return list;
  }, [scored, q, industry, location, type, minSalary, sort]);

  const filtered = q || industry || location || type || minSalary;
  const open = openId ? scored.find((s) => s.job.id === openId) ?? null : null;

  return (
    <>
      <PageHeader
        eyebrow="Module 1 · Smart job matching"
        title="Job marketplace"
        description="Every vacancy is scored against your profile: qualification relevance 30%, skills 40%, experience 20%, career interests 10%. Scores update when your profile changes."
      />
      <Section className="mb-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_repeat(5,minmax(0,10rem))]">
          <Field label="Search" htmlFor="q">
            <SearchInput id="q" placeholder="Title, company or skill" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
          <Field label="Industry" htmlFor="ind">
            <Select id="ind" value={industry} onChange={(e) => setIndustry(e.target.value)}>
              <option value="" className="bg-ink-800">All industries</option>
              {INDUSTRIES.map((i) => <option key={i} className="bg-ink-800">{i}</option>)}
            </Select>
          </Field>
          <Field label="Location" htmlFor="loc">
            <Select id="loc" value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="" className="bg-ink-800">All locations</option>
              {LOCATIONS.map((l) => <option key={l} className="bg-ink-800">{l}</option>)}
            </Select>
          </Field>
          <Field label="Employment type" htmlFor="type">
            <Select id="type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="" className="bg-ink-800">All types</option>
              {EMPLOYMENT_TYPES.map((t) => <option key={t} className="bg-ink-800">{t}</option>)}
            </Select>
          </Field>
          <Field label="Salary up to at least" htmlFor="sal">
            <Select id="sal" value={minSalary} onChange={(e) => setMinSalary(Number(e.target.value))}>
              {SALARY_FLOORS.map((s) => <option key={s} value={s} className="bg-ink-800">{s ? `RM ${s.toLocaleString()}+` : "Any salary"}</option>)}
            </Select>
          </Field>
          <Field label="Sort by" htmlFor="sort">
            <Select id="sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="match" className="bg-ink-800">Best match</option>
              <option value="salary" className="bg-ink-800">Highest salary</option>
              <option value="newest" className="bg-ink-800">Newest</option>
            </Select>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{results.length} of {scored.length} vacancies</span>
          {filtered ? (
            <Button variant="ghost" size="sm" onClick={() => { setQ(""); setIndustry(""); setLocation(""); setType(""); setMinSalary(0); }}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </Section>

      {results.length === 0 ? (
        <EmptyState icon={SearchX} title="No vacancies match these filters" body="Try a different location or clear the salary filter." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {results.map((item) => (
            <JobCard key={item.job.id} item={item} onOpen={() => setOpenId(item.job.id)} />
          ))}
        </div>
      )}
      <PrototypeNotice className="mt-6">Vacancies, employers and salaries are fictional prototype data.</PrototypeNotice>
      <JobDetailModal item={open} open={!!open} onOpenChange={(o) => !o && setOpenId(null)} />
    </>
  );
}
