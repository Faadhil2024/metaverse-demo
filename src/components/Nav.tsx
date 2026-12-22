"use client";

import { useEffect, useId, useRef } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ResourcesDropdown from "@/components/ResourcesDropdown";
import AuthNavLinks from "@/components/AuthNavLinks";

const links = [
  { href: "/explore", label: "Exhibitions" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/contact", label: "Contact" },
];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4";

export default function Nav({ transparent = false }: { transparent?: boolean }) {
  const pathname = usePathname();
  const panel = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = panel.current;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => dialog?.close();
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
      close();
    };
  }, [pathname]);

  function navigation(mobile: boolean) {
    return (
      <nav
        aria-label="Main navigation"
        className={mobile ? "flex flex-col items-start gap-3" : "flex items-center gap-6 xl:gap-9"}
      >
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={mobile ? () => panel.current?.close() : undefined}
            aria-current={pathname === href ? "page" : undefined}
            className={`inline-flex min-h-11 items-center whitespace-nowrap underline-offset-8 hover:underline aria-[current=page]:underline ${focus} ${mobile ? "font-display text-3xl" : "text-sm font-medium"}`}
          >
            {label}
          </Link>
        ))}
        <ResourcesDropdown
          mobile={mobile}
          onNavigate={() => panel.current?.close()}
        />
      </nav>
    );
  }

  return (
    <header className={transparent
      ? "absolute inset-x-0 top-0 z-50 bg-gradient-to-b from-black/60 to-transparent text-[#F5F1E8]"
      : "sticky top-0 z-50 border-b border-[#D8CFC1] bg-[#F5F1E8] text-[#20201E]"}>
      <div className="flex items-center justify-between gap-6 px-6 py-3 sm:px-8 lg:px-12 lg:py-4 xl:px-16 2xl:px-20">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}
          className={`font-display text-3xl font-medium tracking-tight ${focus}`}>
          Metaverse
        </Link>
        <div className="hidden flex-1 items-center justify-between gap-5 lg:flex xl:pl-6">
          {navigation(false)}
          <AuthNavLinks transparent={transparent} />
        </div>
        <button
          type="button"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          aria-controls={id}
          onClick={() => panel.current?.showModal()}
          className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium lg:hidden ${focus}`}
        >
          Menu <Menu size={21} aria-hidden="true" />
        </button>
      </div>

      <dialog
        ref={panel}
        id={id}
        aria-label="Site menu"
        data-lenis-prevent=""
        onClick={(event) => {
          if (event.target === event.currentTarget) panel.current?.close();
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md overflow-y-auto overscroll-contain bg-[#F5F1E8] p-0 text-[#20201E] backdrop:bg-[#201D19]/55"
      >
        <div className="flex min-h-full flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="mb-8 flex items-center justify-between gap-3">
            <Link href="/" onClick={() => panel.current?.close()} className={`font-display text-3xl tracking-tight ${focus}`}>
              Metaverse
            </Link>
            <button type="button" aria-label="Close navigation" onClick={() => panel.current?.close()}
              className={`flex size-11 items-center justify-center ${focus}`}>
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          {navigation(true)}
          <div className="mt-auto pt-10">
            <div className="border-t border-[#CFC4B6] pt-5">
              <AuthNavLinks onNavigate={() => panel.current?.close()} />
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}
