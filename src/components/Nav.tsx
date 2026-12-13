"use client";

import { useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import ResourcesDropdown from "@/components/ResourcesDropdown";
import AuthNavLinks from "@/components/AuthNavLinks";

export default function Nav({
  transparent = false,
}: {
  transparent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const closeMenu = () => setOpen(false);

  const linkClass = (href: string) =>
    `whitespace-nowrap text-sm font-medium underline-offset-8 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 ${
      pathname === href || pathname.startsWith(`${href}/`)
        ? "underline"
        : ""
    }`;

  return (
    <header
      className={
        transparent
          ? `absolute inset-x-0 top-0 z-50 text-[#F5F1E8] ${
              open ? "bg-[#20201E] lg:bg-transparent" : ""
            }`
          : "sticky top-0 z-50 bg-[#F5F1E8] text-[#20201E]"
      }
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          closeMenu();
          menuButton.current?.focus();
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 px-6 py-5 sm:px-8 lg:flex-nowrap lg:px-16 2xl:px-20">

        {/* Wordmark */}
        <Link
          href="/"
          onClick={closeMenu}
          className="font-display shrink-0 text-2xl font-medium tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Metaverse
        </Link>

        {/* Mobile menu toggle */}
        <button
          ref={menuButton}
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
          className="flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 lg:hidden"
        >
          {open ? <X size={25} /> : <Menu size={25} />}
        </button>

        <div
          id={menuId}
          className={`${
            open ? "flex" : "hidden"
          } w-full flex-col gap-8 pt-6 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:justify-between lg:pt-0`}
        >
          <nav
            aria-label="Main navigation"
            className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:gap-8"
          >
            <Link
              href="/explore"
              onClick={closeMenu}
              className={linkClass("/explore")}
              aria-current={pathname === "/explore" ? "page" : undefined}
            >
              Explore
            </Link>

            <ResourcesDropdown
              transparent={transparent}
              onNavigate={closeMenu}
            />

            <Link
              href="/contact"
              onClick={closeMenu}
              className={linkClass("/contact")}
              aria-current={pathname === "/contact" ? "page" : undefined}
            >
              Contact us
            </Link>
          </nav>

          <AuthNavLinks
            transparent={transparent}
            onNavigate={closeMenu}
          />
        </div>

      </div>
    </header>
  );
}