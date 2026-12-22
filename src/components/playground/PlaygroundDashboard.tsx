"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Download, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { User } from "@/lib/auth";
import {
  MAX_DISPLAYS,
  isFilledSlot,
  type Playground,
} from "@/lib/playground-types";

import { playgroundScanId } from "@/lib/scan-types";
import { useToast } from "@/components/ui/ToastProvider";

const action = "inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4";

function ExhibitionRow({
  exhibition,
  readOnly,
}: {
  exhibition: Playground;
  readOnly: boolean;
}) {
  const { showToast } = useToast();
  const artworks = exhibition.slots.filter(isFilledSlot);
  const available = Array.from({ length: MAX_DISPLAYS }, (_, index) => index)
    .find((index) => !artworks.some((artwork) => artwork.index === index));
  const gallery = `/playground/${exhibition.id}`;
  const edit = `${gallery}/edit`;

  async function downloadQR(index: number) {
    const host = window.location;
    if (host.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(host.hostname)) {
      showToast("error", "Open your published HTTPS site to download a QR code that works on other devices.");
      return;
    }
    try {
      const { default: QRCode } = await import("qrcode");
      const scanId = playgroundScanId(exhibition.id, index);
      const link = document.createElement("a");
      link.href = await QRCode.toDataURL(`${host.origin}/scan/${scanId}`, {
        width: 1024, margin: 4, errorCorrectionLevel: "M",
      });
      link.download = `${scanId}.png`;
      link.click();
    } catch {
      showToast("error", "Could not create the QR code. Please try again.");
    }
  }

  return (
    <article className="grid min-w-0 gap-6 border-t border-[#CFC4B6] py-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
      <div className="min-w-0">
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-[#655D54]">
          <span className={exhibition.published ? "text-[#395D40]" : ""}>
            {exhibition.published ? "Published" : "Draft"}
          </span>
          <span>{artworks.length} of {MAX_DISPLAYS} displays filled</span>
        </p>
        <h3 className="mt-3 break-words font-display text-3xl leading-tight sm:text-4xl">
          {exhibition.name}
        </h3>
        {exhibition.tagline && (
          <p className="mt-3 max-w-md break-words leading-relaxed text-[#655D54]">{exhibition.tagline}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={edit} className={`${action} rounded-md bg-[#20201E] px-5 text-[#F5F1E8] hover:bg-[#44403A]`}>
            {readOnly ? "View exhibition" : "Edit exhibition"}
          </Link>
          {exhibition.published && (
            <Link href={gallery} className={action}>
              View published <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="min-w-0">
        {artworks.length > 0 && (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6">
            {artworks.map((artwork) => {
              const product = `${gallery}/product/${artwork.index}`;
              return (
                <li key={artwork.index} className="min-w-0">
                  <Link
                    href={readOnly ? (exhibition.published ? product : edit) : `${edit}?display=${artwork.index + 1}`}
                    aria-label={`${readOnly ? "View" : "Edit"} ${artwork.title}`}
                    className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    <div className="relative aspect-[4/5] bg-[#E9E1D4]">
                      <Image src={artwork.image.dataUrl} alt={artwork.title} fill unoptimized className="object-contain" />
                    </div>
                    <span className="mt-3 block break-words font-medium underline-offset-4 group-hover:underline">
                      {artwork.title}
                    </span>
                  </Link>
                  {exhibition.published && (
                    <div className="flex flex-wrap items-center gap-x-4 text-[#75472F]">
                      <Link href={product} aria-label={`View artwork: ${artwork.title}`} className={action}>
                        View
                      </Link>
                      <Link href={`/scan/${playgroundScanId(exhibition.id, artwork.index)}`} aria-label={`Scan ${artwork.title} in AR`} className={action}>
                        AR
                      </Link>
                      <button type="button" aria-label={`Download QR for ${artwork.title}`}
                        onClick={() => void downloadQR(artwork.index)} className={action}>
                        <Download size={16} aria-hidden="true" /> QR
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!readOnly && available !== undefined && (
          <Link
            href={`${edit}?display=${available + 1}`}
            aria-label={`Add artwork to ${exhibition.name}`}
            className={`${action} ${artworks.length ? "mt-4" : ""}`}
          >
            <Plus size={18} aria-hidden="true" />
            {artworks.length ? "Add artwork" : "Add first artwork"}
          </Link>
        )}
        {readOnly && !artworks.length && <p>No artworks yet.</p>}
      </div>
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
  const [filter, setFilter] = useState<"All" | "Published" | "Drafts">("All");
  const [search, setSearch] = useState("");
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

  const term = search.trim().toLowerCase();
  const visible = (items ?? []).filter((item) => {
    if (filter !== "All" && item.published !== (filter === "Published")) return false;
    return !term || [item.name, item.tagline, ...item.slots.map((slot) => slot.title)]
      .some((value) => value?.toLowerCase().includes(term));
  });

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
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <div role="group" aria-label="Exhibition status" className="flex flex-wrap gap-x-5">
                {(["All", "Published", "Drafts"] as const).map((label) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={filter === label}
                    onClick={() => setFilter(label)}
                    className={`${action} text-[#655D54] aria-pressed:text-[#20201E] aria-pressed:underline`}
                  >
                    {label} ({label === "All" ? items.length : label === "Published" ? published : drafts})
                  </button>
                ))}
              </div>
              <input
                type="search"
                aria-label="Search exhibitions or artworks"
                placeholder="Search exhibitions or artworks"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-h-11 w-full min-w-0 border-b border-[#A69C8F] bg-transparent text-base placeholder:text-[#655D54] focus-visible:outline-2 focus-visible:outline-offset-4 sm:w-80"
              />
            </div>
            {!visible.length && (
              <div className="py-8">
                <p role="status">No exhibitions match those filters.</p>
                <button type="button" className={action} onClick={() => { setSearch(""); setFilter("All"); }}>
                  Clear filters
                </button>
              </div>
            )}
            {visible.map((item) => (
              <ExhibitionRow key={item.id} exhibition={item} readOnly={readOnly} />
            ))}
          </>
        ) : !creating ? (
          <div className="bg-[#E9E1D4] px-6 py-12 sm:p-10">

            <h3 className="font-display text-2xl">
              No exhibitions yet.
            </h3>

            {!readOnly && (
              <p className="mt-3 max-w-lg text-base leading-relaxed text-[#655D54]">
                Create an exhibition to upload your first artwork.
              </p>
            )}

          </div>
        ) : null}
      </div>

    </section>
  );
}