"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { preparePlaygroundScanPublication } from "@/lib/scan-publish-client";
import dynamic from "next/dynamic";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpRight,
} from "@phosphor-icons/react/dist/ssr";

import { useSession } from "@/lib/auth";

import {
  MAX_DISPLAYS,
  isFilledSlot,
  type Playground,
  type PlaygroundSlot,
} from "@/lib/playground-types";

import { useToast } from "@/components/ui/ToastProvider";
import SlotDrawer from "./SlotDrawer";
import InfoPanel from "./InfoPanel";
import { playgroundScanId } from "@/lib/scan-types";

const PlaygroundHall = dynamic(
  () => import("./PlaygroundHall"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
        Opening the hall...
      </div>
    ),
  }
);

const VisitorGallery = dynamic(
  () => import("./VisitorGallery"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-[#20201E] text-[#F5F1E8]">
        Opening the exhibition...
      </div>
    ),
  }
);

type Props = {
  id: string;
  ownerMode?: boolean;
  initialDisplay?: number | null;
};

export default function PlaygroundExperience({
  id,
  ownerMode = false,
  initialDisplay = null,
}: Props) {
  const user = useSession();
  const { showToast } = useToast();

  const [playground, setPlayground] =
    useState<Playground | null>(null);

  const [error, setError] = useState("");

  const [wall, setWall] = useState(0);
  const [selected, setSelected] =
    useState<number | null>(null);

  const [inspected, setInspected] =
    useState<number | null>(null);

  const [preview, setPreview] =
    useState<PlaygroundSlot | null>(null);

  const [saving, setSaving] = useState(false);
  const [preparingAR, setPreparingAR] = useState("");
  const [moved, setMoved] = useState(false);

  const publishing = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => publishing.current?.abort();
  }, []);

  const email =
    ownerMode && user?.role === "seller"
      ? user.email
      : null;

  const readOnly = user?.status === "canceled";
  const canEdit =
    ownerMode &&
    user?.role === "seller" &&
    !readOnly &&
    playground?.ownerEmail.toLowerCase() ===
      user.email.toLowerCase();

  useEffect(() => {
    if (ownerMode && !email) return;

    const controller = new AbortController();

    async function load() {
      try {
        const query = ownerMode
          ? `?ownerEmail=${encodeURIComponent(email!)}`
          : "";

        const response = await fetch(
          `/api/playgrounds/${encodeURIComponent(id)}${query}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ?? "Couldn't open this playground."
          );
        }

        if (controller.signal.aborted) return;
        setPlayground(data.playground);
        if (ownerMode && email && initialDisplay !== null &&
            data.playground.ownerEmail.toLowerCase() === email.toLowerCase() &&
            !readOnly) {
          setWall(Math.floor(initialDisplay / 3));
          setSelected(initialDisplay);
        }
      } catch (failure) {
        if (controller.signal.aborted) return;

        const message =
          failure instanceof Error
            ? failure.message
            : "Couldn't open this playground.";

        setError(message);
        showToast("error", message);
      }
    }

    void load();

    return () => controller.abort();
  }, [id, ownerMode, email, showToast, initialDisplay, readOnly]);

  const closeDrawer = useCallback(() => {
    setSelected(null);
    setPreview(null);
  }, []);

  const onMove = useCallback(() => {
    setMoved(true);
  }, []);

  const selectSlot = useCallback(
    (index: number) => {
      if (publishing.current) return;

      if (canEdit) {
        setSelected(index);
        setPreview(null);
      } else {
        setInspected(index);
      }
    },
    [canEdit]
  );

  async function update(
    patch: Partial<Pick<Playground, "slots" | "published">>,
    success: string
  ) {
    if (publishing.current) return false;

    if (!canEdit || !email) {
      showToast(
        "error",
        "Only the active seller who owns this playground can edit it."
      );

      return false;
    }

    setSaving(true);

    const controller = new AbortController();

    publishing.current = controller;

    try {
      const next = playground
        ? { ...playground, ...patch }
        : null;

      const prepared = next?.published
        ? await preparePlaygroundScanPublication(
            next,
            setPreparingAR,
            controller.signal
          )
        : {};

      const response = await fetch(
        `/api/playgrounds/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ownerEmail: email,
            ...patch,
            ...prepared,
          }),
          signal: controller.signal,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Couldn't save your playground."
        );
      }

      setPlayground(data.playground);

      showToast("success", success);

      return true;
    } catch (failure) {
      if (!controller.signal.aborted) {
        showToast(
          "error",
          failure instanceof Error
            ? failure.message
            : "Couldn't save your playground."
        );
      }

      return false;
    } finally {
      publishing.current = null;
      setPreparingAR("");
      setSaving(false);
    }
  }

  async function saveSlot(slot: PlaygroundSlot) {
    if (!playground) return false;

    const slots: Playground["slots"] = [
      ...playground.slots,
    ];

    while (slots.length <= slot.index || slots.length % 3 !== 0) {
      slots.push({ index: slots.length });
    }
    slots[slot.index] = slot;

    const unpublish =
      playground.published && !slots.some(isFilledSlot);

    return update(
      {
        slots,
        ...(unpublish ? { published: false } : {}),
      },
      unpublish
        ? "Display cleared. Your empty playground is now unpublished."
        : isFilledSlot(slot)
          ? "Display saved."
          : "Display cleared."
    );
  }

  if (ownerMode && user === undefined) {
    return (
      <div className="p-12 text-center text-[var(--text-muted)]">
        Loading your session...
      </div>
    );
  }

  if (ownerMode && (!user || user.role !== "seller")) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">

        <h1 className="font-display text-3xl">
          Seller access required
        </h1>

        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Sign in as an entrepreneur to edit your playground.
        </p>

        <Link
          href={user ? "/explore" : "/login"}
          className="mt-6 inline-block text-[var(--accent)]"
        >
          {user ? "Explore playgrounds" : "Sign in"}
        </Link>

      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">

        <h1 className="font-display text-3xl">
          Playground unavailable
        </h1>

        <p className="mt-3 text-sm text-[var(--text-muted)]">
          {error}
        </p>

        <Link
          href={ownerMode ? "/dashboard" : "/explore"}
          className="mt-6 inline-block text-[var(--accent)]"
        >
          Go back
        </Link>

      </div>
    );
  }

  if (!playground) {
    return (
      <div className="p-12 text-center text-[var(--text-muted)]">
        Loading playground...
      </div>
    );
  }

  const slots: Playground["slots"] = [
    ...playground.slots,
  ];

  while (slots.length < MAX_DISPLAYS) slots.push({ index: slots.length });
  if (preview) {
    slots[preview.index] = preview;
  }

  const count = playground.slots.filter(isFilledSlot).length;

  // Visitors enter the curved gallery by default.
  // Creators continue using the original exhibition editor.
  if (!ownerMode) {
  return <VisitorGallery exhibition={playground} />;
}

  return (
    <section className="relative flex h-dvh flex-col overflow-hidden bg-[#20201E]">

      {/* Exhibition toolbar */}
      <header
        inert={selected !== null}
        className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-4 bg-[#F5F1E8] px-4 py-3 text-[#20201E] sm:px-6 lg:px-8"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">

          <Link
            href={ownerMode ? "/dashboard" : "/explore"}
            aria-label={
              ownerMode
                ? "Back to dashboard"
                : "Back to Explore"
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center transition-colors hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <ArrowLeft size={21} aria-hidden="true" />
          </Link>

          <div className="min-w-0">

            <h1 className="font-display truncate text-xl sm:text-2xl">
              {playground.name}
            </h1>

            <p className="mt-1 hidden truncate text-sm text-[#655D54] sm:block">
              {playground.tagline ||
                `An exhibition by ${playground.ownerName}`}
            </p>

          </div>
        </div>

        {ownerMode ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-5">

            <div className="text-sm">

              <p
                className={
                  playground.published
                    ? "font-medium text-[#456247]"
                    : "font-medium text-[#655D54]"
                }
              >
                {playground.published
                  ? "Published"
                  : "Draft"}
              </p>

              <p className="text-[#655D54]">
                {count}/{MAX_DISPLAYS} displays
              </p>

            </div>

            {playground.published && (
              <Link
                href={`/playground/${id}`}
                className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                View live
                <ArrowUpRight
                  size={15}
                  aria-hidden="true"
                />
              </Link>
            )}

            <button
              type="button"
              disabled={
                saving ||
                !canEdit ||
                (!playground.published && count === 0)
              }
              onClick={() =>
                void update(
                  { published: !playground.published },
                  playground.published
                    ? "Exhibition unpublished."
                    : "Exhibition published. Find it in Explore."
                )
              }
              className="whitespace-nowrap rounded-md bg-[#20201E] px-5 py-3 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : playground.published
                  ? "Unpublish"
                  : "Publish"}
            </button>

          </div>
        ) : null}

      </header>

      {/* Editor instructions */}
      {ownerMode && (
        <div className="shrink-0 bg-[#E9E1D4] px-4 py-2 text-sm text-[#655D54] sm:px-6 lg:px-8">
          {!canEdit
            ? "This exhibition is read-only."
            : count === 0
              ? "Select a display to add your first artwork. Add at least one artwork to publish."
              : "Select a display to edit its artwork and story."}
        </div>
      )}

      {preparingAR && (
        <p
          role="status"
          className="shrink-0 bg-[#20201E] px-4 py-3 text-sm text-[#F5F1E8] sm:px-6"
        >
          {preparingAR} Keep this page open until preparation finishes.
        </p>
      )}

      {/* Original walkable exhibition */}
      <div className="relative min-h-0 flex-1">

        <PlaygroundHall
          key={wall}
          wall={wall}
          slots={slots}
          ownerMode={Boolean(canEdit)}
          blocked={selected !== null || saving}
          onSelect={selectSlot}
          onInspect={setInspected}
          onMove={onMove}
        />

        {selected === null && (
          <InfoPanel
            slot={
              inspected !== null &&
              isFilledSlot(slots[inspected])
                ? slots[inspected]
                : null
            }
            scanId={
              playground.published && inspected !== null
                ? playgroundScanId(id, inspected)
                : undefined
            }
            productHref={
              playground.published && inspected !== null
                ? `/playground/${id}/product/${inspected}`
                : undefined
            }
          />
        )}

        <div
          aria-hidden={moved || selected !== null}
          className={`pointer-events-none absolute bottom-5 left-5 hidden max-w-[280px] bg-[#20201E]/90 px-4 py-3 text-sm leading-6 text-[#F5F1E8] transition-opacity duration-300 md:block ${
            moved || selected !== null
              ? "opacity-0"
              : "opacity-100"
          }`}
        >
          <p>Use WASD or arrow keys to move.</p>

          <p>
            {canEdit
              ? "Select a canvas or press E nearby to edit."
              : "Move closer to an artwork to explore its story."}
          </p>

        </div>

      </div>

      {/* Artwork display shortcuts */}
      {canEdit && (
        <div
          inert={selected !== null}
          className="shrink-0 bg-[#F5F1E8] px-4 py-4 text-[#20201E] sm:px-6 lg:px-8"
        >
          <div className="mb-2 flex gap-5" role="group" aria-label="Exhibition displays">
            {["Displays 1–3", "Displays 4–6"].map((label, index) => (
              <button
                type="button"
                key={label}
                disabled={saving}
                aria-pressed={wall === index}
                onClick={() => {
                  setInspected(null);
                  setWall(index);
                }}
                className="py-2 text-sm font-medium underline-offset-4 aria-pressed:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4">

            {slots.slice(wall * 3, wall * 3 + 3).map((slot) => (
              <button
                key={slot.index}
                type="button"
                disabled={saving}
                onClick={() => selectSlot(slot.index)}
                title={`Display ${slot.index + 1}: ${
                  slot.title || "Empty"
                }`}
                className="min-w-0 border border-[#C5B9AB] px-3 py-3 text-left text-sm transition-colors hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
              >
                <span className="block truncate font-medium">
                  Display {slot.index + 1}:{" "}
                  {slot.title || "Empty"}
                </span>
              </button>
            ))}

          </div>
        </div>
      )}

      {selected !== null && canEdit && (
        <SlotDrawer
          key={selected}
          slot={playground.slots[selected] ?? { index: selected }}
          lastFilled={
            count === 1 &&
            isFilledSlot(playground.slots[selected])
          }
          published={playground.published}
          onPreview={setPreview}
          onSave={saveSlot}
          onClose={closeDrawer}
        />
      )}

    </section>
  );
}