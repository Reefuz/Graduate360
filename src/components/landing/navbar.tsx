"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "The problem", href: "/#problem" },
  { label: "Evidence", href: "/#evidence" },
  { label: "Feedback loop", href: "/#loop" },
  { label: "Modules", href: "/#modules" },
];

export function LandingNavbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4">
      <div className="glass glass-strong mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full pl-4 pr-2 sm:pl-5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/8 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/demo"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-10 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand/90",
            )}
          >
            Enter demo
          </Link>
          <Button variant="ghost" size="icon" className="size-10 rounded-full md:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 border-white/10 bg-ink-800/95 backdrop-blur-xl">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-10 flex flex-col gap-1 px-4">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-base font-medium text-white hover:bg-white/8"
              >
                {l.label}
              </Link>
            ))}
            <Link href="/demo" className={cn(buttonVariants({ size: "lg" }), "mt-4 h-11 rounded-2xl bg-brand text-white")}>
              Enter demo
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
