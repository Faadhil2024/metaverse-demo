"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Sparkle, UploadSimple, X } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { preparePlaygroundImage } from "@/lib/playground-image";
import { isFilledSlot, type PlaygroundSlot } from "@/lib/playground-types";

type Props = {
  slot: PlaygroundSlot;
  lastFilled: boolean;
  published: boolean;
  onPreview: (slot: PlaygroundSlot) => void;
  onSave: (slot: PlaygroundSlot) => Promise<boolean>;
  onClose: () => void;
};

export default function SlotDrawer({ slot, lastFilled, published, onPreview, onSave, onClose }: Props) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState<PlaygroundSlot>(slot);
  const [uploading, setUploading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  const busyRef = useRef(false);
  const alive = useRef(true);

  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => { busyRef.current = saving; }, [saving]);
  useEffect(() => {
    alive.current = true;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (!busyRef.current) closeRef.current();
      }
      if (event.key !== "Tab") return;
      const elements = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]') ?? []);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) {
        event.preventDefault(); first.focus();
      }
    }
    document.addEventListener("keydown", keydown, true);
    return () => {
      alive.current = false;
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", keydown, true);
      previous?.focus();
    };
  }, []);

  function update(patch: Partial<PlaygroundSlot>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    onPreview(next);
  }

  async function upload(file?: File) {
    if (!file || uploading || saving) return;
    setUploading(true);
    try {
      const image = await preparePlaygroundImage(file);
      if (!alive.current) return;
      update({ image });
      showToast("success", "Image ready. Preview it in the hall before saving.");
    } catch (error) {
      if (alive.current) showToast("error", error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      if (alive.current) setUploading(false);
    }
  }

  async function enhance() {
    if ((draft.story ?? "").trim().length < 10) return showToast("error", "Write at least 10 characters before enhancing your story.");
    setEnhancing(true);
    try {
      const response = await fetch("/api/enhance-story", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story: draft.story, title: draft.title }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Couldn't enhance your story.");
      if (typeof data.enhanced !== "string" || !data.enhanced.trim()) throw new Error("AI returned an empty story. Please try again.");
      if (!alive.current) return;
      update({ story: data.enhanced.slice(0, 500) });
      showToast("success", data.enhanced.length > 500 ? "Story enhanced and shortened to 500 characters. Review before saving." : "Story enhanced. Review before saving.");
    } catch (error) {
      if (alive.current) showToast("error", error instanceof Error ? error.message : "Couldn't enhance your story.");
    } finally {
      if (alive.current) setEnhancing(false);
    }
  }

  async function save(clear = false) {
    const next: PlaygroundSlot = clear ? { index: slot.index } : {
      ...draft, title: draft.title?.trim(), price: draft.price?.trim(), story: draft.story?.trim(),
    };
    if (!clear && (!isFilledSlot(next) || (next.title?.length ?? 0) > 60 || (next.story?.length ?? 0) > 500)) {
      showToast("error", "Add an image, a title (up to 60 characters), a non-negative decimal price, and a story (up to 500 characters).");
      return;
    }
    setSaving(true);
    busyRef.current = true;
    const saved = await onSave(next);
    if (alive.current) {
      setSaving(false);
      busyRef.current = false;
      if (saved) onClose();
    }
  }

  const busy = uploading || enhancing || saving;
  const field = "mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm focus:border-[var(--accent)] focus:outline-none disabled:opacity-60";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/25" onClick={() => { if (!saving) onClose(); }}>
      <div ref={dialog} data-playground-drawer role="dialog" aria-modal="true" aria-labelledby="slot-drawer-title" tabIndex={-1} onClick={(event) => event.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl outline-none">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div><p className="text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Display {slot.index + 1}</p><h2 id="slot-drawer-title" className="mt-2 font-display text-2xl">{isFilledSlot(slot) ? "Edit your product" : "Fill this space"}</h2></div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close product editor" className="rounded-full border border-[var(--border)] p-2 disabled:opacity-50"><X size={18} /></button>
        </div>
        <form noValidate onSubmit={(event) => { event.preventDefault(); if (!busy) void save(); }} className="space-y-5">
          <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (!busy) void upload(event.dataTransfer.files[0]); }} className="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center">
            {draft.image ? <Image src={draft.image.dataUrl} alt={draft.title || "Product preview"} width={draft.image.width} height={draft.image.height} unoptimized className="mb-4 h-40 w-full object-contain" /> : <UploadSimple size={32} className="mx-auto mb-3 text-[var(--text-muted)]" />}
            <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50">{uploading ? "Preparing image..." : draft.image ? "Replace image" : "Choose image"}</button>
            <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" aria-label="Product image" className="hidden" onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
            <p className="mt-3 text-xs text-[var(--text-muted)]">Or drop an image here. Automatically resized to 1600 px and 300 KB or less.</p>
            <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">Photos with some background detail or texture scan more reliably than plain white-background shots.</p>
          </div>
          <label className="block text-sm" htmlFor="slot-title">Title <span className="text-[var(--text-muted)]">(required)</span><input id="slot-title" required maxLength={60} value={draft.title ?? ""} disabled={busy} onChange={(event) => update({ title: event.target.value })} className={field} /></label>
          <label className="block text-sm" htmlFor="slot-price">Price (USD)<input id="slot-price" required inputMode="decimal" placeholder="0.00" value={draft.price ?? ""} disabled={busy} onChange={(event) => update({ price: event.target.value })} className={field} /><span className="mt-1 block text-xs text-[var(--text-muted)]">Zero or greater. Display only; no checkout.</span></label>
          <label className="block text-sm" htmlFor="slot-story">Your story<textarea id="slot-story" required rows={6} maxLength={500} value={draft.story ?? ""} disabled={busy} onChange={(event) => update({ story: event.target.value })} aria-describedby="story-count" className={`${field} resize-y`} /><span id="story-count" className="mt-1 block text-right text-xs text-[var(--text-muted)]">{draft.story?.length ?? 0}/500</span></label>
          <button type="button" onClick={enhance} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--accent)]/50 px-4 py-2.5 text-sm text-[var(--accent)] disabled:opacity-50"><Sparkle size={16} />{enhancing ? "Enhancing..." : "Enhance story with AI"}</button>
          <p className="text-xs leading-5 text-[var(--text-muted)]">Changes are previews until you save. Cancel restores the saved display.</p>
          <div className="flex gap-3"><button type="button" disabled={saving} onClick={onClose} className="flex-1 rounded-full border border-[var(--border)] px-4 py-3 text-sm disabled:opacity-50">Cancel</button><button type="submit" disabled={busy} className="flex-1 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-medium text-[#14121A] disabled:opacity-50">{saving ? "Saving..." : "Save display"}</button></div>
          {isFilledSlot(slot) && <div className="border-t border-[var(--border)] pt-4">{lastFilled && published && <p className="mb-3 text-xs leading-5 text-[var(--text-muted)]">This is your last filled display. Clearing it will also unpublish your playground and remove it from Explore.</p>}<button type="button" disabled={busy} onClick={() => void save(true)} className="text-sm text-red-400 disabled:opacity-50">{lastFilled && published ? "Clear display & unpublish" : "Clear display"}</button></div>}
        </form>
      </div>
    </div>
  );
}
