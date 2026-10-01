"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preparePlaygroundScanPublication } from "@/lib/scan-publish-client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { useSession } from "@/lib/auth";
import { isFilledSlot, type Playground, type PlaygroundSlot } from "@/lib/playground-types";
import { useToast } from "@/components/ui/ToastProvider";
import SlotDrawer from "./SlotDrawer";
import InfoPanel from "./InfoPanel";
import { playgroundScanId } from "@/lib/scan-types";

const PlaygroundHall = dynamic(() => import("./PlaygroundHall"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">Opening the hall...</div>,
});

type Props = { id: string; ownerMode?: boolean };

export default function PlaygroundExperience({ id, ownerMode = false }: Props) {
  const user = useSession();
  const { showToast } = useToast();
  const [playground, setPlayground] = useState<Playground | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<0 | 1 | 2 | null>(null);
  const [inspected, setInspected] = useState<0 | 1 | 2 | null>(null);
  const [preview, setPreview] = useState<PlaygroundSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [preparingAR, setPreparingAR] = useState("");
  const publishing = useRef<AbortController | null>(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => () => publishing.current?.abort(), []);
  const email = ownerMode && user?.role === "seller" ? user.email : null;
  const canEdit = ownerMode && user?.role === "seller" && user.status !== "canceled" && playground?.ownerEmail.toLowerCase() === user.email.toLowerCase();

  useEffect(() => {
    if (ownerMode && !email) return;
    const controller = new AbortController();
    async function load() {
      try {
        const query = ownerMode ? `?ownerEmail=${encodeURIComponent(email!)}` : "";
        const response = await fetch(`/api/playgrounds/${encodeURIComponent(id)}${query}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Couldn't open this playground.");
        setPlayground(data.playground);
      } catch (failure) {
        if (controller.signal.aborted) return;
        const message = failure instanceof Error ? failure.message : "Couldn't open this playground.";
        setError(message);
        showToast("error", message);
      }
    }
    void load();
    return () => controller.abort();
  }, [id, ownerMode, email, showToast]);

  const closeDrawer = useCallback(() => { setSelected(null); setPreview(null); }, []);
  const onMove = useCallback(() => setMoved(true), []);
  const selectSlot = useCallback((index: 0 | 1 | 2) => {
    if (publishing.current) return;
    if (canEdit) { setSelected(index); setPreview(null); }
    else setInspected(index);
  }, [canEdit]);

  async function update(patch: Partial<Pick<Playground, "slots" | "published">>, success: string) {
    if (publishing.current) return false;
    if (!canEdit || !email) { showToast("error", "Only the active seller who owns this playground can edit it."); return false; }
    setSaving(true);
    const controller = new AbortController();
    publishing.current = controller;
    try {
      const next = playground ? { ...playground, ...patch } : null;
      const prepared = next?.published ? await preparePlaygroundScanPublication(next, setPreparingAR, controller.signal) : {};
      const response = await fetch(`/api/playgrounds/${encodeURIComponent(id)}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ownerEmail: email, ...patch, ...prepared }), signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Couldn't save your playground.");
      setPlayground(data.playground);
      showToast("success", success);
      return true;
    } catch (failure) {
      if (!controller.signal.aborted) showToast("error", failure instanceof Error ? failure.message : "Couldn't save your playground.");
      return false;
    } finally { publishing.current = null; setPreparingAR(""); setSaving(false); }
  }

  async function saveSlot(slot: PlaygroundSlot) {
    if (!playground) return false;
    const slots: Playground["slots"] = [...playground.slots];
    slots[slot.index] = slot;
    const unpublish = playground.published && !slots.some(isFilledSlot);
    return update({ slots, ...(unpublish ? { published: false } : {}) }, unpublish ? "Display cleared. Your empty playground is now unpublished." : isFilledSlot(slot) ? "Display saved." : "Display cleared.");
  }

  if (ownerMode && user === undefined) return <div className="p-12 text-center text-[var(--text-muted)]">Loading your session...</div>;
  if (ownerMode && (!user || user.role !== "seller")) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><h1 className="font-display text-3xl">Seller access required</h1><p className="mt-3 text-sm text-[var(--text-muted)]">Sign in as an entrepreneur to edit your playground.</p><Link href={user ? "/explore" : "/login"} className="mt-6 inline-block text-[var(--accent)]">{user ? "Explore playgrounds" : "Sign in"}</Link></div>;
  if (error) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><h1 className="font-display text-3xl">Playground unavailable</h1><p className="mt-3 text-sm text-[var(--text-muted)]">{error}</p><Link href={ownerMode ? "/dashboard" : "/explore"} className="mt-6 inline-block text-[var(--accent)]">Go back</Link></div>;
  if (!playground) return <div className="p-12 text-center text-[var(--text-muted)]">Loading playground...</div>;

  const slots: Playground["slots"] = [...playground.slots];
  if (preview) slots[preview.index] = preview;
  const count = playground.slots.filter(isFilledSlot).length;

  return (
    <section className="relative flex h-dvh flex-col overflow-hidden bg-[var(--bg)]">
      <div inert={selected !== null} className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
        <div className="flex min-w-0 items-center gap-4"><Link href={ownerMode ? "/dashboard" : "/explore"} aria-label={ownerMode ? "Back to dashboard" : "Back to Explore"} className="rounded-full border border-[var(--border)] p-2"><ArrowLeft size={18} /></Link><div><h1 className="font-display text-xl">{playground.name}</h1><p className="text-xs text-[var(--text-muted)]">{playground.tagline || `A playground by ${playground.ownerName}`}</p></div></div>
        {ownerMode ? <div className="flex items-center gap-3"><span className="text-xs text-[var(--text-muted)]">{playground.published ? "Published" : "Draft"} · {count}/3 displays</span>{playground.published && <Link href={`/playground/${id}`} className="text-xs text-[var(--accent)]">View live <ArrowUpRight className="inline" size={12} /></Link>}<button type="button" disabled={saving || !canEdit || (!playground.published && count === 0)} onClick={() => void update({ published: !playground.published }, playground.published ? "Playground unpublished." : "Playground published. Find it in Explore.")} className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[#14121A] disabled:opacity-50">{saving ? "Saving..." : playground.published ? "Unpublish" : "Publish"}</button></div> : <span className="text-xs text-[var(--text-muted)]">By {playground.ownerName}</span>}
      </div>
      {ownerMode && <p className="border-b border-[var(--border)] px-5 py-2 text-xs text-[var(--text-muted)]">{!canEdit ? "This playground is read-only. Only its active owner can edit." : count === 0 ? "Click a glowing display to add your first product. Fill at least one display to publish." : "Click any display to edit. Saved changes appear immediately in your published playground."}</p>}
      {preparingAR && <p role="status" className="border-b border-[var(--border)] px-5 py-2 text-xs text-[var(--accent)]">{preparingAR} Keep this page open until publishing finishes.</p>}
      <div className="relative min-h-0 flex-1">
        <PlaygroundHall slots={slots} ownerMode={Boolean(canEdit)} blocked={selected !== null || saving} onSelect={selectSlot} onInspect={setInspected} onMove={onMove} />
        {selected === null && <InfoPanel slot={inspected !== null && isFilledSlot(slots[inspected]) ? slots[inspected] : null} scanId={playground.published && inspected !== null ? playgroundScanId(id, inspected) : undefined} productHref={playground.published && inspected !== null ? `/playground/${id}/product/${inspected}` : undefined} />}
        <div aria-hidden={moved} className={`pointer-events-none absolute bottom-5 left-5 max-w-[240px] rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-xs leading-5 text-white/80 transition-opacity duration-700 ${moved || selected !== null ? "opacity-0" : "opacity-100"}`}>Use W A S D or arrow keys to walk<br />{canEdit ? "Click a canvas, or press E nearby, to edit" : "Walk closer and hover a product to inspect"}</div>
      </div>
      {canEdit && <div inert={selected !== null} className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] px-5 py-3"><span className="text-xs text-[var(--text-muted)]">Quick edit</span>{playground.slots.map((slot) => <button key={slot.index} type="button" disabled={saving} onClick={() => selectSlot(slot.index)} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs focus-visible:outline-[var(--accent)] disabled:opacity-50">Display {slot.index + 1}: {slot.title || "Empty"}</button>)}</div>}
      {selected !== null && canEdit && <SlotDrawer key={selected} slot={playground.slots[selected]} lastFilled={count === 1 && isFilledSlot(playground.slots[selected])} published={playground.published} onPreview={setPreview} onSave={saveSlot} onClose={closeDrawer} />}
    </section>
  );
}
