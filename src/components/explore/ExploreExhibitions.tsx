import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { listPlaygrounds } from "@/lib/playgrounds";
import { isFilledSlot } from "@/lib/playground-types";
import { playgroundScanId } from "@/lib/scan-types";

type ExploreExhibitionsProps = {
  query?: string;
  sort?: "recent" | "name";
};

export default async function ExploreExhibitions({
  query = "",
  sort = "recent",
}: ExploreExhibitionsProps) {
  const allExhibitions = await listPlaygrounds().catch(() => null);

  const searchTerms = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const exhibitions =
    allExhibitions?.filter((exhibition) => {
      const artworkText = exhibition.slots
        .filter(isFilledSlot)
        .map((slot) => `${slot.title} ${slot.story}`)
        .join(" ");

      const searchableText = [
        exhibition.name,
        exhibition.ownerName,
        exhibition.tagline,
        artworkText,
      ]
        .join(" ")
        .toLowerCase();

      return searchTerms.every((term) =>
        searchableText.includes(term)
      );
    }) ?? null;

  if (sort === "name") {
    exhibitions?.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  return (
    <section className="bg-[#F5F1E8] px-5 py-10 sm:py-16 text-[#20201E] sm:px-8 lg:px-16 lg:py-24 2xl:px-20">

      <div className="grid items-end gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:gap-12">

        <h1 className="font-display text-5xl font-normal leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">
          Explore exhibitions
        </h1>

        <p className="max-w-lg text-base leading-relaxed text-[#655D54] lg:text-lg">
          Walk through interactive collections, discover
          the stories behind individual pieces and experience
          them in augmented reality.
        </p>

      </div>

      <form
  action="/explore"
  method="get"
  className="mt-8 grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
>
  <div className="col-span-full min-w-0 sm:col-auto">
    <label htmlFor="exhibition-search" className="sr-only">
      Search exhibitions
    </label>

    <input
      id="exhibition-search"
      type="search"
      name="q"
      defaultValue={query}
      placeholder="Search exhibitions, creators or artworks"
      maxLength={120}
      className="h-12 w-full rounded-md border border-[#CFC5B7] bg-transparent px-4 text-base text-[#20201E] placeholder:text-[#655D54] focus-visible:outline-2 focus-visible:outline-offset-2"
    />
  </div>

  <label htmlFor="exhibition-sort" className="sr-only">
    Sort exhibitions
  </label>

  <select
    id="exhibition-sort"
    name="sort"
    defaultValue={sort}
    className="h-12 min-w-0 rounded-md border border-[#CFC5B7] bg-[#F5F1E8] px-2 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
  >
    <option value="recent">Recently added</option>
    <option value="name">Name (A–Z)</option>
  </select>

  <button
    type="submit"
    className="h-12 rounded-md bg-[#20201E] px-6 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4"
  >
    Search
  </button>
</form>

{exhibitions !== null && (
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#655D54]">
    <p role="status">
      {exhibitions.length}{" "}
      {exhibitions.length === 1 ? "exhibition" : "exhibitions"} found
    </p>

    {(query || sort !== "recent") && (
      <Link
        href="/explore"
        className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        Clear search
      </Link>
    )}
  </div>
)}

      {exhibitions?.length === 0 && (
  <p className="mt-12 text-[#655D54]">
    {query
      ? "No exhibitions match your search. Try another keyword."
      : "Published exhibitions will appear here."}
  </p>
)}

      {exhibitions === null && (
        <p role="alert" className="mt-10 text-[#8B3528]">
          Exhibitions could not be loaded. Refresh the page to try again.
        </p>
      )}

      <div className="mt-10 space-y-12 lg:space-y-24">

        {exhibitions?.map((exhibition) => {
          const slots = exhibition.slots.filter(isFilledSlot);

          return (
            <article
              key={exhibition.id}
              className="grid items-start gap-8 xl:grid-cols-[minmax(0,0.7fr)_minmax(0,1.6fr)] xl:gap-12"
            >

              <div className="min-w-0">

                <h2 className="font-display break-words text-3xl font-normal leading-tight sm:text-4xl">
                  {exhibition.name}
                </h2>

                <p className="mt-3 text-base font-medium [overflow-wrap:anywhere]">
                  {exhibition.ownerName}
                </p>

                {exhibition.tagline && (
                  <p className="mt-4 max-w-md break-words text-base leading-relaxed text-[#655D54]">
                    {exhibition.tagline}
                  </p>
                )}

                <p className="mt-6 text-sm font-medium text-[#655D54]">
                  {slots.length} {slots.length === 1 ? "piece" : "pieces"}
                </p>

                <Link
                  href={`/playground/${exhibition.id}`}
                  className="mt-6 inline-flex items-center gap-3 rounded-md bg-[#20201E] px-6 py-3.5 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  Enter exhibition
                  <ArrowRight size={18} />
                </Link>

              </div>

              <div
                className={`grid min-w-0 gap-5 ${
                  slots.length >= 3
                    ? "sm:grid-cols-3"
                    : slots.length === 2
                      ? "sm:grid-cols-2"
                      : "grid-cols-1"
                }`}
              >

                {slots.map((slot) => (
                  <div key={slot.index} className="min-w-0">

                    <Link
                      href={`/playground/${exhibition.id}/product/${slot.index}`}
                      className="block focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <Image
                        src={slot.image.dataUrl}
                        alt={slot.title}
                        width={slot.image.width}
                        height={slot.image.height}
                        unoptimized
                        className="block h-auto w-full"
                      />

                      <div className="mt-4 flex items-start justify-between gap-3">
                        <h3 className="min-w-0 text-base font-medium [overflow-wrap:anywhere] sm:text-lg">
                          {slot.title}
                        </h3>

                        <ArrowUpRight
                          size={18}
                          className="mt-1 shrink-0"
                        />
                      </div>
                    </Link>

                    <Link
                      href={`/scan/${playgroundScanId(
                        exhibition.id,
                        slot.index
                      )}`}
                      aria-label={`Scan ${slot.title} in AR`}
                      className="inline-flex min-h-11 items-center text-sm font-medium text-[#855135] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      Experience in AR
                    </Link>

                  </div>
                ))}

              </div>

            </article>
          );
        })}

      </div>

    </section>
  );
}