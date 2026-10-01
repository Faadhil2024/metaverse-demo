"use client";

import { useEffect, useRef, useState } from "react";
import { compileScanTarget } from "@/lib/scan-compiler-client";
import { prepareScanImage } from "@/lib/scan-publish-client";
import { UploadSimple, Sparkle, Spinner, ArrowCounterClockwise, X, ImageSquare, ArrowsClockwise, Check } from "@phosphor-icons/react/dist/ssr";
import ARViewer from "@/components/showcase/ARViewer";
import { useToast } from "@/components/ui/ToastProvider";
import { showcaseCategories, formatPrice, type DisplayMode, type Showcase } from "@/lib/showcase-types";
import { MIN_PRICE, PLATFORM_FEE, type User } from "@/lib/auth";

const MAX_EDGE = 1024;
const STEPS_3D = ["Analysing silhouette", "Estimating depth", "Building mesh", "Baking materials"];

// FileReader → <img> → canvas resize → JPEG data URL (keeps the flat-file store small).
function readAndResize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That doesn't look like an image."));
      img.onload = () => {
        const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export default function ShowcaseBuilder({ user, onSaved, onClose }: { user: User; onSaved: (s: Showcase) => void; onClose: () => void }) {
  const { showToast } = useToast();
  const [image, setImage] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("still");
  const [modelStep, setModelStep] = useState<number | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<string>(showcaseCategories[0]);
  const [story, setStory] = useState("");
  const [original, setOriginal] = useState<string | null>(null);
  const [enhancing, setEnhancing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanProgress, setScanProgress] = useState<number | null>(null);
  const publishing = useRef<AbortController | null>(null);
  useEffect(() => () => publishing.current?.abort(), []);

  const priceNum = Number(price);
  const priceOk = Number.isFinite(priceNum) && priceNum >= MIN_PRICE;
  const fee = priceOk ? priceNum * PLATFORM_FEE : 0;

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImage((await prepareScanImage(await readAndResize(file))).dataUrl);
      setModelReady(false);
      setDisplayMode("still");
      showToast("success", "Photo added. Here's how it looks in a room.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Upload failed.");
    }
  }

  // Staged "AI 3D" generation. Visual only — the result is a CSS turntable of the photo.
  async function chooseRotate() {
    if (!image) return showToast("error", "Upload a product photo first.");
    if (modelReady) return setDisplayMode("rotate");
    for (let i = 0; i < STEPS_3D.length; i++) {
      setModelStep(i);
      await new Promise((r) => setTimeout(r, 650));
    }
    setModelStep(null);
    setModelReady(true);
    setDisplayMode("rotate");
    showToast("success", "3D preview ready. Your product now rotates in AR.");
  }

  async function handleEnhance() {
    if (story.trim().length < 10) return showToast("error", "Write a few words about your product first.");
    setEnhancing(true);
    try {
      const res = await fetch("/api/enhance-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story, title }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Enhancement failed.");
      setOriginal(story);
      setStory(String(data.enhanced).slice(0, 500));
      showToast("success", "Story enhanced. Edit anything you like before publishing.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Enhancement failed.");
    } finally {
      setEnhancing(false);
    }
  }

  async function handleSave() {
    if (publishing.current) return;
    if (!image) return showToast("error", "Upload a product photo first.");
    if (!title.trim()) return showToast("error", "Give your product a name.");
    if (!priceOk) return showToast("error", `Price must be at least ${formatPrice(MIN_PRICE)}.`);
    if (story.trim().length < 10 || story.length > 500) return showToast("error", "Write a story between 10 and 500 characters.");
    if (title.trim().length > 60) return showToast("error", "Keep the product title under 61 characters.");
    setSaving(true);
    const controller = new AbortController();
    publishing.current = controller;
    try {
      const photo = await prepareScanImage(image);
      const scanTarget = await compileScanTarget(photo, setScanProgress, controller.signal);
      const res = await fetch("/api/showcases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerEmail: user.email, title, tagline, price: priceNum, category, story, image: photo.dataUrl, displayMode, scanTarget }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't publish.");
      showToast("success", "Showcase published. It's now live in Explore.");
      onSaved(data.showcase);
    } catch (err) {
      if (!controller.signal.aborted) showToast("error", err instanceof Error ? err.message : "Couldn't publish.");
    } finally {
      publishing.current = null;
      setScanProgress(null);
      setSaving(false);
    }
  }

  const field =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--accent)] focus:outline-none";
  const label = "mb-2 block text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]";

  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/60 p-6 md:p-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">New showcase</p>
          <h2 className="mt-2 font-display text-3xl">Bring a product to life</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Upload a photo, choose how it&apos;s displayed, tell its story, set your price.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close builder" className="rounded-full border border-[var(--border)] p-2 text-[var(--text-muted)] hover:text-[var(--text)]">
          <X size={14} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr]">
        {/* Left: photo + AR preview + display mode */}
        <div className="flex flex-col gap-5">
          <div>
            <span className={label}>1 · Product photo</span>
            <ARViewer image={image} title={title || "Your product"} displayMode={displayMode} />
            <p className="mt-2 text-xs text-[var(--text-muted)]">This is how customers will see it placed in their space.</p>
          </div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm transition-colors duration-150 hover:border-[var(--text-muted)] hover:text-[var(--text)]">
            <UploadSimple size={16} />
            {image ? "Replace photo" : "Upload product photo"}
            <input type="file" accept="image/*" onChange={handleUpload} disabled={saving} className="hidden" />
          </label>
          <p className="text-xs leading-5 text-[var(--text-muted)]">Photos with some background detail or texture scan more reliably than plain white-background shots.</p>

          <div>
            <span className={label}>2 · Display mode</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDisplayMode("still")}
                aria-pressed={displayMode === "still"}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors ${displayMode === "still" ? "border-[var(--accent)] bg-[var(--bg)]" : "border-[var(--border)] hover:border-[var(--text-muted)]"}`}
              >
                <ImageSquare size={20} className={displayMode === "still" ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
                <span className="text-sm font-medium">Keep it still</span>
                <span className="text-xs text-[var(--text-muted)]">Your photo, placed in the room as-is.</span>
              </button>
              <button
                type="button"
                onClick={chooseRotate}
                disabled={modelStep !== null}
                aria-pressed={displayMode === "rotate"}
                className={`relative flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors disabled:opacity-80 ${displayMode === "rotate" ? "border-[var(--accent)] bg-[var(--bg)]" : "border-[var(--border)] hover:border-[var(--text-muted)]"}`}
              >
                <span className="absolute right-3 top-3 rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[9px] font-medium uppercase tracking-wide text-[var(--accent)]">AI</span>
                {modelStep !== null ? (
                  <Spinner size={20} className="animate-spin text-[var(--accent)]" />
                ) : (
                  <ArrowsClockwise size={20} className={displayMode === "rotate" ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
                )}
                <span className="text-sm font-medium">Rotate in 3D</span>
                <span className="text-xs text-[var(--text-muted)]">
                  {modelStep !== null ? `${STEPS_3D[modelStep]}…` : modelReady ? "3D preview generated" : "AI builds a 360° preview from your photo."}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: details + story + price */}
        <div className="flex flex-col gap-5">
          <div>
            <span className={label}>3 · Card details</span>
            <div className="flex flex-col gap-3">
              <input placeholder="Product name" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
              <input placeholder="One-line tagline (optional)" value={tagline} maxLength={80} onChange={(e) => setTagline(e.target.value)} className={field} />
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                {showcaseCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="story" className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">4 · The story, in your own words</label>
              {original && (
                <button type="button" onClick={() => { setStory(original); setOriginal(null); }} className="flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]">
                  <ArrowCounterClockwise size={12} /> Restore my version
                </button>
              )}
            </div>
            <textarea
              id="story"
              rows={7}
              maxLength={500}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="e.g. This is a three-seater sofa my dad and I built from reclaimed teak. It took us two months. The cushions are stuffed with kapok, so they stay cool in the heat…"
              className={`${field} resize-y leading-6`}
            />
            <p className="mt-1 text-right text-xs text-[var(--text-muted)]">{story.length}/500</p>
            <button
              type="button"
              onClick={handleEnhance}
              disabled={enhancing}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--accent)]/50 px-4 py-2.5 text-sm text-[var(--accent)] transition-colors duration-150 hover:bg-[var(--accent)]/10 disabled:opacity-60"
            >
              {enhancing ? <Spinner size={16} className="animate-spin" /> : <Sparkle size={16} weight="fill" />}
              {enhancing ? "Rephrasing your story..." : original ? "Rephrase again with AI" : "Rephrase with AI"}
            </button>
          </div>

          <div>
            <span className={label}>5 · Price</span>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 focus-within:border-[var(--accent)]">
                <span className="text-sm text-[var(--text-muted)]">$</span>
                <input
                  inputMode="decimal"
                  placeholder={`${MIN_PRICE}.00 minimum`}
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))}
                  className="w-full bg-transparent text-sm placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                {priceOk && <Check size={16} className="text-[var(--accent)]" />}
              </div>
              <div className="mt-3 flex flex-col gap-1.5 text-xs text-[var(--text-muted)]">
                <div className="flex justify-between"><span>Metaverse fee ({PLATFORM_FEE * 100}%)</span><span>{priceOk ? `− ${formatPrice(fee)}` : "—"}</span></div>
                <div className="flex justify-between border-t border-[var(--border)] pt-1.5 text-[var(--text)]"><span>You receive per sale</span><span className="font-medium">{priceOk ? formatPrice(priceNum - fee) : "—"}</span></div>
              </div>
              {price && !priceOk && <p className="mt-2 text-xs text-red-400">Minimum price is {formatPrice(MIN_PRICE)}.</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95 disabled:opacity-60"
          >
            {saving && <Spinner size={16} className="animate-spin" />}
            {saving ? scanProgress === null ? "Preparing AR target..." : `Preparing AR · ${Math.round(scanProgress)}%` : "Publish showcase"}
          </button>
        </div>
      </div>
    </div>
  );
}
