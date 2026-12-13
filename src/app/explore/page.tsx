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

      <div className="bg-[#25221F] px-6 py-16 text-[#F5F1E8] sm:px-8 lg:px-16 lg:py-24 2xl:px-20">

        {showcases.length > 0 && (
          <section className="mb-20">

            <div className="mb-10">
              <h2 className="font-display text-4xl">
                Products brought to life
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#C5B9AB]">
                Discover products from independent makers
                and experience them in augmented reality.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

              {showcases.map((showcase) => (
                <ShowcaseCard
                  key={showcase.id}
                  showcase={showcase}
                />
              ))}

            </div>

          </section>
        )}

        <ExternalExperiences />

      </div>
    </>
  );
}