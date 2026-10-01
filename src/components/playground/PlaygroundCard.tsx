"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Cube } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { isFilledSlot, type Playground } from "@/lib/playground-types";
import { playgroundScanId } from "@/lib/scan-types";
import ScanLink from "@/components/scan/ScanLink";

export default function PlaygroundCard({ playground, ownerMode = false }: { playground: Playground; ownerMode?: boolean }) {
  const cover = playground.slots.find(isFilledSlot);
  const [now] = useState(() => Date.now());
  const age = now - new Date(playground.createdAt).getTime();
  const isNew = age >= 0 && age < 7 * 86_400_000;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-xl motion-reduce:transform-none">
      <Link href={`/playground/${playground.id}${ownerMode ? "/edit" : ""}`} className="flex flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--bg)]">
        {cover ? <Image src={cover.image.dataUrl} alt={cover.title} fill unoptimized className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#453044] via-[#262030] to-[#78493e] text-[var(--text-muted)]"><Cube size={52} weight="thin" /></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-2.5 py-1.5 text-[10px] text-white"><Cube size={13} />Live playground</span>
        {isNew && <span className="absolute right-4 top-4 rounded-full bg-[var(--accent)] px-2.5 py-1.5 text-[10px] font-medium text-[#14121A]">New · 7 days</span>}
        {ownerMode && <span className="absolute bottom-4 left-4 text-xs text-white">{playground.published ? "Published" : "Draft · only you can see this"}</span>}
      </div>
      <div className="flex flex-1 flex-col p-5"><p className="mb-3 flex items-center gap-2 text-[11px] text-[var(--text-muted)]"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border)]">{playground.ownerName.charAt(0)}</span>{playground.ownerName}</p><h3 className="text-xl font-medium tracking-tight">{playground.name}</h3><p className="mb-5 mt-2 min-h-10 text-[13px] leading-5 text-[var(--text-muted)]">{playground.tagline || "Step inside a collection with a story."}</p><div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-[11px]"><span className="text-[var(--text-muted)]">{playground.slots.filter(isFilledSlot).length}/3 displays</span><span className="flex items-center gap-1.5 font-medium group-hover:text-[var(--accent)]">Enter playground <ArrowUpRight size={14} /></span></div></div>
      </Link>
      {playground.published && <ul className="mx-5 mb-5 border-t border-[var(--border)] pt-3">
        {playground.slots.filter(isFilledSlot).map((slot) => (
          <li key={slot.index} className="flex items-center justify-between gap-3 py-2">
            <Link href={`/playground/${playground.id}/product/${slot.index}`} className="min-w-0 truncate text-xs text-[var(--text-muted)] hover:text-[var(--accent)]" title={`${slot.title} — product details and QR`}>{slot.title}</Link>
            <ScanLink scanId={playgroundScanId(playground.id, slot.index)} title={slot.title} className="shrink-0" />
          </li>
        ))}
      </ul>}
    </article>
  );
}

export function JustAddedPlaygrounds() {
  const [items, setItems] = useState<Playground[] | null>(null);
  const [error, setError] = useState(false);
  const { showToast } = useToast();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/playgrounds?limit=6", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Couldn't load playgrounds.");
        setItems((data.playgrounds as Playground[]).filter((item) => item.published).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 6));
      } catch (failure) {
        if (controller.signal.aborted) return;
        setError(true);
        showToast("error", failure instanceof Error ? failure.message : "Couldn't load playgrounds.");
      }
    }
    void load();
    return () => controller.abort();
  }, [showToast]);
  return <section className="mb-20" aria-labelledby="just-added-title"><div className="mb-8"><p className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">Walk into something new</p><h1 id="just-added-title" className="font-display text-4xl">Just added</h1><p className="mt-3 text-sm text-[var(--text-muted)]">Fresh playgrounds from independent makers. Step inside, explore, and discover their stories.</p></div>{error ? <p role="status" className="text-sm text-[var(--text-muted)]">Playgrounds could not be loaded. Refresh to try again.</p> : items === null ? <p role="status" className="text-sm text-[var(--text-muted)]">Loading playgrounds...</p> : items.length ? <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <PlaygroundCard key={item.id} playground={item} />)}</div> : <p className="rounded-2xl border border-dashed border-[var(--border)] p-8 text-sm text-[var(--text-muted)]">The hall is waiting for its first maker. Published playgrounds will appear here.</p>}</section>;
}
