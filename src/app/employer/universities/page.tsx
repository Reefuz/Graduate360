"use client";

import { useMemo, useState } from "react";
import { Handshake, MapPin, GraduationCap, FolderKanban } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Meter, Modal, Pill, Section, StatCard, StatusBadge } from "@/components/dashboard/kit";
import { ProposePartnershipModal, PartnershipList } from "@/components/shared/partnership";
import { useEmployerData } from "@/hooks/use-employer";
import { useAppStore } from "@/lib/store";
import { CURRENT } from "@/lib/selectors";
import { skillName } from "@/data/catalogue";
import { LEVEL_LABEL, type University } from "@/types";

export default function EmployerUniversitiesPage() {
  const { myJobs } = useEmployerData();
  const { universities, graduates, partnerships } = useAppStore((s) => s);
  const [propose, setPropose] = useState<string | null>(null);
  const [details, setDetails] = useState<University | null>(null);
  const mine = partnerships.filter((p) => p.employerId === CURRENT.employerId);
  const incoming = mine.filter((p) => p.status === "proposed" && p.initiatedBy === "university");

  const demanded = useMemo(() => {
    const m = new Map<string, number>();
    myJobs.filter((j) => j.status === "published").forEach((j) => j.requirements.forEach((r) => m.set(r.skillId, Math.max(m.get(r.skillId) ?? 0, r.level))));
    return [...m.entries()].slice(0, 6);
  }, [myJobs]);

  const competency = (uniId: string) => {
    const grads = graduates.filter((g) => g.universityId === uniId && g.active);
    return demanded.map(([id, level]) => {
      const avg = grads.length ? grads.reduce((a, g) => a + (g.skills[id] ?? 0), 0) / grads.length : 0;
      const meet = grads.length ? (grads.filter((g) => (g.skills[id] ?? 0) >= level).length / grads.length) * 100 : 0;
      return { id, level, avg, meet };
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="University collaboration"
        title="Universities and partnerships"
        description="Discover universities, compare their graduates' competencies with what your vacancies require, and propose partnerships."
        actions={<Link href="/employer/opportunities" className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3 text-sm font-medium text-white hover:bg-brand/90"><FolderKanban className="size-4" />Publish an industry project</Link>}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Active partnerships" value={mine.filter((p) => p.status === "active").length} tone="positive" icon={Handshake} />
        <StatCard label="Awaiting your response" value={incoming.length} tone="caution" />
        <StatCard label="Participating universities" value={universities.filter((u) => u.active).length} />
      </div>

      <Section className="mb-5" title="Partnerships" description="Proposals from universities can be accepted or declined here.">
        <PartnershipList items={mine} viewer="employer" />
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        {universities.filter((u) => u.active).map((u) => {
          const grads = graduates.filter((g) => g.universityId === u.id && g.active);
          const rel = mine.filter((p) => p.universityId === u.id);
          return (
            <Section key={u.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">{u.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" />{u.location} · {grads.length} registered graduates · {u.faculties.reduce((a, f) => a + f.programmes.length, 0)} programmes</p>
                </div>
                {rel.length > 0 && <StatusBadge status={rel[0].status} label={rel[0].status === "active" ? "Partner" : undefined} />}
              </div>
              <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Graduates meeting your required level</p>
              <div className="grid gap-2">
                {competency(u.id).map((c) => (
                  <div key={c.id} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-2 text-xs">
                    <span className="truncate text-white/90">{skillName(c.id)} <span className="text-muted-foreground">({c.level})</span></span>
                    <Meter value={c.meet} tone={c.meet >= 50 ? "positive" : c.meet >= 25 ? "brand" : "caution"} />
                    <span className="text-right font-mono text-muted-foreground">{Math.round(c.meet)}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setDetails(u)}><GraduationCap className="size-3.5" />Programmes</Button>
                <Button size="sm" className="bg-brand text-white hover:bg-brand/90" onClick={() => setPropose(u.id)}><Handshake className="size-3.5" />Express interest</Button>
              </div>
            </Section>
          );
        })}
      </div>

      {propose && <ProposePartnershipModal open by="employer" universityId={propose} employerId={CURRENT.employerId} onOpenChange={(o) => !o && setPropose(null)} />}
      <Modal open={!!details} onOpenChange={(o) => !o && setDetails(null)} title={details?.name ?? ""} description="Faculties and academic programmes" wide>
        {details && (
          <div className="grid gap-4 sm:grid-cols-2">
            {details.faculties.map((f) => {
              const grads = graduates.filter((g) => g.universityId === details.id && g.faculty === f.name);
              const top = Object.entries(
                grads.reduce<Record<string, number>>((acc, g) => { Object.entries(g.skills).forEach(([id, l]) => (acc[id] = (acc[id] ?? 0) + l)); return acc; }, {}),
              ).sort((a, b) => b[1] - a[1]).slice(0, 4);
              return (
                <div key={f.name} className="rounded-xl border border-white/10 bg-white/4 p-3">
                  <p className="text-sm font-medium text-white">{f.name}</p>
                  <ul className="mt-1 text-xs text-muted-foreground">{f.programmes.map((p) => <li key={p}>• {p}</li>)}</ul>
                  <p className="mt-2 text-[11px] text-muted-foreground">Strongest graduate competencies</p>
                  <div className="mt-1 flex flex-wrap gap-1">{top.map(([id, sum]) => <Pill key={id}>{skillName(id)} · avg {LEVEL_LABEL[Math.round(sum / Math.max(1, grads.length)) as 1]}</Pill>)}</div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </>
  );
}
