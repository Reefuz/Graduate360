import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { Section } from "@/components/dashboard/kit";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Access control" };

type Grant = "full" | "own" | "read" | "none";
const COLUMNS = ["CEO", "Programme Intelligence", "Living Lab", "Graduate", "Employer", "Administration"] as const;

/** Intended permissions per workspace. The demo shows them; the verification API enforces its part. */
const MATRIX: { capability: string; grants: Grant[]; note?: string }[] = [
  { capability: "Programme outcome dashboards", grants: ["read", "read", "read", "none", "none", "none"], note: "Aggregates only. No individual graduate rows." },
  { capability: "Early warnings and action owners", grants: ["full", "own", "read", "none", "none", "none"], note: "Programme staff act on alerts assigned to them." },
  { capability: "Interventions and results", grants: ["full", "full", "read", "none", "none", "none"] },
  { capability: "Graduate skills record", grants: ["none", "own", "none", "own", "read", "none"], note: "Employers see a record only if the graduate opted in to sharing. Universities see their own graduates." },
  { capability: "Verify project evidence", grants: ["none", "own", "none", "none", "own", "none"], note: "Only the verifier the graduate named." },
  { capability: "Industry skill requirements", grants: ["read", "read", "read", "none", "own", "none"] },
  { capability: "Interview records", grants: ["none", "none", "full", "none", "none", "none"], note: "Quotes leave the Living Lab only with recorded consent." },
  { capability: "User accounts and roles", grants: ["none", "none", "none", "none", "none", "full"], note: "Administrators cannot change their own role or status." },
  { capability: "Configuration and data governance", grants: ["none", "none", "none", "none", "none", "full"] },
];

const GRANT_LABEL: Record<Grant, string> = { full: "Full", own: "Own scope", read: "Read", none: "—" };
const GRANT_TONE: Record<Grant, string> = {
  full: "border-positive/30 bg-positive/12 text-positive",
  own: "border-brand-soft/30 bg-brand/15 text-brand-soft",
  read: "border-white/15 bg-white/6 text-white/85",
  none: "border-transparent text-muted-foreground",
};

const API = [
  { endpoint: "POST /api/verify/artifact", who: "Signed-in graduate, for themselves only" },
  { endpoint: "POST /api/verify/webhook/third-party", who: "Authorised issuer with a per-issuer HMAC secret" },
  { endpoint: "GET /api/verified-skills", who: "Signed-in graduate, own records only" },
  { endpoint: "GET /api/matching", who: "Graduate (self), university (own graduates), employer (active and discoverable graduates), admin" },
  { endpoint: "GET /api/readiness", who: "Graduate (self), university (own graduates), admin. Not employers." },
  { endpoint: "GET /api/reports/csv", who: "University (own only), admin (must name the university)" },
];

export default function AccessControl() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        eyebrow="Administration"
        title="Access control"
        description="Least privilege by default: each workspace sees only what its job needs, and individual graduate data never appears on leadership dashboards."
      />

      <Section title="Workspace permissions" description="Intended permissions. In this browser demo the role switcher is open so the walkthrough can show every view; it is not a security boundary.">
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-white/10">
                <th className="px-2 py-2 font-medium">Capability</th>
                {COLUMNS.map((c) => <th key={c} className="px-2 py-2 font-medium">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row) => (
                <tr key={row.capability} className="border-b border-white/6 align-top">
                  <td className="px-2 py-2.5">
                    <p className="font-medium text-white">{row.capability}</p>
                    {row.note && <p className="text-xs text-muted-foreground">{row.note}</p>}
                  </td>
                  {row.grants.map((g, i) => (
                    <td key={COLUMNS[i]} className="px-2 py-2.5">
                      <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium", GRANT_TONE[g])}>{GRANT_LABEL[g]}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Enforced by the verification API" description="These rules run on the server. Identity comes from a Supabase bearer token, never from the request body.">
        <ul className="grid gap-2 text-sm">
          {API.map((a) => (
            <li key={a.endpoint} className="grid gap-1 rounded-xl border border-white/10 bg-white/4 p-3 sm:grid-cols-[20rem_1fr]">
              <code className="font-mono text-xs text-brand-soft">{a.endpoint}</code>
              <span className="text-white/85">{a.who}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          The service-role key stays on the server. Row-level security in the database schema is a second layer behind these checks. Graduates cannot set their own verified level: it comes only from an AI artefact audit or a signed third-party attestation.
        </p>
      </Section>
    </div>
  );
}
