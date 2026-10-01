"use client";

import { motion, useReducedMotion } from "motion/react";
import { ShoppingBag } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { useFitText } from "@/components/playground/useFitText";
import type { ScanProduct } from "@/lib/scan-types";

export function scanPrice(price: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(price));
}

export default function ScanProductCard({ product, onMeetSeller }: { product: ScanProduct; onMeetSeller: () => void }) {
  const storyRef = useFitText(product.story);
  const reducedMotion = useReducedMotion();
  const { showToast } = useToast();
  return (
    <motion.aside aria-label={`Recognized product: ${product.title}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: reducedMotion ? 0 : 0.18 }} className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-h-[60dvh] max-w-md flex-col gap-3 overflow-hidden rounded-2xl border border-white/20 bg-[#14121a]/95 p-5 text-[#f2efea] shadow-2xl backdrop-blur-md">
      <div className="shrink-0">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Product recognized</p>
        <h2 className="mt-2 break-words font-display text-2xl leading-tight">{product.title}</h2>
        <p className="mt-1 text-lg tabular-nums">{scanPrice(product.price)}</p>
      </div>
      <p ref={storyRef} className="min-h-0 shrink overflow-hidden whitespace-pre-wrap break-words text-base leading-[1.45] text-[#b4afbd] [overflow-wrap:anywhere]" />
      <p className="shrink-0 truncate text-xs text-[#b4afbd]">By {product.seller.name}</p>
      <div className="flex shrink-0 flex-wrap gap-2">
        <button type="button" onClick={() => showToast("success", "Checkout isn't enabled in this demo")} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-medium text-[#14121a]"><ShoppingBag size={17} aria-hidden="true" />Buy</button>
        <button type="button" onClick={onMeetSeller} className="flex-1 rounded-full border border-white/25 px-4 py-3 text-sm">Meet seller</button>
      </div>
    </motion.aside>
  );
}
