"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { User } from "@/lib/auth";
import {
  isFilledSlot,
  type Playground,
} from "@/lib/playground-types";

import { playgroundScanId } from "@/lib/scan-types";
import { useToast } from "@/components/ui/ToastProvider";

function ExhibitionCard({
  exhibition,
  readOnly,
}: {
  exhibition: Playground;
  readOnly: boolean;
}) {
  const artworks = exhibition.slots.filter(isFilledSlot);

  return (
    <article className="min-w-0">

      {/* Exhibition artwork preview */}
      <Link
        href={`/playground/${exhibition.id}/edit`}
        aria-label={`${readOnly ? "View" : "Edit"} ${exhibition.name}`}
        className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <div className="grid grid-cols-3 gap-1 bg-[#E9E1D4]">

          {exhibition.slots.map((slot) => (
            <div
              key={slot.index}
              className="relative aspect-[4/5] overflow-hidden bg-[#E5DCCD]"
            >
              {isFilledSlot(slot) ? (
                <Image
                  src={slot.image.dataUrl}
                  alt={slot.title}
                  fill
                  unoptimized
                  className="object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[#655D54]">
                  <Plus size={22} aria-hidden="true" />
                </div>
              )}
            </div>
          ))}

        </div>

        <div className="mt-4 flex items-start justify-between gap-4">

          <h3 className="min-w-0 break-words font-display text-2xl leading-tight">
            {exhibition.name}
          </h3>

          <ArrowUpRight
            size={19}
            aria-hidden="true"
            className="mt-1 shrink-0"
          />

        </div>
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">

        <span
          className={
            exhibition.published
              ? "font-medium text-[#456247]"
              : "font-medium text-[#655D54]"
          }
        >
          {exhibition.published ? "Published" : "Draft"}
        </span>

        <span className="text-[#655D54]">
          {artworks.length} of {exhibition.slots.length} displays filled
        </span>

      </div>

      {exhibition.tagline && (
        <p className="mt-3 break-words text-sm leading-relaxed text-[#655D54]">
          {exhibition.tagline}
        </p>
      )}

      {/* Exhibition actions */}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">

        <Link
          href={`/playground/${exhibition.id}/edit`}
          className="inline-flex whitespace-nowrap rounded-md bg-[#20201E] px-4 py-2.5 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {readOnly ? "View exhibition" : "Edit exhibition"}
        </Link>

        {exhibition.published && (
          <Link
            href={`/playground/${exhibition.id}`}
            className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            View published
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        )}

      </div>

      {/* Individual artwork access */}
      {exhibition.published && artworks.length > 0 && (
        <ul className="mt-6 space-y-3 border-t border-[#D5CABB] pt-4">

          {artworks.map((artwork) => (
            <li
              key={artwork.index}
              className="flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <Link
                href={`/playground/${exhibition.id}/product/${artwork.index}`}
                className="min-w-0 break-words underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {artwork.title}
              </Link>

              <Link
                href={`/scan/${encodeURIComponent(
                  playgroundScanId(exhibition.id, artwork.index)
                )}`}
                aria-label={`Scan ${artwork.title} in AR`}
                className="shrink-0 text-[#855135] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Experience in AR
              </Link>
            </li>
          ))}

        </ul>
      )}

    </article>
  );
}

export default function PlaygroundDashboard({
  user,
}: {
  user: User;
}) {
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
        const response = await fetch(
          `/api/playgrounds?ownerEmail=${encodeURIComponent(user.email)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ?? "Couldn't load your exhibitions."
          );
        }

        if (controller.signal.aborted) return;

        setItems(
          (data.playgrounds as Playground[]).filter(
            (item) =>
              item.ownerEmail.toLowerCase() ===
              user.email.toLowerCase()
          )
        );
      } catch (failure) {
        if (controller.signal.aborted) return;

        setError(
          failure instanceof Error
            ? failure.message
            : "Couldn't load your exhibitions."
        );
      }
    }

    void load();

    return () => controller.abort();
  }, [user.email]);

  async function create() {
    if (readOnly || saving) return;

    if (!name.trim()) {
      showToast("error", "Give your exhibition a name.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/playgrounds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ownerEmail: user.email,
          name: name.trim(),
          tagline: tagline.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Couldn't create your exhibition."
        );
      }

      showToast("success", "Your exhibition is ready to be curated.");

      router.push(`/playground/${data.playground.id}/edit`);
    } catch (failure) {
      showToast(
        "error",
        failure instanceof Error
          ? failure.message
          : "Couldn't create your exhibition."
      );

      setSaving(false);
    }
  }

  const published =
    items?.filter((item) => item.published).length ?? 0;

  const drafts = (items?.length ?? 0) - published;

  const field =
    "mt-2 w-full rounded-md border border-[#A69C8F] bg-[#F5F1E8] px-4 py-3 text-base placeholder:text-[#82786C] focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <section aria-labelledby="exhibitions-title">

      <div className="flex flex-wrap items-end justify-between gap-6">

        <div>
          <h2
            id="exhibitions-title"
            className="font-display text-3xl sm:text-4xl"
          >
            Your exhibitions
          </h2>

          {items !== null && (
            <p className="mt-3 text-sm text-[#655D54]">
              {published} published · {drafts} drafts
            </p>
          )}
        </div>

        {!creating && (
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#20201E] px-5 py-3 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} aria-hidden="true" />
            Create exhibition
          </button>
        )}

      </div>

      {readOnly && (
        <p className="mt-5 text-sm text-[#655D54]">
          Your account is read-only. Existing exhibitions are preserved.
        </p>
      )}

      {/* Exhibition creation form */}
      {creating && !readOnly && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
          className="mt-8 bg-[#E9E1D4] p-6 sm:p-8"
        >
          <h3 className="font-display text-2xl">
            Create an exhibition
          </h3>

          <p className="mt-2 text-sm leading-relaxed text-[#655D54]">
            Give your collection a name. You can add its artwork
            and stories inside the exhibition editor.
          </p>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">

            <label
              htmlFor="playground-name"
              className="text-sm font-medium"
            >
              Name

              <input
                autoFocus
                id="playground-name"
                required
                maxLength={80}
                value={name}
                disabled={saving}
                onChange={(event) => setName(event.target.value)}
                placeholder="Between light and shadow"
                className={field}
              />

            </label>

            <label
              htmlFor="playground-tagline"
              className="text-sm font-medium"
            >
              Tagline (optional)

              <input
                id="playground-tagline"
                maxLength={160}
                value={tagline}
                disabled={saving}
                onChange={(event) => setTagline(event.target.value)}
                placeholder="A collection exploring everyday moments"
                className={field}
              />

            </label>

          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">

            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#20201E] px-6 py-3 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create & open editor"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => setCreating(false)}
              className="px-3 py-3 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
            >
              Cancel
            </button>

          </div>
        </form>
      )}

      <div className="mt-10">
        {error ? (
          <p role="alert" className="text-sm text-[#855135]">
            {error} Refresh the page to try again.
          </p>
        ) : items === null ? (
          <p role="status" className="text-[#655D54]">
            Loading your exhibitions...
          </p>
        ) : items.length > 0 ? (
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">

            {items.map((item) => (
              <ExhibitionCard
                key={item.id}
                exhibition={item}
                readOnly={readOnly}
              />
            ))}

          </div>
        ) : !creating ? (
          <div className="bg-[#E9E1D4] px-6 py-12 sm:p-10">

            <h3 className="font-display text-2xl">
              You haven't created an exhibition yet.
            </h3>

            <p className="mt-3 max-w-lg text-base leading-relaxed text-[#655D54]">
              Create a collection, add your artwork and its story,
              then publish your exhibition for visitors to explore.
            </p>

          </div>
        ) : null}
      </div>

    </section>
  );
}