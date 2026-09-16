import { ArrowUpRight, BookOpen, Newspaper } from "@phosphor-icons/react/dist/ssr";
import { CardArtwork } from "@/components/explore/ModuleCard";
import type { ResourceEntry } from "@/lib/data";

export default function BlogCard({ post, tutorial = false }: { post: ResourceEntry; tutorial?: boolean }) {
  const Icon = tutorial ? BookOpen : Newspaper;

  return (
    <a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1a22] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_16px_48px_-16px_#00000099] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative isolate aspect-[4/3] overflow-hidden bg-stone-800">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.045] motion-reduce:transform-none motion-reduce:transition-none">
          <CardArtwork artwork={post.artwork} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
        <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-md">
          <Icon size={13} aria-hidden="true" />
          {post.category}
        </span>
        <span className="absolute inset-x-4 bottom-4 text-[10px] font-medium uppercase tracking-[0.18em] text-white">
          {tutorial ? "Learn. Create. Explore." : "Ideas for immersive worlds"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center gap-2 text-[11px] text-[#b4afbd]">
          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[9px] font-medium text-white/80" aria-hidden="true">M</span>
          Metasteps
        </div>
        <h2 className="text-xl font-medium leading-7 tracking-tight text-[#f2efea]">{post.title}</h2>
        <p className="mt-2 mb-5 text-[13px] leading-5 text-[#b4afbd]">{post.excerpt}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px]">
          <span className="text-[#b4afbd]">{tutorial ? "Step-by-step guide" : "From the Metasteps blog"}</span>
          <span className="flex items-center gap-1.5 font-medium text-[#f2efea] transition-colors group-hover:text-[var(--accent)] group-focus-visible:text-[var(--accent)]">
            {tutorial ? "Open tutorial" : "Read article"}
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </div>
        <span className="sr-only">Opens on Metasteps in a new tab.</span>
      </div>
    </a>
  );
}
