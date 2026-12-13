import { ArrowUpRight } from "lucide-react";
import { modules } from "@/lib/data";
import { CardArtwork } from "@/components/explore/ModuleCard";

export default function ExternalExperiences() {
  return (
    <section aria-labelledby="external-experiences">

      <div className="mb-10 flex flex-wrap items-end justify-between gap-5">

        <div>
          <h2
            id="external-experiences"
            className="font-display text-4xl font-normal tracking-tight sm:text-5xl"
          >
            Beyond Metaverse
          </h2>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#C5B9AB]">
            Explore immersive experiences from other
            creative platforms.
          </p>
        </div>

        <p className="text-sm font-medium text-[#C5B9AB]">
          {modules.length} external experiences
        </p>

      </div>

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">

        {modules.map((module) => (
          <a
            key={module.id}
            href={module.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group grid min-w-0 grid-cols-[96px_minmax(0,1fr)] items-start gap-4 focus-visible:outline-2 focus-visible:outline-offset-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6 2xl:grid-cols-[200px_minmax(0,1fr)]"
          >

            <div className="aspect-[4/3] overflow-hidden">
              <CardArtwork artwork={module.id} />
            </div>

            <div className="min-w-0">

              <div className="flex items-start justify-between gap-3">
                <h3 className="break-words text-lg font-medium sm:text-xl">
                  {module.name}
                </h3>

                <ArrowUpRight
                  size={18}
                  className="mt-1 shrink-0 transition-colors group-hover:text-[#E1C3AC]"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-2 text-sm font-medium leading-relaxed text-[#D4C5B7]">
                {module.category} · {module.author}
              </p>

              <p className="mt-2 text-sm leading-relaxed text-[#C5B9AB]">
                {module.description}
              </p>

            </div>

            <span className="sr-only">
              Opens on an external platform in a new tab.
            </span>

          </a>
        ))}

      </div>

    </section>
  );
}