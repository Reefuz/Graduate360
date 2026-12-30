"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, Database, KeyRound, ServerCog, UserCog, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section, StatCard, StatusBadge } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { useAppStore } from "@/lib/store";
import { useQualityChecks } from "@/hooks/use-quality-checks";
import { ROLE_LABEL } from "@/data/personas";
import { STORAGE_KEY } from "@/lib/store";
import { timeAgo } from "@/lib/format";

type BackendState = { kind: "checking" } | { kind: "not_configured" } | { kind: "ready" } | { kind: "error"; detail: string };

/** Asks the server whether the verification backend is configured. The response contains no secrets. */
function useBackendStatus() {
  const [state, setState] = useState<BackendState>({ kind: "checking" });
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then(async (r) => {
        if (cancelled) return;
        if (!r.ok) return setState({ kind: "error", detail: `Health check returned ${r.status}` });
        const body = (await r.json()) as { verificationBackend?: string };
        setState(body.verificationBackend === "configured" ? { kind: "ready" } : { kind: "not_configured" });
      })
      .catch((e: unknown) => !cancelled && setState({ kind: "error", detail: e instanceof Error ? e.message : "Request failed" }));
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

export default function AdminOverview() {
  const users = useAppStore((s) => s.users);
  const audit = useAppStore((s) => s.auditLog);
  const notifications = useAppStore((s) => s.notifications);
  const checks = useQualityChecks();
  const backend = useBackendStatus();
  const [now] = useState(() => Date.now());
  const [storageKb, setStorageKb] = useState<number | null>(null);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    // Reading browser storage after mount; this is an external system, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStorageKb(raw ? Math.round((raw.length * 2) / 1024) : 0);
  }, [notifications, audit]);

  const counts = useMemo(
    () => ({
      active: users.filter((u) => u.status === "active").length,
      invited: users.filter((u) => u.status === "invited").length,
      suspended: users.filter((u) => u.status === "suspended").length,
    }),
    [users],
  );
  const issues = checks.filter((c) => c.status !== "pass");
  const activity = [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  return (
    <div className="grid gap-5">
      <PageHeader eyebrow="Administration" title="Overview and monitoring" description="Platform health, data quality and an audit trail of administrative changes. Accounts shown are fictional." actions={<SampleBadge />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active accounts" value={counts.active} icon={Users} sub={`${users.length} in total`} />
        <StatCard label="Invitations pending" value={counts.invited} icon={UserCog} tone="caution" />
        <StatCard label="Suspended accounts" value={counts.suspended} icon={KeyRound} tone="danger" />
        <StatCard label="Data quality issues" value={issues.length} icon={Database} tone={issues.length ? "caution" : "positive"} sub={`${checks.length} checks run`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Service status" description="Checked live from this browser.">
          <ul className="grid gap-3 text-sm">
            <li className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
              <span className="flex items-start gap-2">
                <ServerCog className="mt-0.5 size-4 text-brand-soft" />
                <span>
                  <span className="block font-medium text-white">Verification API</span>
                  <span className="block text-xs text-muted-foreground">
                    {backend.kind === "checking" && "Checking…"}
                    {backend.kind === "not_configured" && "Supabase is not configured for this deployment, so verification endpoints return 503. The demo runs on browser storage."}
                    {backend.kind === "ready" && "Configured. Endpoints require a signed-in Supabase user and check the role on every request."}
                    {backend.kind === "error" && backend.detail}
                  </span>
                </span>
              </span>
              <StatusBadge
                status={backend.kind === "ready" ? "active" : backend.kind === "not_configured" ? "pending" : backend.kind === "error" ? "rejected" : "draft"}
                label={backend.kind === "ready" ? "Ready" : backend.kind === "not_configured" ? "Not configured" : backend.kind === "error" ? "Error" : "Checking"}
              />
            </li>
            <li className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/4 p-3">
              <span className="flex items-start gap-2">
                <Database className="mt-0.5 size-4 text-brand-soft" />
                <span>
                  <span className="block font-medium text-white">Demo data store</span>
                  <span className="block text-xs text-muted-foreground">Browser localStorage, key <code className="font-mono">{STORAGE_KEY}</code>{storageKb !== null && `, about ${storageKb} KB`}. Not shared between browsers.</span>
                </span>
              </span>
              <StatusBadge status="active" label="Running" />
            </li>
          </ul>
        </Section>

        <Section title="Data quality" description="Rules come from Configuration." action={<Link href="/admin/data" className="text-xs font-medium text-brand-soft hover:underline">All checks</Link>}>
          {issues.length === 0 ? (
            <p className="text-sm text-muted-foreground">All checks pass.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {issues.slice(0, 5).map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3">
                  <span className="text-white/90">{c.title}<span className="block text-xs text-muted-foreground">{c.detail}</span></span>
                  <StatusBadge status={c.status === "fail" ? "rejected" : "pending"} label={c.status === "fail" ? "Fail" : "Warning"} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Audit log" description="Administrative changes made in this browser.">
          {audit.length === 0 ? (
            <p className="text-sm text-muted-foreground">No administrative changes yet. Changes to users and configuration are recorded here.</p>
          ) : (
            <ul className="grid gap-1.5 text-xs">
              {audit.slice(0, 10).map((a) => (
                <li key={a.id} className="flex gap-2"><span className="w-20 shrink-0 font-mono text-muted-foreground">{timeAgo(a.at, now)}</span><span className="text-white/90">{a.action}</span></li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Platform activity" description="Latest notifications across every workspace.">
          <ul className="grid gap-2 text-sm">
            {activity.map((n) => (
              <li key={n.id} className="flex items-start gap-2">
                <Activity className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="text-white/90">{n.title}</span> <span className="text-xs text-muted-foreground">· {ROLE_LABEL[n.role]} · {timeAgo(n.createdAt, now)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
