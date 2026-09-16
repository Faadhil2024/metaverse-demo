import Link from "next/link";
import { Sparkle } from "@phosphor-icons/react/dist/ssr";
import ResourcesDropdown from "@/components/ResourcesDropdown";
import AuthNavLinks from "@/components/AuthNavLinks";

export default function Nav({ transparent = false }: { transparent?: boolean }) {
  return (
    <header
      className={
        transparent
          ? "absolute inset-x-0 top-0 z-30 bg-transparent"
          : "sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-md"
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className={`flex items-center gap-2 font-display text-lg ${
            transparent ? "text-white" : ""
          }`}
        >
          <Sparkle size={18} weight="fill" className="text-[var(--accent)]" />
          Metaverse
        </Link>

        <nav
          className={`hidden items-center gap-8 text-sm md:flex ${
            transparent ? "text-white/80" : "text-[var(--text-muted)]"
          }`}
        >
          <Link
            href="/explore"
            className={`transition-colors duration-150 ${
              transparent ? "hover:text-white" : "hover:text-[var(--text)]"
            }`}
          >
            Explore
          </Link>
          <ResourcesDropdown transparent={transparent} />
          <Link
            href="/contact"
            className={`transition-colors duration-150 ${
              transparent ? "hover:text-white" : "hover:text-[var(--text)]"
            }`}
          >
            Contact us
          </Link>
        </nav>

        <AuthNavLinks transparent={transparent} />
      </div>
    </header>
  );
}