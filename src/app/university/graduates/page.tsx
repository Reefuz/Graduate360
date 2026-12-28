"use client";

import { useMemo, useState } from "react";
import { Contact } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { Avatar, EmptyState, Pill, SearchInput, Section, Select, StatusBadge } from "@/components/dashboard/kit";
import { CandidateModal } from "@/components/shared/candidate-modal";
import { useUniversityData } from "@/hooks/use-university";
import { STATUS_ORDER } from "@/lib/analytics";
import { SKILL_BY_ID } from "@/data/catalogue";
import { EMPLOYMENT_LABEL, type Graduate } from "@/types";
import { cn } from "@/lib/utils";

export default function GraduateDirectoryPage() {
  const { university, graduates } = useUniversityData();
  const [q, setQ] = useState("");
  const [programme, setProgramme] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"name" | "readiness">("readiness");
  const [view, setView] = useState<Graduate | null>(null);

  const programmes = university.faculties.flatMap((f) => f.programmes);
  const years = [...new Set(graduates.map((g) => g.graduationYear))].sort();
  const rows = useMemo(
    () =>
      graduates
        .filter((g) => {
          if (q) {
            const hay = `${g.name} ${g.programme} ${Object.keys(g.skills).map((id) => SKILL_BY_ID[id]?.name).join(" ")}`.toLowerCase();
            if (!hay.includes(q.toLowerCase())) return false;
          }
          return (!programme || g.programme === programme) && (!year || g.graduationYear === Number(year)) && (!status || g.employmentStatus === status);
        })
        .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.readiness - a.readiness)),
    [graduates, q, programme, year, status, sort],
  );

  return (
    <>
      <PageHeader
        eyebrow="Graduate directory"
        title={`${university.shortName} graduates`}
        description="Employability information shared with your university. Private finances and documents are not visible to universities."
      />
      <Section className="mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-56 flex-1"><SearchInput aria-label="Search graduates" placeholder="Name, programme or skill" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select aria-label="Programme" value={programme} onChange={(e) => setProgramme(e.target.value)} className="w-full sm:w-56">
            <option value="" className="bg-ink-800">All programmes</option>
            {programmes.map((p) => <option key={p} className="bg-ink-800">{p}</option>)}
          </Select>
          <Select aria-label="Graduation year" value={year} onChange={(e) => setYear(e.target.value)} className="w-full sm:w-36">
            <option value="" className="bg-ink-800">All years</option>
            {years.map((y) => <option key={y} className="bg-ink-800">{y}</option>)}
          </Select>
          <Select aria-label="Employment status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-48">
            <option value="" className="bg-ink-800">All statuses</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s} className="bg-ink-800">{EMPLOYMENT_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="w-full sm:w-44">
            <option value="readiness" className="bg-ink-800">Highest readiness</option>
            <option value="name" className="bg-ink-800">Name A to Z</option>
          </Select>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{rows.length} graduates</p>
      </Section>

      {rows.length === 0 ? (
        <EmptyState icon={Contact} title="No graduates match" />
      ) : (
        <Section pad="none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[50rem] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-white/8">
                  <th className="px-5 py-3 font-medium">Graduate</th>
                  <th className="px-3 py-3 font-medium">Programme</th>
                  <th className="px-3 py-3 font-medium">Year</th>
                  <th className="px-3 py-3 font-medium">Top skills</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {rows.map((g) => (
                  <tr key={g.id} className="cursor-pointer hover:bg-white/3" onClick={() => setView(g)}>
                    <td className="px-5 py-2.5">
                      <button type="button" className="flex items-center gap-2.5 text-left" onClick={(e) => { e.stopPropagation(); setView(g); }}>
                        <Avatar name={g.name} src={g.avatar} size={30} />
                        <span className="font-medium text-white hover:underline">{g.name}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-white/85">{g.programme}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{g.graduationYear}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex max-w-64 flex-wrap gap-1">
                        {Object.entries(g.skills).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, l]) => <Pill key={id}>{SKILL_BY_ID[id]?.name} {l}</Pill>)}
                      </div>
                    </td>
                    <td className="px-3 py-2.5"><StatusBadge status={g.employmentStatus} label={EMPLOYMENT_LABEL[g.employmentStatus]} /></td>
                    <td className="px-5 py-2.5 text-right">
                      <span className={cn("font-mono font-semibold", g.readiness >= 80 ? "text-positive" : g.readiness >= 65 ? "text-white" : g.readiness >= 50 ? "text-caution" : "text-danger")}>{g.readiness}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <PrototypeNotice className="mt-5">Fictional graduates. Readiness for graduates other than the demo graduate is estimated from profile data.</PrototypeNotice>
      <CandidateModal graduate={view} open={!!view} onOpenChange={(o) => !o && setView(null)} showContact />
    </>
  );
}
