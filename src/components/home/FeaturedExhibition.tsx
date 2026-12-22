"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  isFilledSlot,
  type Playground,
} from "@/lib/playground-types";

type ExhibitionState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; exhibition: Playground | null };

export default function FeaturedExhibition() {
  const [state, setState] = useState<ExhibitionState>({
    status: "loading",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadExhibition() {
      try {
        const response = await fetch("/api/playgrounds?limit=1", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load exhibition");
        }

        const data = await response.json();

        const exhibition = (
          data.playgrounds as Playground[]
        ).find((item) => item.published);

        setState({
          status: "ready",
          exhibition: exhibition ?? null,
        });
      } catch {
        if (!controller.signal.aborted) {
          setState({ status: "error" });
        }
      }
    }

    void loadExhibition();

    return () => controller.abort();
  }, []);

  const exhibition =
    state.status === "ready" ? state.exhibition : null;

  const slots = exhibition?.slots.filter(isFilledSlot) ?? [];

  return (
    <section
      aria-labelledby="featured-exhibition"
      className="bg-[#E9E1D4] px-6 py-16 text-[#20201E] sm:px-8 sm:py-20 lg:px-16 lg:py-24 2xl:px-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">

        <h2
          id="featured-exhibition"
          className="font-display max-w-3xl text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl"
        >
          Step inside an exhibition
        </h2>

        <Link
          href="/explore"
          className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          View all exhibitions
          <ArrowUpRight size={17} />
        </Link>

      </div>

      {state.status === "loading" && (
        <p
          role="status"
          className="mt-10 text-sm text-[#655D54]"
        >
          Loading exhibition...
        </p>
      )}

      {state.status === "error" && (
        <p
          role="status"
          className="mt-10 text-sm text-[#655D54]"
        >
          The exhibition is currently unavailable. Visit Explore
          to discover more.
        </p>
      )}

      {state.status === "ready" && !exhibition && (
        <p className="mt-10 text-[#655D54]">
          New exhibitions will appear here when published.
        </p>
      )}

      {exhibition && (
        <div className="mt-12">

          <div className="mb-8 flex flex-wrap [overflow-wrap:anywhere] items-end justify-between gap-6">

            <div>
              <h3 className="font-display text-3xl sm:text-4xl">
                {exhibition.name}
              </h3>

              <p className="mt-2 text-sm font-medium text-[#655D54]">
                {exhibition.ownerName}
              </p>

              {exhibition.tagline && (
                <p className="mt-3 max-w-lg leading-relaxed text-[#655D54]">
                  {exhibition.tagline}
                </p>
              )}
            </div>

            <Link
              href={`/playground/${exhibition.id}`}
              className="inline-flex items-center gap-3 rounded-md bg-[#20201E] px-6 py-3.5 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#3C3832] focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Enter exhibition
              <ArrowRight size={18} />
            </Link>

          </div>

          <div
            className={`grid gap-8 sm:gap-5 ${
              slots.length >= 3
                ? "sm:grid-cols-2 lg:grid-cols-3"
                : slots.length === 2
                  ? "sm:grid-cols-2"
                  : "grid-cols-1"
            }`}
          >
            {slots.map((slot) => (
              <Link
                key={slot.index}
                href={`/playground/${exhibition.id}/product/${slot.index}`}
                className="group block min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <Image
                  src={slot.image.dataUrl}
                  alt={slot.title}
                  width={slot.image.width}
                  height={slot.image.height}
                  unoptimized
                  className="block h-auto w-full"
                />

                <div className="mt-4 flex items-center justify-between gap-3">

                  <h4 className="min-w-0 text-lg font-medium [overflow-wrap:anywhere] sm:text-xl">
                    {slot.title}
                  </h4>

                  <ArrowUpRight
                    size={18}
                    className="shrink-0 transition-colors group-hover:text-[#B85C38]"
                  />

                </div>
              </Link>
            ))}
          </div>

        </div>
      )}
        </section>
          );
}

    