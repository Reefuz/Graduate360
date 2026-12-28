"use client";

import { useState } from "react";
import { UserPlus, FileText, Send, BookOpen, Handshake, ShieldCheck, Target, GraduationCap, UserCog, TrendingUp, type LucideIcon } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { ROLE_LABEL } from "@/data/personas";
import type { ActivityEvent } from "@/types";

const ICON: Record<ActivityEvent["kind"], LucideIcon> = {
  registration: UserPlus,
  vacancy: FileText,
  application: Send,
  programme: BookOpen,
  partnership: Handshake,
  moderation: ShieldCheck,
  skill: Target,
  enrolment: GraduationCap,
  account: UserCog,
  career: TrendingUp,
};

/** System activity feed built from events recorded by every environment. */
export function ActivityFeed({ limit = 12, kind }: { limit?: number; kind?: ActivityEvent["kind"] | "" }) {
  const activity = useAppStore((s) => s.activity);
  const [now] = useState(() => Date.now());
  const items = activity.filter((a) => !kind || a.kind === kind).slice(0, limit);
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No activity recorded.</p>;
  return (
    <ul className="grid gap-1">
      {items.map((a) => {
        const Icon = ICON[a.kind];
        return (
          <li key={a.id} className="flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-white/4">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/6 text-brand-soft"><Icon className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white/90">{a.text}</p>
              <p className="text-[11px] text-muted-foreground">{ROLE_LABEL[a.role]} · {timeAgo(a.at, now)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
