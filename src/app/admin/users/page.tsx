"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { Field, SearchInput, Section, Select, StatusBadge, TextInput } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { CURRENT_ADMIN_ID, useAppStore } from "@/lib/store";
import { ROLE_LABEL } from "@/data/personas";
import { ROLES, type DemoUser, type Role } from "@/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STATUSES: DemoUser["status"][] = ["active", "invited", "suspended"];

export default function AdminUsers() {
  const users = useAppStore((s) => s.users);
  const updateUser = useAppStore((s) => s.updateUser);
  const inviteUser = useAppStore((s) => s.inviteUser);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
  const [form, setForm] = useState({ name: "", email: "", role: "university" as Role, organisation: "" });

  const shown = users.filter(
    (u) => (roleFilter === "all" || u.role === roleFilter) && `${u.name} ${u.email} ${u.organisation}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  const invite = () => {
    if (form.name.trim().length < 2) return toast.error("Enter the person's name.");
    if (!EMAIL.test(form.email.trim())) return toast.error("Enter a valid email address.");
    if (form.organisation.trim().length < 2) return toast.error("Enter the organisation.");
    if (!inviteUser(form)) return toast.error("An account with that email already exists.");
    toast.success(`Invitation recorded for ${form.name.trim()}`, { description: "No email is sent in the prototype." });
    setForm({ name: "", email: "", role: "university", organisation: "" });
  };

  return (
    <div className="grid gap-5">
      <PageHeader eyebrow="Administration" title="User management" description="Invite people, set their role and suspend access. Every change is written to the audit log. Accounts are fictional." actions={<SampleBadge />} />

      <Section title="Invite a user" description="Role decides which workspace and data the person can reach. See Access control.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_12rem_1fr_auto] xl:items-end">
          <Field label="Name" htmlFor="au-n"><TextInput id="au-n" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email" htmlFor="au-e"><TextInput id="au-e" type="email" value={form.email} maxLength={120} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Role" htmlFor="au-r">
            <Select id="au-r" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {ROLES.map((r) => <option key={r} value={r} className="bg-ink-800">{ROLE_LABEL[r]}</option>)}
            </Select>
          </Field>
          <Field label="Organisation" htmlFor="au-o"><TextInput id="au-o" value={form.organisation} maxLength={100} onChange={(e) => setForm({ ...form, organisation: e.target.value })} /></Field>
          <Button className="bg-brand text-white hover:bg-brand/90" onClick={invite}><UserPlus className="size-4" />Invite</Button>
        </div>
      </Section>

      <Section title={`Accounts (${shown.length})`} action={
        <div className="flex flex-wrap gap-2">
          <SearchInput aria-label="Search users" placeholder="Search name, email or organisation" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as "all" | Role)} className="w-48">
            <option value="all" className="bg-ink-800">All roles</option>
            {ROLES.map((r) => <option key={r} value={r} className="bg-ink-800">{ROLE_LABEL[r]}</option>)}
          </Select>
        </div>
      }>
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="px-2 py-2 font-medium">Person</th>
                <th className="px-2 py-2 font-medium">Organisation</th>
                <th className="px-2 py-2 font-medium">Role</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Last active</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const self = u.id === CURRENT_ADMIN_ID;
                return (
                  <tr key={u.id} className="border-b border-white/6 align-middle">
                    <td className="px-2 py-2.5">
                      <p className="font-medium text-white">{u.name}{self && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="px-2 py-2.5 text-white/85">{u.organisation}</td>
                    <td className="px-2 py-2.5">
                      <Select aria-label={`Role for ${u.name}`} value={u.role} disabled={self} onChange={(e) => { updateUser(u.id, { role: e.target.value as Role }); toast.success(`${u.name} is now ${ROLE_LABEL[e.target.value as Role]}`); }} className="h-8 w-44 text-xs">
                        {ROLES.map((r) => <option key={r} value={r} className="bg-ink-800">{ROLE_LABEL[r]}</option>)}
                      </Select>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={u.status} />
                        <Select aria-label={`Status for ${u.name}`} value={u.status} disabled={self} onChange={(e) => { updateUser(u.id, { status: e.target.value as DemoUser["status"] }); toast.success(`${u.name}: ${e.target.value}`); }} className="h-8 w-32 text-xs">
                          {STATUSES.map((st) => <option key={st} value={st} className="bg-ink-800">{st[0].toUpperCase() + st.slice(1)}</option>)}
                        </Select>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-xs text-muted-foreground">{u.lastActive || "Never"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">You cannot change your own role or status. This prevents accidental lock-out and self-escalation.</p>
      </Section>
    </div>
  );
}
