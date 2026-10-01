"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShoppingBag } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { type PlaygroundSlot } from "@/lib/playground-types";
import { useFitText } from "./useFitText";
import Link from "next/link";
import ScanLink from "@/components/scan/ScanLink";

type Props = { slot: PlaygroundSlot | null; scanId?: string; productHref?: string };

function Contents({ slot, scanId, productHref }: Props & { slot: PlaygroundSlot }) {
  const storyRef = useFitText(slot.story ?? "");
  const { showToast } = useToast();
  return (
    <>
      <div className="shrink-0">
        <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Inside this playground</p>
        <h2 className="break-words font-display text-xl leading-tight">{slot.title}</h2>
        <p className="mt-2 text-lg tabular-nums">{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(slot.price))}</p>
      </div>
      <p ref={storyRef} className="min-h-0 shrink overflow-hidden whitespace-pre-wrap break-words text-base leading-[1.45] text-[var(--text-muted)] [overflow-wrap:anywhere]" />
      <button type="button" onClick={() => showToast("success", "Checkout isn't enabled in this demo")} className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
        <ShoppingBag size={18} /> Buy
      </button>
      {scanId && <div className="flex shrink-0 flex-wrap items-center gap-3"><ScanLink scanId={scanId} title={slot.title} />{productHref && <Link href={productHref} className="text-xs text-[var(--accent)] underline underline-offset-4">Product details & QR</Link>}</div>}
    </>
  );
}

export default function InfoPanel({ slot, scanId, productHref }: Props) {
  const reducedMotion = useReducedMotion();
  return (
    <AnimatePresence>
      {slot && <motion.aside key={slot.index} data-playground-info aria-label={`Product details: ${slot.title}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.15 }} className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex max-h-[60dvh] w-[clamp(280px,28vw,380px)] max-w-[calc(100vw-2rem)] flex-col gap-4 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)]/95 p-5 shadow-2xl backdrop-blur-md">
        <Contents slot={slot} scanId={scanId} productHref={productHref} />
      </motion.aside>}
    </AnimatePresence>
  );
}
