"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { label: "All resources", href: "/resources" },
  { label: "Further reading", href: "/resources/blog" },
  { label: "Tutorials", href: "/resources/tutorials" },
  { label: "FAQ", href: "/resources/faq" },
];

export default function ResourcesDropdown({
  mobile,
  onNavigate,
}: {
  mobile: boolean;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const path = usePathname();

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex min-h-11 items-center gap-2 underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 ${mobile ? "font-display text-3xl" : "text-sm font-medium"} ${path.startsWith("/resources") ? "underline" : ""}`}
      >
        Resources
        <ChevronDown size={17} aria-hidden="true"
          className={`transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <ul
        id={id}
        hidden={!open}
        className={mobile ? "mt-2 pl-2" : "absolute left-0 top-full mt-2 min-w-48 bg-[#F5F1E8] p-2 text-[#20201E] shadow-[0_8px_24px_#31271B26]"}
      >
        {items.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href ? "page" : undefined}
              onClick={() => { setOpen(false); onNavigate(); }}
              className="flex min-h-11 items-center px-3 text-base underline-offset-4 hover:bg-[#E9E1D4] focus-visible:outline-2 aria-[current=page]:underline"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
