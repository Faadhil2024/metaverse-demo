"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { label: "Blog", href: "/resources/blog" },
  { label: "FAQ", href: "/resources/faq" },
  { label: "Tutorials", href: "/resources/tutorials" },
];

export default function ResourcesDropdown({
  transparent = false,
  onNavigate,
}: {
  transparent?: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 ${
          pathname.startsWith("/resources") ? "underline" : ""
        }`}
      >
        Resources

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`transition-transform duration-200 motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        id={id}
        className={`${
          open ? "flex" : "hidden"
        } mt-4 min-w-44 flex-col gap-3 lg:absolute lg:left-0 lg:top-full lg:mt-3 lg:gap-1 lg:rounded-md lg:bg-[#F5F1E8] lg:p-2 lg:text-[#20201E] lg:shadow-lg`}
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className={`block rounded-sm px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 lg:hover:bg-[#E9E1D4] ${
              transparent
                ? "text-[#F5F1E8] lg:text-[#20201E]"
                : "text-[#655D54] lg:text-[#20201E]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}