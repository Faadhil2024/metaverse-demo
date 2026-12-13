import ShowcaseCard from "@/components/showcase/ShowcaseCard";
import { listShowcases } from "@/lib/showcases";

import ExploreExhibitions from "@/components/explore/ExploreExhibitions";
import ExternalExperiences from "@/components/explore/ExternalExperiences";

export const dynamic = "force-dynamic";

export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    sort?: string | string[];
  }>;
}) {
  const params = await searchParams;

  const query =
    typeof params.q === "string"
      ? params.q.trim().slice(0, 120)
      : "";

  const sort = params.sort === "name" ? "name" : "recent";

  const showcases = await listShowcases().catch(() => []);

  return (
    <>
      <ExploreExhibitions query={query} sort={sort} />

      {showcases.length > 0 && (
        <section
          aria-labelledby="independent-artworks"
          className="bg-[#F5F1E8] px-6 py-16 text-[#20201E] sm:px-8 lg:px-16 lg:py-24 2xl:px-20"
        >
          <div className="mb-10">

            <h2
              id="independent-artworks"
              className="font-display text-4xl font-normal tracking-tight sm:text-5xl"
            >
              Independent artworks
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#655D54]">
              Discover individual pieces from independent
              artists and makers.
            </p>

          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {showcases.map((showcase) => (
              <ShowcaseCard
                key={showcase.id}
                showcase={showcase}
                appearance="editorial"
              />
            ))}

          </div>
        </section>
      )}

      <div className="bg-[#25221F] px-6 py-16 text-[#F5F1E8] sm:px-8 lg:px-16 lg:py-24 2xl:px-20">
        <ExternalExperiences />
      </div>
    </>
  );
}