import Link from "next/link";
import { ArrowUpRight, ArrowsClockwise, Cube, Eye, Heart, Trash } from "@phosphor-icons/react/dist/ssr";
import { formatPrice, type Showcase } from "@/lib/showcase-types";
import { showcaseScanId } from "@/lib/scan-types";
import ScanLink from "@/components/scan/ScanLink";

// Same visual language as explore/ModuleCard, but driven by seller uploads.
export default function ShowcaseCard({ showcase, onDelete, soldCount = 0 }: { showcase: Showcase; onDelete?: () => void; soldCount?: number }) {
  const excerpt = showcase.story.length > 110 ? `${showcase.story.slice(0, 110).trimEnd()}…` : showcase.story;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1a22] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_16px_48px_-16px_#00000099] motion-reduce:transform-none motion-reduce:transition-none">
      <Link href={`/showcase/${showcase.id}`} className="relative isolate block aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#3a3548] via-[#2a2634] to-[#14121a] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.045] motion-reduce:transform-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={showcase.image} alt={showcase.title} className="h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
        <Cube size={160} className="absolute -bottom-8 -right-8 rotate-[-12deg] text-white/10" aria-hidden="true" />
        <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-md">
          <Cube size={13} />
          {showcase.category}
        </span>
        <span className="absolute right-4 top-4 flex items-center gap-1.5">
          {soldCount > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#14121A]">
              Bought{soldCount > 1 ? ` ×${soldCount}` : ""}
            </span>
          )}
          {showcase.displayMode === "rotate" && (
            <span className="flex items-center gap-1 rounded-full border border-white/20 bg-black/35 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-md">
              <ArrowsClockwise size={11} /> 3D
            </span>
          )}
        </span>
        <span className="absolute inset-x-4 bottom-4 text-[10px] font-medium uppercase tracking-[0.18em] text-white">
          View in AR
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[9px] font-medium text-white/80">
            {showcase.ownerName.charAt(0)}
          </span>
          <span className="truncate text-[11px] text-[#b4afbd]">{showcase.ownerName}</span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-xl font-medium leading-7 tracking-tight text-[#f2efea]">{showcase.title}</h3>
          <span className="shrink-0 text-sm font-medium text-[#f2efea]">{formatPrice(showcase.price)}</span>
        </div>
        {showcase.tagline && <p className="mt-1 text-xs text-[var(--accent)]">{showcase.tagline}</p>}
        <p className="mt-2 mb-5 text-[13px] leading-5 text-[#b4afbd]">{excerpt}</p>
        <div className="mb-4"><ScanLink scanId={showcaseScanId(showcase.id)} title={showcase.title} /></div>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px]">
          <div className="flex items-center gap-3 text-[#b4afbd]">
            <span className="flex items-center gap-1"><Heart size={13} aria-hidden="true" />{showcase.likes}</span>
            <span className="flex items-center gap-1"><Eye size={13} aria-hidden="true" />{showcase.views}</span>
          </div>
          {onDelete ? (
            <button type="button" onClick={onDelete} className="flex items-center gap-1 text-[#b4afbd] transition-colors hover:text-red-400">
              <Trash size={13} /> Remove
            </button>
          ) : (
            <Link href={`/showcase/${showcase.id}`} className="flex items-center gap-1.5 font-medium text-[#f2efea] transition-colors hover:text-[var(--accent)]">
              Open showcase <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
