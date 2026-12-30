"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronsUpDown, Menu, RotateCcw, LogOut, Check, FlaskConical, Megaphone, X, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { AmbientBackground } from "@/components/layout/ambient-background";
import { Logo } from "@/components/layout/logo";
import { NAV, isActive } from "@/components/layout/nav-config";
import { Modal } from "@/components/dashboard/kit";
import { ENVIRONMENTS, PERSONAS, ROLE_LABEL, personaInitials } from "@/data/personas";
import { NON_NEGOTIABLES } from "@/data/framework";
import { useAppStore, useHydrated } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  const unread = useAppStore((s) => s.notifications.filter((n) => n.role === role && !n.read).length);
  return (
    <nav aria-label="Primary" className="flex flex-col gap-0.5">
      {NAV[role].map((item) => {
        const active = isActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/6 hover:text-white",
            )}
          >
            {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-sand" />}
            <Icon className={cn("size-[17px] shrink-0", active ? "text-sand" : "")} />
            <span className="flex-1 truncate">{item.label}</span>
            {item.href.endsWith("/notifications") && unread > 0 && (
              <span className="rounded-full bg-brand px-1.5 font-mono text-[10px] font-semibold text-white">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const persona = PERSONAS[role];
  const Icon = persona.icon;
  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="px-1.5 pt-1">
        <Logo href="/" />
      </div>
      <div className="rounded-2xl border border-sand/20 bg-sand/[0.06] p-3">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sand">
          <Icon className="size-3.5" /> {persona.experience}
        </p>
        <p className="mt-1.5 truncate text-sm font-semibold text-white">{persona.name}</p>
        <p className="truncate text-xs text-muted-foreground">{persona.organisation}</p>
      </div>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <NavLinks role={role} onNavigate={onNavigate} />
      </div>
      <div className="flex items-start gap-2 rounded-2xl border border-white/10 bg-white/4 p-3 text-[11px] leading-relaxed text-muted-foreground">
        <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-sand" aria-hidden />
        Interactive prototype. Made-up numbers are labelled SAMPLE DATA. No real accounts, data or verification.
      </div>
    </div>
  );
}

function DemoSwitcher({ role }: { role: Role }) {
  const router = useRouter();
  const setRole = useAppStore((s) => s.setRole);
  const Icon = PERSONAS[role].icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="glass flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Demo switcher. Current workspace: ${ROLE_LABEL[role]}`}
      >
        <Icon className="size-4 text-sand" />
        <span className="hidden sm:inline">
          <span className="text-muted-foreground">Viewing as </span>
          {ROLE_LABEL[role]}
        </span>
        <ChevronsUpDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {ENVIRONMENTS.map((env, ei) => (
        <DropdownMenuGroup key={env.id}>
          {ei > 0 && <DropdownMenuSeparator />}
          <DropdownMenuLabel>{env.label} environment</DropdownMenuLabel>
          {env.roles.map((r) => {
            const RIcon = PERSONAS[r].icon;
            return (
              <DropdownMenuItem
                key={r}
                onClick={() => {
                  setRole(r);
                  router.push(`/${r}`);
                }}
                className="gap-3 py-2"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-white/8">
                  <RIcon className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium">{PERSONAS[r].experience}</span>
                  <span className="truncate text-xs text-muted-foreground">{PERSONAS[r].name}</span>
                </span>
                {r === role && <Check className="size-4 text-sand" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/demo")} className="gap-2">
          <LayoutGrid className="size-4" /> Demo Access page
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationBell({ role }: { role: Role }) {
  const router = useRouter();
  const all = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAll = useAppStore((s) => s.markAllNotificationsRead);
  const items = useMemo(() => all.filter((n) => n.role === role), [all, role]);
  const unread = items.filter((n) => !n.read).length;
  const [now] = useState(() => Date.now());

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="glass relative grid size-10 place-items-center rounded-xl text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand px-1 font-mono text-[10px] font-semibold text-white">
            {unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] max-w-[calc(100vw-2rem)]">
        <DropdownMenuGroup>
          <div className="flex items-center justify-between px-2 py-1.5">
            <DropdownMenuLabel className="p-0 text-sm text-white">Notifications</DropdownMenuLabel>
            <button
              type="button"
              onClick={() => markAll(role)}
              disabled={unread === 0}
              className="text-xs font-medium text-brand-soft hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
            >
              Mark all read
            </button>
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">You are all caught up.</p>
        ) : (
          items.slice(0, 6).map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="items-start gap-3 py-2.5"
              onClick={() => {
                markRead(n.id);
                if (n.href) router.push(n.href);
              }}
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-white/20" : "bg-brand-soft")} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">{n.title}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(n.createdAt, now)}</span>
                </span>
                <span className="text-xs leading-snug text-muted-foreground">{n.body}</span>
              </span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(`/${role}/notifications`)} className="justify-center text-xs text-brand-soft">
          View all notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RulesBar() {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div className="glass mb-5 flex items-start gap-3 rounded-2xl px-4 py-2.5 text-xs">
      <Megaphone className="mt-0.5 size-4 shrink-0 text-sand" />
      <p className="min-w-0 flex-1 leading-relaxed text-muted-foreground">
        <span className="font-semibold text-white">Two non-negotiable rules. </span>
        {NON_NEGOTIABLES.map((r, i) => (
          <span key={r}>
            <span className="font-mono text-sand">{i + 1}.</span> {r}{" "}
          </span>
        ))}
      </p>
      <button type="button" onClick={() => setHidden(true)} aria-label="Hide rules" className="text-muted-foreground hover:text-white">
        <X className="size-4" />
      </button>
    </div>
  );
}
function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64 rounded-xl bg-white/8" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-3xl bg-white/8" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-3xl bg-white/8" />
    </div>
  );
}

export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const setRole = useAppStore((s) => s.setRole);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const persona = PERSONAS[role];
  const current = NAV[role].find((n) => isActive(n, pathname));

  useEffect(() => {
    setRole(role);
  }, [role, setRole]);

  return (
    <div className="relative min-h-dvh">
      <AmbientBackground />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <aside className="glass glass-strong fixed bottom-4 left-4 top-4 z-30 hidden w-64 rounded-[1.75rem] lg:block">
        <SidebarBody role={role} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showCloseButton className="w-72 border-white/10 bg-ink-800/95 p-0 backdrop-blur-xl">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody role={role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 px-4 pt-4 lg:pr-4">
          <div className="glass glass-strong flex h-14 items-center gap-2 rounded-[1.25rem] px-3 sm:gap-3 sm:px-4">
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{current?.label ?? "Graduate360"}</p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{current?.description}</p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-sand/25 bg-sand/10 px-2.5 py-1 text-[11px] font-medium text-sand xl:inline-flex">
              <FlaskConical className="size-3" /> Prototype data
            </span>
            <NotificationBell role={role} />
            <DemoSwitcher role={role} />
            <DropdownMenu>
              <DropdownMenuTrigger
                className="grid size-10 place-items-center rounded-xl bg-white/10 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Account menu"
              >
                {personaInitials(persona.name)}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col">
                    <span className="text-sm font-semibold text-white">{persona.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">{persona.email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setConfirmReset(true)} className="gap-2">
                  <RotateCcw className="size-4" /> Reset demo data
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/demo")} className="gap-2">
                  <LogOut className="size-4" /> Exit to Demo Access
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main" className="px-4 pb-12 pt-6 lg:pr-4">
          {hydrated ? (
            <>
              <RulesBar />
              {children}
            </>
          ) : (
            <PageSkeleton />
          )}
        </main>
      </div>

      <Modal
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="This restores the original sample dataset for every workspace. Projects, verifications, requirements, alert actions, interventions, interviews, experiments, the discovery table, the checklist, user changes and configuration entered in this browser will be removed."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            className="bg-brand text-white hover:bg-brand/90"
            onClick={() => {
              resetDemo();
              setConfirmReset(false);
              toast.success("Demo data reset to the original sample dataset.");
            }}
          >
            <RotateCcw className="size-4" /> Reset data
          </Button>
        </div>
      </Modal>
    </div>
  );
}
