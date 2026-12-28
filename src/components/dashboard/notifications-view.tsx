"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Section, Segmented } from "@/components/dashboard/kit";
import { useAppStore } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

export function NotificationsView({ role }: { role: Role }) {
  const all = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAll = useAppStore((s) => s.markAllNotificationsRead);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [now] = useState(() => Date.now());
  const mine = useMemo(() => all.filter((n) => n.role === role), [all, role]);
  const items = filter === "unread" ? mine.filter((n) => !n.read) : mine;
  const unread = mine.filter((n) => !n.read).length;

  return (
    <>
      <PageHeader
        eyebrow="Notifications"
        title="Your updates"
        description="Notifications are created by actions taken in any of the four environments."
        actions={
          <Button variant="outline" disabled={unread === 0} onClick={() => markAll(role)}>
            Mark all as read
          </Button>
        }
      />
      <Section
        action={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: mine.length },
              { value: "unread", label: "Unread", count: unread },
            ]}
          />
        }
        title={`${unread} unread`}
      >
        {items.length === 0 ? (
          <EmptyState icon={BellOff} title="Nothing here" body="New notifications appear when something changes that affects you." />
        ) : (
          <ul className="divide-y divide-white/8">
            {items.map((n) => (
              <li key={n.id} className="flex items-start gap-3 py-3.5">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-white/20" : "bg-brand-soft")} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-semibold text-white">{n.title}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(n.createdAt, now)}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!n.read && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                  {n.href && (
                    <Link
                      href={n.href}
                      onClick={() => markRead(n.id)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-brand-soft hover:bg-white/6"
                    >
                      Open <ArrowRight className="size-3" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
