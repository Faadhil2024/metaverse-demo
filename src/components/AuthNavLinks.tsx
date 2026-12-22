"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { logout, useSession } from "@/lib/auth";

export default function AuthNavLinks({
  transparent = false,
  onNavigate,
}: {
  transparent?: boolean;
  onNavigate?: () => void;
}) {
  const user = useSession();
  const router = useRouter();

  const linkClass =
    "inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4";

  const buttonClass = `inline-flex items-center justify-center whitespace-nowrap rounded-md px-5 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${
    transparent
      ? "bg-[#F5F1E8] text-[#20201E] hover:bg-white"
      : "bg-[#20201E] text-[#F5F1E8] hover:bg-[#44403A]"
  }`;

  if (user === undefined) return <div aria-hidden="true" className="h-11" />;

  if (user) {
    const seller = user.role === "seller";

    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">

        {!seller && (
          <span className="max-w-32 truncate text-sm font-medium">{user.name}</span>
        )}
        {seller && (
          <>
            <Link
              href="/pricing"
              onClick={onNavigate}
              className={linkClass}
            >
              Pricing
            </Link>

            <Link
              href="/dashboard"
              onClick={onNavigate}
              className={buttonClass}
            >
              Dashboard
            </Link>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            logout();
            onNavigate?.();
            router.replace("/");
          }}
          className={linkClass}
        >
          Log out
        </button>

      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-5">

      <Link
        href="/login"
        onClick={onNavigate}
        className={linkClass}
      >
        Log in
      </Link>

      <Link
        href="/signup"
        onClick={onNavigate}
        className={buttonClass}
      >
        Sign up
      </Link>

    </div>
  );
}