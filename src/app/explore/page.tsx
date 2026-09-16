import { modules } from "@/lib/data";
import ModuleCard from "@/components/explore/ModuleCard";
import ShowcaseCard from "@/components/showcase/ShowcaseCard";
import { listShowcases } from "@/lib/showcases";

export const dynamic = "force-dynamic";

export default async function Explore() {
  const showcases = await listShowcases().catch(() => []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      {showcases.length > 0 && (
        <section className="mb-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
                From our entrepreneurs
              </p>
              <h1 className="font-display text-4xl">Products brought to life</h1>
              <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
                Real products from real makers, each with its story. Open one to
                see it placed in a room.
              </p>
            </div>
            <div className="text-xs leading-5 text-[var(--text-muted)]">
              <p className="text-[var(--text)]">{showcases.length} live showcase{showcases.length === 1 ? "" : "s"}</p>
              <p>AR previews · Created by sellers</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {showcases.map((s) => (
              <ShowcaseCard key={s.id} showcase={s} />
            ))}
          </div>
        </section>
      )}

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
            Art beyond the canvas
          </p>
          {showcases.length > 0 ? (
            <h2 className="font-display text-4xl">Explore modules</h2>
          ) : (
            <h1 className="font-display text-4xl">Explore modules</h1>
          )}
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            Discover new ways to experience art, from immersive galleries to
            worlds in motion. Find your next experience and step inside.
          </p>
        </div>
        <div className="text-xs leading-5 text-[var(--text-muted)]">
          <p className="text-[var(--text)]">{modules.length} curated experiences</p>
          <p>Illustrated covers · Opens on external platforms</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((module) => (
          <ModuleCard key={module.id} module={module} />
        ))}
      </div>
    </div>
  );
}
