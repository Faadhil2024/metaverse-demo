"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "@phosphor-icons/react/dist/ssr";
import type { ScanProduct } from "@/lib/scan-types";

export default function SellerPanel({ seller, onClose }: { seller: ScanProduct["seller"]; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const joined = seller.joinedAt ? new Date(seller.joinedAt) : null;
  const joinedLabel = joined && Number.isFinite(joined.getTime())
    ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(joined)
    : null;

  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    return () => {
      element?.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text)] shadow-2xl backdrop:bg-black/65">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="font-display text-2xl">Meet the seller</h2>
        <button type="button" onClick={onClose} aria-label="Close seller details" className="rounded-full border border-[var(--border)] p-2"><X size={18} aria-hidden="true" /></button>
      </div>
      <p className="mt-5 break-words text-lg font-medium">{seller.name}</p>
      {joinedLabel && <p className="mt-2 text-sm text-[var(--text-muted)]">Joined {joinedLabel}</p>}
    </dialog>
  );
}
