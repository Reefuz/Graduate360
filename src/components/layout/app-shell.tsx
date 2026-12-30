"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronsUpDown, Menu, RotateCcw, LogOut, Check, LayoutGrid } from "lucide-react";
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
import { LogoMark } from "@/components/layout/logo";
import { NAV, isActive } from "@/components/layout/nav-config";
import { Modal } from "@/components/dashboard/kit";
import { SampleBadge } from "@/components/dashboard/prototype-notice";
import { ENVIRONMENTS, PERSONAS, ROLE_LABEL, personaInitials } from "@/data/personas";
import { useAppStore, useHydrated } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

/** Shared style for the small square and pill controls in the header. */
const control = "flex h-9 items-center rounded-lg border border-white/10 text-white outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-ring";

const environmentOf = (role: Role) => ENVIRONMENTS.find((e) => e.roles.includes(role))!;

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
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
              "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-white/8 font-medium text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white",
            )}
          >
            {active && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-brand" />}
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const persona = PERSONAS[role];
  const env = environmentOf(role);
  return (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex h-14 items-center gap-2.5 border-b border-white/8 px-5" aria-label="Graduate360 home">
        <LogoMark className="size-7" />
        <span className="text-[15px] font-semibold tracking-tight text-white">Graduate360</span>
      </Link>
      <div className="px-5 pb-3 pt-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{env.label}</p>
        <p className="mt-1 text-sm font-semibold text-white">{persona.experience}</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        <NavLinks role={role} onNavigate={onNavigate} />
      </div>
      <div className="border-t border-white/8 px-5 py-4">
        <p className="truncate text-sm text-white">{persona.name}</p>
        <p className="truncate text-xs text-muted-foreground">{persona.organisation}</p>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Prototype. Figures are SAMPLE DATA for a fictional university.</p>
      </div>
    </div>
  );
}

function DemoSwitcher({ role }: { role: Role }) {
  const router = useRouter();
  const setRole = useAppStore((s) => s.setRole);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(control, "gap-2 px-3 text-sm")} aria-label={`Demo switcher. Current workspace: ${ROLE_LABEL[role]}`}>
        <span className="hidden sm:inline">
          <span className="text-muted-foreground">Viewing as </span>
          {ROLE_LABEL[role]}
        </span>
        <span className="sm:hidden">{ROLE_LABEL[role]}</span>
        <ChevronsUpDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {ENVIRONMENTS.map((env, ei) => (
          <DropdownMenuGroup key={env.id}>
            {ei > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-[0.16em]">{env.label}</DropdownMenuLabel>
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
                  <RIcon className="size-4 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium">{PERSONAS[r].experience}</span>
                    <span className="truncate text-xs text-muted-foreground">{PERSONAS[r].name}</span>
                  </span>
                  {r === role && <Check className="size-4 text-brand-soft" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/demo")} className="gap-2">
          <LayoutGrid className="size-4" /> All environments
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
      <DropdownMenuTrigger className={cn(control, "relative w-9 justify-center")} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 font-mono text-[10px] font-semibold leading-4 text-white">{unread}</span>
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
              <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-white/20" : "bg-brand")} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-white">{n.title}</span>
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

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64 rounded-lg bg-white/6" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl bg-white/6" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl bg-white/6" />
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
  const title = current?.label ?? (pathname.endsWith("/notifications") ? "Notifications" : persona.experience);
  const description = current?.description ?? (pathname.endsWith("/notifications") ? "Updates for this workspace" : "");

  useEffect(() => {
    setRole(role);
  }, [role, setRole]);

  return (
    <div className="relative min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-white/8 bg-ink-950 lg:block">
        <SidebarBody role={role} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showCloseButton className="w-64 border-white/8 bg-ink-950 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody role={role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-white/8 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu className="size-5" />
            </Button>
            <p className="min-w-0 flex-1 truncate text-sm" title={description || undefined}>
              <span className="text-muted-foreground">{environmentOf(role).label}</span>
              {persona.experience !== environmentOf(role).label && (
                <>
                  <span className="mx-2 text-white/25">/</span>
                  <span className="text-muted-foreground">{persona.experience}</span>
                </>
              )}
              <span className="mx-2 text-white/25">/</span>
              <span className="font-medium text-white">{title}</span>
            </p>
            <SampleBadge className="hidden md:inline-flex" />
            <NotificationBell role={role} />
            <DemoSwitcher role={role} />
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(control, "w-9 justify-center bg-white/5 text-xs font-semibold")} aria-label="Account menu">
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

        <main id="main" className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
          {hydrated ? children : <PageSkeleton />}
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
