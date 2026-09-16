"use client";

import { useId, useState } from "react";
import Link from "next/link";

const items = [
  { label: "Blog", href: "/resources/blog" },
  { label: "FAQ", href: "/resources/faq" },
  { label: "Tutorials", href: "/resources/tutorials" },
];

export default function ResourcesDropdown({ transparent = false }: { transparent?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          event.currentTarget.querySelector("button")?.focus();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`transition-colors duration-150 ${
          transparent ? "hover:text-white" : "hover:text-[var(--text)]"
        }`}
      >
        Resources
      </button>

      {open && (
        <div id={id} className="absolute left-0 top-full pt-3">
          <div className="flex w-44 flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg)] hover:text-[var(--text)] focus-visible:bg-[var(--bg)] focus-visible:text-[var(--text)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
