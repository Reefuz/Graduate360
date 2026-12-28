import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { Logo } from "@/components/layout/logo";
import { RoleCards } from "@/components/demo/role-cards";

export const metadata: Metadata = { title: "Demo Access" };

export default function DemoAccessPage() {
  return (
    <div className="relative min-h-dvh px-4 py-8 sm:py-12">
      <AmbientBackground />
      <div className="mx-auto max-w-5xl">
        <div className="mb-10 flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </div>

        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-sand">Demo Access</p>
          <h1 className="font-display text-balance text-4xl text-white sm:text-5xl">Choose an environment to explore</h1>
          <p className="mt-3 text-muted-foreground">
            No registration needed. All four environments share one dataset, so what you change as one role appears in the
            others. Switch roles any time from the top bar.
          </p>
        </div>

        <RoleCards />

        <p className="mx-auto mt-8 flex max-w-xl items-start justify-center gap-2 text-center text-xs text-muted-foreground">
          <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-sand" />
          All people, companies and figures are fictional. Changes are stored in this browser only and can be reset from the
          account menu.
        </p>
      </div>
    </div>
  );
}
