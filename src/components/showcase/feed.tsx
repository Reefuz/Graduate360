"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Heart, Play, Share2, BadgeCheck, FileText } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { ProvenanceBadge } from "@/components/dashboard/prototype-notice";
import { useAppStore } from "@/lib/store";
import { PROGRAMME_BY_ID, skillName } from "@/data/institution";
import { resolveVideo } from "@/lib/video";
import { cn } from "@/lib/utils";
import type { Project, Student } from "@/types";

export interface FeedItem {
  project: Project;
  student: Student;
}

/** Build the feed: shared students' projects that have a video or evidence link, newest first. */
export function useFeed(): FeedItem[] {
  const { students, projects } = useAppStore(useShallow((s) => ({ students: s.students, projects: s.projects })));
  return useMemo(() => {
    const shared = new Map(students.filter((s) => s.shareWithEmployers).map((s) => [s.id, s]));
    return projects
      .filter((p) => shared.has(p.studentId) && (p.videoUrl || p.evidenceUrl))
      .map((p) => ({ project: p, student: shared.get(p.studentId)! }))
      .sort((a, b) => b.project.dateCompleted.localeCompare(a.project.dateCompleted));
  }, [students, projects]);
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-MY", { month: "short", year: "numeric" });

function SideButton({ active, count, label, onClick, children }: { active?: boolean; count?: number; label: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={active} className="flex flex-col items-center gap-1 text-white">
      <span className={cn("grid size-12 place-items-center rounded-full border backdrop-blur transition-colors", active ? "border-brand bg-brand/20 text-brand-soft" : "border-white/20 bg-black/40 hover:bg-black/60")}>
        {children}
      </span>
      {count !== undefined && <span className="text-xs font-medium tabular-nums">{count}</span>}
    </button>
  );
}

function Media({ project, active }: { project: Project; active: boolean }) {
  const v = resolveVideo(project.videoUrl || project.evidenceUrl);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (active) el.play().catch(() => {});
    else {
      el.pause();
      el.currentTime = 0;
    }
  }, [active]);

  if (v.kind === "file") {
    return (
      <>
        {/* Fallback behind the video so the card is never blank while it loads. */}
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_30%_20%,#1b2538,#0a0a0b)]" />
        <video ref={ref} src={v.src} className="absolute inset-0 size-full object-cover" muted loop playsInline preload="metadata" />
      </>
    );
  }
  if ((v.kind === "youtube" || v.kind === "vimeo") && active) {
    return <iframe src={v.src} title={project.title} className="absolute inset-0 size-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  }
  // Poster for link-only items, inactive embeds, or no media.
  const Icon = v.kind === "link" || v.kind === "none" ? FileText : Play;
  return (
    <a href={v.href || undefined} target="_blank" rel="noopener noreferrer" className="absolute inset-0 grid place-items-center bg-ink-800">
      <span className="grid size-16 place-items-center rounded-full border border-white/25 bg-black/40 text-white"><Icon className="size-7" /></span>
    </a>
  );
}

function Card({ item, active }: { item: FeedItem; active: boolean }) {
  const { project, student } = item;
  const liked = useAppStore((s) => s.showcase.liked.includes(project.id));
  const saved = useAppStore((s) => s.showcase.saved.includes(project.id));
  const toggleLike = useAppStore((s) => s.toggleShowcaseLike);
  const toggleSave = useAppStore((s) => s.toggleShowcaseSave);
  const v = resolveVideo(project.videoUrl || project.evidenceUrl);
  const verified = project.status === "verified";

  const share = useCallback(async () => {
    const url = `${window.location.origin}/employer/candidates#${student.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Candidate link copied");
    } catch {
      toast.message("Candidate link", { description: url });
    }
  }, [student.id]);

  return (
    <section className="relative h-[calc(100dvh-3.5rem)] w-full snap-start snap-always overflow-hidden" aria-label={`${student.name}: ${project.title}`}>
      <Media project={project} active={active} />
      {/* readability gradient */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />

      {/* right rail */}
      <div className="absolute bottom-6 right-4 z-10 flex flex-col items-center gap-4">
        <SideButton active={liked} count={(project.id.length % 7) + 3 + (liked ? 1 : 0)} label={liked ? "Remove like" : "Like"} onClick={() => toggleLike(project.id)}>
          <Heart className={cn("size-5", liked && "fill-current")} />
        </SideButton>
        <SideButton active={saved} label={saved ? "Remove from saved" : "Save"} onClick={() => toggleSave(project.id)}>
          <Bookmark className={cn("size-5", saved && "fill-current")} />
        </SideButton>
        <SideButton label="Copy candidate link" onClick={share}>
          <Share2 className="size-5" />
        </SideButton>
        {(v.kind === "link" || v.kind === "file") && v.href && (
          <a href={v.href} target="_blank" rel="noopener noreferrer" aria-label="Open evidence" className="flex flex-col items-center gap-1 text-white">
            <span className="grid size-12 place-items-center rounded-full border border-white/20 bg-black/40 backdrop-blur hover:bg-black/60"><ExternalLink className="size-5" /></span>
          </a>
        )}
      </div>

      {/* bottom-left details */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-6 pr-20">
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <ProvenanceBadge kind="demo" />
            {verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-positive/40 px-2 py-0.5 text-[11px] font-medium text-positive"><BadgeCheck className="size-3" />{project.verification?.sample ? "Sample verified" : "Verified"}</span>
            ) : project.evidenceUrl ? (
              <span className="rounded-full border border-white/25 px-2 py-0.5 text-[11px] text-white/80">Evidenced</span>
            ) : null}
          </div>
          <Link href={`/employer/candidates#${student.id}`} className="text-sm font-semibold text-white hover:underline">{student.name}</Link>
          <p className="text-xs text-white/70">{PROGRAMME_BY_ID[student.programmeId]?.name} · {fmt(project.dateCompleted)}</p>
          <h2 className="mt-2 text-balance text-xl font-semibold leading-snug text-white">{project.title}</h2>
          <p className="mt-1 line-clamp-2 max-w-xl text-sm text-white/85">{project.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.skills.map((s) => (
              <span key={s} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white backdrop-blur">{skillName(s)}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ShowcaseFeed({ items }: { items: FeedItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(items[0]?.project.id ?? null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActiveId((e.target as HTMLElement).dataset.id ?? null);
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll("[data-id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  const step = useCallback((dir: 1 | -1) => {
    const root = containerRef.current;
    if (!root) return;
    root.scrollBy({ top: dir * root.clientHeight, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); step(1); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); step(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  if (items.length === 0) {
    return (
      <div className="grid h-[calc(100dvh-7rem)] place-items-center text-center">
        <div>
          <p className="text-lg font-medium text-white">Nothing to show yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Projects with a video or evidence link, from graduates who share their profile, appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-[calc(100dvh-3.5rem)] snap-y snap-mandatory rounded-2xl overflow-y-scroll overscroll-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" tabIndex={0} aria-roledescription="carousel">
      {items.map((item) => (
        <div key={item.project.id} data-id={item.project.id}>
          <Card item={item} active={activeId === item.project.id} />
        </div>
      ))}
    </div>
  );
}
