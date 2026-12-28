import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { PrototypeNotice } from "@/components/dashboard/prototype-notice";
import { CENTRAL_INSIGHT } from "@/data/framework";

export function Footer() {
  return (
    <footer className="border-t border-white/10 px-4 py-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">{CENTRAL_INSIGHT}</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">The problem</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-white" href="/#problem">Gaji cukup makan</Link></li>
            <li><Link className="hover:text-white" href="/#evidence">Why employment is not enough</Link></li>
            <li><Link className="hover:text-white" href="/#perspectives">Three perspectives</Link></li>
            <li><Link className="hover:text-white" href="/#loop">Feedback loop</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">The Living Lab</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-white" href="/demo">Demo Access</Link></li>
            <li><Link className="hover:text-white" href="/ceo">CEO Dashboard</Link></li>
            <li><Link className="hover:text-white" href="/student">Skills Passport</Link></li>
            <li><Link className="hover:text-white" href="/employer">Employer Verification</Link></li>
            <li><Link className="hover:text-white" href="/university">Programme Intelligence</Link></li>
            <li><Link className="hover:text-white" href="/lab">Living Lab Experiments</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">© 2026 Lebih Cukup Living Lab. Interactive prototype, not a live service.</p>
        <PrototypeNotice>Made-up numbers are labelled SAMPLE DATA. No pay or profit is promised.</PrototypeNotice>
      </div>
    </footer>
  );
}
