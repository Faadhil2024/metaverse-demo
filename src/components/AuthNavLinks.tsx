"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SquaresFour } from "@phosphor-icons/react/dist/ssr";
import { logout, useSession } from "@/lib/auth";

export default function AuthNavLinks({ transparent = false }: { transparent?: boolean }) {
  const user = useSession();
  const router = useRouter();

  const muted = transparent ? "text-white/80 hover:text-white" : "text-[var(--text-muted)] hover:text-[var(--text)]";
  const solid = transparent ? "bg-white text-black" : "bg-[var(--accent)] text-[#14121A]";

  if (user) {
    const seller = user.role === "seller";
    return (
      <div className="flex items-center gap-4">
        {seller && (
          <Link href="/pricing" className={`hidden text-sm transition-colors duration-150 sm:block ${muted}`}>
            Pricing
          </Link>
        )}
        <span className={`hidden items-center gap-2 text-xs sm:flex ${transparent ? "text-white/70" : "text-[var(--text-muted)]"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-medium ${transparent ? "bg-white/20 text-white" : "bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]"}`}>
            {user.name.charAt(0)}
          </span>
          {user.name.split(" ")[0]}
        </span>
        <Link
          href={seller ? "/dashboard" : "/explore"}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-transform duration-100 active:scale-95 ${solid}`}
        >
          {seller && <SquaresFour size={15} weight="bold" />}
          {seller ? "Dashboard" : "Explore"}
        </Link>
        <button type="button" onClick={() => { logout(); router.push("/"); }} className={`text-sm transition-colors duration-150 ${muted}`}>
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link href="/login" className={`text-sm transition-colors duration-150 active:scale-95 ${muted}`}>
        Log in
      </Link>
      <Link href="/signup" className={`rounded-full px-4 py-2 text-sm font-medium transition-transform duration-100 active:scale-95 ${solid}`}>
        Get started
      </Link>
    </div>
  );
}
