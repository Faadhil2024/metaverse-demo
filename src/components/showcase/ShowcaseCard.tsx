import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  Heart,
  Trash,
} from "@phosphor-icons/react/dist/ssr";

import { formatPrice, type Showcase } from "@/lib/showcase-types";
import { showcaseScanId } from "@/lib/scan-types";

type ShowcaseCardProps = {
  showcase: Showcase;
  onDelete?: () => void;
  soldCount?: number;
  appearance?: "dashboard" | "editorial";
};

export default function ShowcaseCard({
  showcase,
  onDelete,
  soldCount = 0,
  appearance = "dashboard",
}: ShowcaseCardProps) {
  const editorial = appearance === "editorial";

  const text = editorial
    ? "text-[#20201E]"
    : "text-[#F5F1E8]";

  const muted = editorial
    ? "text-[#655D54]"
    : "text-[#C5B9AB]";

  const href = `/showcase/${showcase.id}`;

  return (
    <article className={`min-w-0 ${text}`}>

      {/* Artwork */}
      <Link
        href={href}
        className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <div
          className={`aspect-[4/5] overflow-hidden ${
            editorial ? "bg-[#E9E1D4]" : "bg-[#25221F]"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={showcase.image}
            alt={showcase.title}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.025]"
          />
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">

          <h3 className="min-w-0 break-words text-lg font-medium leading-snug sm:text-xl">
            {showcase.title}
          </h3>

          <ArrowUpRight
            size={18}
            aria-hidden="true"
            className="mt-1 shrink-0"
          />

        </div>
      </Link>

      {/* Artist and price */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">

        <p className={`text-sm ${muted}`}>
          {showcase.ownerName}
        </p>

        <p className="text-sm font-medium tabular-nums">
          {formatPrice(showcase.price)}
        </p>

      </div>

      {/* AR entry */}
      <Link
        href={`/scan/${encodeURIComponent(
          showcaseScanId(showcase.id)
        )}`}
        className={`mt-3 inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 ${
          editorial ? "text-[#855135]" : "text-[#D8AE92]"
        }`}
      >
        Experience in AR
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>

      {/* Seller-only information */}
      {!editorial && (
        <div className="mt-5">

          <div className={`flex flex-wrap items-center gap-4 text-sm ${muted}`}>

            <span className="inline-flex items-center gap-1.5">
              <Eye size={16} aria-hidden="true" />
              {showcase.views} views
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Heart size={16} aria-hidden="true" />
              {showcase.likes} likes
            </span>

            {soldCount > 0 && (
              <span>{soldCount} sold</span>
            )}

          </div>

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="mt-4 inline-flex items-center gap-2 text-sm text-[#D8AE92] transition-colors hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Trash size={16} aria-hidden="true" />
              Remove artwork
            </button>
          )}

        </div>
      )}

    </article>
  );
}