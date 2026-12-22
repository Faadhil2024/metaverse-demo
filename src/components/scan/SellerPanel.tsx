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
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-sm max-h-[85svh] overflow-y-auto border-0 bg-[#F5F1E8] p-7 text-[#20201E] backdrop:bg-[#201D19]/60">
      <div className="flex items-center justify-between gap-4">
        <h2 id={titleId} className="font-display text-2xl">Meet the seller</h2>
        <button type="button" onClick={onClose} aria-label="Close seller details" className="flex size-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2"><X size={18} aria-hidden="true" /></button>
      </div>
      <p className="mt-5 break-words text-lg font-medium">{seller.name}</p>
      {joinedLabel && <p className="mt-2 text-sm text-[#655D54]">Joined {joinedLabel}</p>}
    </dialog>
  );
}
