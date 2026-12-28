"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar, EmptyState, Modal, Pill, SearchInput, Section, Segmented, Select, StatusBadge } from "@/components/dashboard/kit";
import { useAppStore, type AccountKind } from "@/lib/store";
import { CURRENT, universityShort } from "@/lib/selectors";
import { EMPLOYMENT_LABEL } from "@/types";

interface UserRow {
  kind: AccountKind;
  id: string;
  name: string;
  email: string;
  detail: string;
  active: boolean;
  status?: string;
  registeredAt: string;
  isDemo: boolean;
}

export default function UsersPage() {
  const s = useAppStore((st) => st);
  const setActive = useAppStore((st) => st.setAccountActive);
  const [kind, setKind] = useState<AccountKind>("graduate");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | "active" | "inactive">("");
  const [view, setView] = useState<UserRow | null>(null);

  const all = useMemo<UserRow[]>(() => {
    const demo = new Set<string>(Object.values(CURRENT));
    return [
      ...s.graduates.map((g) => ({ kind: "graduate" as const, id: g.id, name: g.name, email: g.email, detail: `${g.programme} · ${universityShort(s, g.universityId)} · ${EMPLOYMENT_LABEL[g.employmentStatus]}`, active: g.active, registeredAt: g.registeredAt, isDemo: demo.has(g.id) })),
      ...s.employers.map((e) => ({ kind: "employer" as const, id: e.id, name: e.name, email: e.email, detail: `${e.industry} · ${e.location} · contact ${e.contactName}`, active: e.active, status: e.status, registeredAt: e.registeredAt, isDemo: demo.has(e.id) })),
      ...s.universities.map((u) => ({ kind: "university" as const, id: u.id, name: u.name, email: u.email, detail: `${u.location} · contact ${u.contactName}`, active: u.active, registeredAt: u.registeredAt, isDemo: demo.has(u.id) })),
      ...s.admins.map((a) => ({ kind: "admin" as const, id: a.id, name: a.name, email: a.email, detail: "Platform administrator", active: a.active, registeredAt: a.registeredAt, isDemo: demo.has(a.id) })),
    ];
  }, [s]);

  const rows = all.filter((r) => r.kind === kind && (!q || `${r.name} ${r.email}`.toLowerCase().includes(q.toLowerCase())) && (!status || (status === "active") === r.active));
  const count = (k: AccountKind) => all.filter((r) => r.kind === k).length;

  const toggle = (r: UserRow, v: boolean) => {
    if (!setActive(r.kind, r.id, v)) return toast.error("Demo accounts used by the four environments cannot be deactivated.");
    toast.success(`${r.name} ${v ? "activated" : "deactivated"}`, {
      description: !v && r.kind === "graduate" ? "Hidden from employer discovery and university analytics." : !v && r.kind === "employer" ? "Their vacancies are hidden from graduates." : undefined,
    });
  };

  return (
    <>
      <PageHeader eyebrow="User management" title="Users" description="All demonstration accounts grouped by role. Deactivating an account hides it across the platform." />
      <Segmented
        className="mb-4"
        value={kind}
        onChange={setKind}
        options={[
          { value: "graduate", label: "Graduates", count: count("graduate") },
          { value: "employer", label: "Employers", count: count("employer") },
          { value: "university", label: "Universities", count: count("university") },
          { value: "admin", label: "Administrators", count: count("admin") },
        ]}
      />
      <Section className="mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-56 flex-1"><SearchInput aria-label="Search users" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select aria-label="Account status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-full sm:w-44">
            <option value="" className="bg-ink-800">All accounts</option>
            <option value="active" className="bg-ink-800">Active</option>
            <option value="inactive" className="bg-ink-800">Deactivated</option>
          </Select>
        </div>
      </Section>
      {rows.length === 0 ? (
        <EmptyState title="No users match" />
      ) : (
        <Section pad="none">
          <ul className="divide-y divide-white/8">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Avatar name={r.name} size={34} />
                <button type="button" onClick={() => setView(r)} className="min-w-0 flex-1 text-left">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white hover:underline">
                    {r.name} {r.isDemo && <Pill tone="sand">Demo account</Pill>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{r.email} · {r.detail}</p>
                </button>
                {r.status && <StatusBadge status={r.status} />}
                <StatusBadge status={r.active ? "active" : "inactive"} label={r.active ? "Active" : "Deactivated"} />
                <Switch aria-label={`${r.active ? "Deactivate" : "Activate"} ${r.name}`} checked={r.active} onCheckedChange={(v) => toggle(r, v)} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Modal open={!!view} onOpenChange={(o) => !o && setView(null)} title={view?.name ?? ""} description={view ? `${view.kind[0].toUpperCase()}${view.kind.slice(1)} account` : undefined}>
        {view && (
          <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Email</dt><dd className="text-white">{view.email}</dd>
            <dt className="text-muted-foreground">Details</dt><dd className="text-white">{view.detail}</dd>
            <dt className="text-muted-foreground">Registered</dt><dd className="text-white">{new Date(view.registeredAt).toLocaleDateString("en-MY")}</dd>
            <dt className="text-muted-foreground">Status</dt><dd className="text-white">{view.active ? "Active" : "Deactivated"}</dd>
            <dt className="text-muted-foreground">Account ID</dt><dd className="font-mono text-xs text-white">{view.id}</dd>
          </dl>
        )}
      </Modal>
    </>
  );
}
