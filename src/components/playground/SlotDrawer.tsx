"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { UploadSimple, X } from "@phosphor-icons/react/dist/ssr";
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
const elements = Array.from(
  dialog.current?.querySelectorAll<HTMLElement>(
    'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]'
  ) ?? []
).filter((element) => element.getClientRects().length > 0);      const first = elements[0];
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

  const field =
    "mt-2 w-full rounded-md border border-[#A69C8F] bg-[#F5F1E8] px-4 py-3 text-base text-[#20201E] placeholder:text-[#82786C] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        ref={dialog}
        data-playground-drawer
        role="dialog"
        aria-modal="true"
        aria-labelledby="slot-drawer-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col overflow-hidden bg-[#F5F1E8] text-[#20201E] shadow-2xl outline-none"
      >

        {/* Drawer heading */}
        <header className="flex shrink-0 items-start justify-between gap-4 px-6 py-6">

          <div>
            <p className="text-sm text-[#655D54]">
              Display {slot.index + 1}
            </p>

            <h2
              id="slot-drawer-title"
              className="mt-2 font-display text-3xl"
            >
              {isFilledSlot(slot)
                ? "Edit artwork"
                : "Add an artwork"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close artwork editor"
            className="flex h-10 w-10 shrink-0 items-center justify-center transition-colors hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
          >
            <X size={22} aria-hidden="true" />
          </button>

        </header>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) void save();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-6 pb-6">

            {/* Artwork upload */}
            <section aria-labelledby="artwork-image-title">

              <h3
                id="artwork-image-title"
                className="text-base font-medium"
              >
                Artwork image
              </h3>

              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();

                  if (!busy) {
                    void upload(event.dataTransfer.files[0]);
                  }
                }}
                className="mt-3 bg-[#E9E1D4] p-5"
              >
                {draft.image ? (
                  <Image
                    src={draft.image.dataUrl}
                    alt={draft.title || "Artwork preview"}
                    width={draft.image.width}
                    height={draft.image.height}
                    unoptimized
                    className="mb-5 max-h-72 w-full object-contain"
                  />
                ) : (
                  <UploadSimple
                    size={30}
                    aria-hidden="true"
                    className="mb-4 text-[#655D54]"
                  />
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => picker.current?.click()}
                  className="rounded-md border border-[#20201E] px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[#D5CABB] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
                >
                  {uploading
                    ? "Preparing image..."
                    : draft.image
                      ? "Replace image"
                      : "Choose image"}
                </button>

                <input
                  ref={picker}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  aria-label="Product image"
                  className="hidden"
                  onChange={(event) => {
                    void upload(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />

                <p className="mt-4 text-sm leading-relaxed text-[#655D54]">
                  Drag an image here or choose a file.
                  Images are automatically resized to a maximum
                  of 1600 px and 300 KB.
                </p>

              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#655D54]">
                For reliable AR recognition, choose an image with
                distinctive details and textures rather than a
                plain background.
              </p>

            </section>

            {/* Artwork title */}
            <label
              htmlFor="slot-title"
              className="block text-sm font-medium"
            >
              Title

              <input
                id="slot-title"
                required
                maxLength={60}
                value={draft.title ?? ""}
                disabled={busy}
                onChange={(event) =>
                  update({ title: event.target.value })
                }
                placeholder="Name of the artwork"
                className={field}
              />

            </label>

            {/* Storytelling */}
            <section>

              <label
                htmlFor="slot-story"
                className="block text-sm font-medium"
              >
                Your story
              </label>

              <p className="mt-2 text-sm leading-relaxed text-[#655D54]">
                Tell visitors how this piece was created, what
                inspired it or what they should notice.
              </p>

              <textarea
                id="slot-story"
                required
                rows={6}
                maxLength={500}
                value={draft.story ?? ""}
                disabled={busy}
                onChange={(event) =>
                  update({ story: event.target.value })
                }
                aria-describedby="story-count"
                className={`${field} resize-y`}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                <button
                  type="button"
                  onClick={enhance}
                  disabled={busy}
                  className="text-sm font-medium text-[#855135] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
                >
                  {enhancing
                    ? "Enhancing..."
                    : "Enhance story with AI"}
                </button>

                <span
                  id="story-count"
                  className="text-sm tabular-nums text-[#655D54]"
                >
                  {draft.story?.length ?? 0}/500
                </span>

              </div>

            </section>

            {/* Artwork pricing */}
            <label
              htmlFor="slot-price"
              className="block text-sm font-medium"
            >
              Price (USD)

              <input
                id="slot-price"
                required
                inputMode="decimal"
                placeholder="0.00"
                value={draft.price ?? ""}
                disabled={busy}
                onChange={(event) =>
                  update({ price: event.target.value })
                }
                className={field}
              />

              <span className="mt-2 block text-sm font-normal text-[#655D54]">
                Enter zero or a positive price. Checkout is not
                available for exhibition artworks yet.
              </span>

            </label>

            {/* Remove artwork */}
            {isFilledSlot(slot) && (
              <div className="border-t border-[#D5CABB] pt-5">

                {lastFilled && published && (
                  <p className="mb-3 text-sm leading-relaxed text-[#655D54]">
                    Removing this artwork will also unpublish your
                    exhibition because it is the last filled display.
                  </p>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void save(true)}
                  className="text-sm font-medium text-[#A13B32] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
                >
                  {lastFilled && published
                    ? "Clear display & unpublish"
                    : "Clear display"}
                </button>

              </div>
            )}

          </div>

          {/* Always-visible actions */}
          <footer className="shrink-0 border-t border-[#D5CABB] bg-[#F5F1E8] px-6 py-5">

            <p className="mb-4 text-sm text-[#655D54]">
              Changes are previews until you save.
            </p>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-md border border-[#A69C8F] px-4 py-3 text-sm font-medium transition-colors hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-[#20201E] px-4 py-3 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save display"}
              </button>

            </div>

          </footer>

        </form>
      </div>
    </div>
  );
}