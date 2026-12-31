"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "The gap", href: "/#gap" },
  { label: "The loop", href: "/#loop" },
  { label: "Ecosystem", href: "/#ecosystem" },
  { label: "Scope", href: "/#scope" },
];

export function LandingNavbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-40 transition-colors duration-300", scrolled ? "border-b border-white/10 bg-black/80 backdrop-blur-md" : "border-b border-transparent")}>
      <div className="px-5 sm:px-8">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 rounded-md outline-offset-4" aria-label="Graduate360 home">
          <LogoMark className="size-7 text-white" />
          <span className="text-[15px] font-semibold tracking-tight text-white">Graduate360</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-[13px] text-neutral-400 transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/ceo" className="hidden h-9 items-center rounded-full px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/10 sm:inline-flex">
            CEO Dashboard
          </Link>
          <Link href="/demo" className="inline-flex h-9 items-center rounded-full bg-white px-4 text-[13px] font-semibold text-black transition-colors hover:bg-neutral-200">
            Enter Living Lab
          </Link>
          <Button variant="ghost" size="icon" className="size-9 rounded-full md:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </Button>
        </div>
      </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 border-white/10 bg-neutral-950 p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="mt-14 flex flex-col px-6">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-white/10 py-4 text-lg text-white">
                {l.label}
              </Link>
            ))}
            <Link href="/ceo" onClick={() => setOpen(false)} className="border-b border-white/10 py-4 text-lg text-white">
              CEO Dashboard
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
