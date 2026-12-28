"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronsUpDown, Menu, RotateCcw, LogOut, Check, FlaskConical } from "lucide-react";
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
import { NAV } from "@/components/layout/nav-config";
import { PERSONAS, ROLE_LABEL } from "@/data/personas";
import { useAppStore, useHydrated } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ROLES, type Role } from "@/types";

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {NAV[role].map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-white/12 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]"
                : "text-muted-foreground hover:bg-white/7 hover:text-white",
            )}
          >
            {active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-electric" />}
            <Icon className={cn("size-[18px] shrink-0", active ? "text-cyan-glow" : "group-hover:text-cyan-glow")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const persona = PERSONAS[role];
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-1.5 pt-1">
        <Logo href="/" />
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-glow">{ROLE_LABEL[role]} demo</p>
        <p className="mt-1 truncate text-sm font-semibold text-white">{persona.name}</p>
        <p className="truncate text-xs text-muted-foreground">{persona.organisation}</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <NavLinks role={role} onNavigate={onNavigate} />
      </div>
      <div className="flex items-start gap-2 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-3 text-[11px] leading-relaxed text-amber-100/90">
        <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-amber-300" aria-hidden />
        Stakeholder prototype. All people, companies and figures are fictional.
      </div>
    </div>
  );
}

function RoleSwitcher({ role }: { role: Role }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="glass flex h-10 items-center gap-2 rounded-2xl px-3 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Switch demo role"
      >
        <span className="grid size-6 place-items-center rounded-lg bg-electric/30 text-[11px] font-bold text-white">
          {PERSONAS[role].initials}
        </span>
        <span className="hidden sm:inline">{ROLE_LABEL[role]}</span>
        <ChevronsUpDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch demo environment</DropdownMenuLabel>
          {ROLES.map((r) => (
            <DropdownMenuItem key={r} onClick={() => router.push(`/${r}/dashboard`)} className="gap-3 py-2">
              <span className="grid size-7 place-items-center rounded-lg bg-white/10 text-[11px] font-bold">
                {PERSONAS[r].initials}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{ROLE_LABEL[r]}</span>
                <span className="truncate text-xs text-muted-foreground">{PERSONAS[r].name}</span>
              </span>
              {r === role && <Check className="size-4 text-cyan-glow" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NotificationBell({ role }: { role: Role }) {
  const router = useRouter();
  const all = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAll = useAppStore((s) => s.markAllNotificationsRead);
  const items = useMemo(() => all.filter((n) => n.role === role).slice(0, 8), [all, role]);
  const unread = items.filter((n) => !n.read).length;
  // Captured once per mount; labels only render inside the (client-only) open menu.
  const [now] = useState(() => Date.now());

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="glass relative grid size-10 place-items-center rounded-2xl text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <Bell className="size-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-electric px-1 text-[10px] font-bold text-white shadow-[0_0_12px_#3b82ff]">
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
              className="text-xs font-medium text-cyan-glow hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
            >
              Mark all read
            </button>
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">You are all caught up.</p>
        ) : (
          items.map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="items-start gap-3 py-2.5"
              onClick={() => {
                markRead(n.id);
                if (n.href) router.push(n.href);
              }}
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-white/20" : "bg-electric")} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-white">{n.title}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{now ? timeAgo(n.createdAt, now) : ""}</span>
                </span>
                <span className="text-xs leading-snug text-muted-foreground">{n.body}</span>
              </span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64 rounded-xl bg-white/10" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-3xl bg-white/10" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-3xl bg-white/10" />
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
  const persona = PERSONAS[role];
  const current = NAV[role].find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));

  // The URL is the source of truth for the active demo role.
  useEffect(() => {
    setRole(role);
  }, [role, setRole]);

  return (
    <div className="relative min-h-dvh">
      <AmbientBackground />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-electric focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop floating sidebar */}
      <aside className="glass glass-strong fixed bottom-4 left-4 top-4 z-30 hidden w-64 rounded-[2rem] lg:block">
        <SidebarBody role={role} />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showCloseButton className="w-72 border-white/10 bg-navy-800/95 p-0 backdrop-blur-xl">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody role={role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 px-4 pt-4 lg:pr-4">
          <div className="glass glass-strong flex h-14 items-center gap-3 rounded-[1.5rem] px-3 sm:px-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{current?.label ?? "Graduate360"}</p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{current?.description}</p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[11px] font-medium text-amber-100 md:inline-flex">
              <FlaskConical className="size-3" /> Prototype data
            </span>
            <NotificationBell role={role} />
            <RoleSwitcher role={role} />
            <DropdownMenu>
              <DropdownMenuTrigger
                className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-electric to-violet-glow text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Account menu"
              >
                {persona.initials}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col">
                    <span className="text-sm font-semibold text-white">{persona.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">{persona.email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => resetDemo()} className="gap-2">
                  <RotateCcw className="size-4" /> Reset demo data
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/login")} className="gap-2">
                  <LogOut className="size-4" /> Exit demo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main" className="px-4 pb-10 pt-6 lg:pr-4">
          {hydrated ? children : <PageSkeleton />}
        </main>
      </div>
    </div>
  );
}
