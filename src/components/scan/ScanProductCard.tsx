"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CaretDown, CaretUp } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import type { ScanProduct } from "@/lib/scan-types";

export function scanPrice(price: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(price));
}

type Props = {
  product: ScanProduct;
  inView: boolean;
  expanded: boolean;
  onToggle: () => void;
  onMeetSeller: () => void;
};

export default function ScanProductCard({
  product,
  expanded,
  inView,
  onToggle,
  onMeetSeller,
}: Props) {
  const storyId = useId();
  const reducedMotion = useReducedMotion();
  const { showToast } = useToast();
  const Caret = expanded ? CaretDown : CaretUp;

  return (
    <motion.aside
      aria-label={`Recognized product: ${product.title}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: reducedMotion ? 0 : 0.22, ease: "easeOut" }}
      className="fixed inset-x-0 bottom-0 z-30 max-h-[min(72svh,calc(100svh-6rem))] overflow-y-auto overscroll-contain bg-[#F5F1E8] px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-5 text-[#20201E] shadow-[0_-4px_30px_#231B151F] sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[min(28rem,45vw)] sm:px-7 sm:pb-4 sm:pt-7"
    >
      <h2 className={`font-display break-words text-3xl leading-[1.1] tracking-tight sm:text-4xl ${expanded ? "" : "line-clamp-2"}`}>
        {product.title}
      </h2>
      <p className="mt-2 break-words text-base text-[#655D54]">
        By {product.seller.name}
      </p>

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={storyId}
        onClick={onToggle}
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-base font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {expanded ? "Close story" : "Read story"}
        <Caret size={16} aria-hidden="true" />
      </button>

      <p
        id={storyId}
        className={`whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere] ${expanded ? "mt-1" : "line-clamp-2 text-[#655D54]"}`}
      >
        {product.story}
      </p>

      {expanded && !inView && (
        <p role="status" className="mt-3 text-sm text-[#655D54]">Artwork out of view. Camera still on.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-[#D5CABB] pt-1 text-sm font-medium">
        <button
          type="button"
          onClick={onMeetSeller}
          className="min-h-11 whitespace-nowrap underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Meet seller
        </button>
        <div className="flex min-w-0 items-center gap-3">
          <span className="break-all tabular-nums text-[#655D54]">{scanPrice(product.price)}</span>
          <button
            type="button"
            onClick={() => showToast("error", "Checkout isn't enabled in this demo")}
            className="min-h-11 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Buy
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
