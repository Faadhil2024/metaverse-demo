"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import type { User } from "@/lib/auth";
import type { Playground } from "@/lib/playground-types";
import { useToast } from "@/components/ui/ToastProvider";
import PlaygroundCard from "./PlaygroundCard";

export default function PlaygroundDashboard({ user }: { user: User }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [items, setItems] = useState<Playground[] | null>(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const readOnly = user.status === "canceled";

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/playgrounds?ownerEmail=${encodeURIComponent(user.email)}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Couldn't load your playgrounds.");
        setItems((data.playgrounds as Playground[]).filter((item) => item.ownerEmail.toLowerCase() === user.email.toLowerCase()));
      } catch (failure) {
        if (controller.signal.aborted) return;
        const message = failure instanceof Error ? failure.message : "Couldn't load your playgrounds.";
        setError(message);
        showToast("error", message);
      }
    }
    void load();
    return () => controller.abort();
  }, [user.email, showToast]);

  async function create() {
    if (!name.trim()) return showToast("error", "Give your playground a name.");
    setSaving(true);
    try {
      const response = await fetch("/api/playgrounds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ownerEmail: user.email, name: name.trim(), tagline: tagline.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Couldn't create your playground.");
      showToast("success", "Your playground is ready. Add products to the glowing displays.");
      router.push(`/playground/${data.playground.id}/edit`);
    } catch (failure) {
      showToast("error", failure instanceof Error ? failure.message : "Couldn't create your playground.");
      setSaving(false);
    }
  }

  const field = "mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm focus:border-[var(--accent)] focus:outline-none";
  return <section className="mb-14" aria-labelledby="playgrounds-title"><div className="mb-6 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Your next dimension</p><h2 id="playgrounds-title" className="font-display text-3xl">Live playgrounds</h2><p className="mt-2 text-sm text-[var(--text-muted)]">One hall. Three displays. A world for your products — no trial claim needed.</p></div><button type="button" disabled={readOnly || creating} onClick={() => setCreating(true)} className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] disabled:opacity-50"><Plus size={16} />Create live playground</button></div>{readOnly && <p className="mb-5 text-sm text-[var(--text-muted)]">Your canceled account is read-only. Existing playgrounds are preserved.</p>}{creating && <form noValidate onSubmit={(event) => { event.preventDefault(); if (!saving) void create(); }} className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"><h3 className="font-display text-xl">Name your playground</h3><div className="mt-5 grid gap-4 sm:grid-cols-2"><label htmlFor="playground-name" className="text-sm">Name<input autoFocus id="playground-name" required maxLength={80} value={name} disabled={saving} onChange={(event) => setName(event.target.value)} className={field} placeholder="The maker’s room" /></label><label htmlFor="playground-tagline" className="text-sm">Tagline (optional)<input id="playground-tagline" maxLength={160} value={tagline} disabled={saving} onChange={(event) => setTagline(event.target.value)} className={field} placeholder="Objects with a story to tell" /></label></div><div className="mt-5 flex gap-3"><button type="submit" disabled={saving} className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[#14121A] disabled:opacity-50">{saving ? "Creating..." : "Create & enter hall"}</button><button type="button" disabled={saving} onClick={() => setCreating(false)} className="rounded-full border border-[var(--border)] px-5 py-2.5 text-sm">Cancel</button></div></form>}{error ? <p role="status" className="text-sm text-[var(--text-muted)]">{error} Refresh to try again.</p> : items === null ? <p role="status" className="py-8 text-sm text-[var(--text-muted)]">Loading your playgrounds...</p> : items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <PlaygroundCard key={item.id} playground={item} ownerMode />)}</div> : <div className="rounded-2xl border border-dashed border-[var(--border)] px-6 py-12 text-center"><h3 className="font-display text-xl">Your hall starts here</h3><p className="mt-2 text-sm text-[var(--text-muted)]">Create a playground, fill a display, then publish it to Explore.</p></div>}</section>;
}
