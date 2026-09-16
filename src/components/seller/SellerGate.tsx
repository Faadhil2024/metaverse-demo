"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Clock, LockSimple, Spinner } from "@phosphor-icons/react/dist/ssr";
import { getSellerAccess, updateUser, useSession, type SellerAccess, type User } from "@/lib/auth";
import { useToast } from "@/components/ui/ToastProvider";

type Props = { children: (ctx: { user: User; access: SellerAccess; readOnly: boolean }) => React.ReactNode };

// Wraps seller-only pages: redirects guests, blocks buyers, and after the
// 7-day trial gates access behind adding a card (or cancel → read-only).
export default function SellerGate({ children }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const user = useSession();
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  if (user === undefined) {
    return <div className="mx-auto max-w-6xl px-6 py-20 text-[var(--text-muted)]">Loading...</div>;
  }
  if (user === null) return null;

  if (user.role !== "seller") {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="font-display text-3xl">This area is for entrepreneurs</h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Your account is set up for discovering products. Browse the showcases other creators have brought to life.
        </p>
        <Link href="/explore" className="mt-6 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[#14121A]">
          Explore showcases
        </Link>
      </div>
    );
  }

  const access = getSellerAccess(user);

  async function handleCancel() {
    setCanceling(true);
    try {
      await updateUser({ status: "canceled" });
      showToast("success", "Your trial has been canceled. Your showcases are now read-only.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Couldn't cancel.");
    } finally {
      setCanceling(false);
    }
  }

  if (access.state === "expired") {
    return (
      <div className="mx-auto max-w-lg px-6 py-24">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--accent)]">
            <Clock size={22} />
          </span>
          <h1 className="mt-5 font-display text-3xl">Your free trial has ended</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            Thanks for trying the showcase builder, {user.name.split(" ")[0]}. Add a card to keep your
            AR showcases live and pick the storage that fits your catalogue.
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/billing?plan=starter&mode=continue"
              className="flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95"
            >
              <CreditCard size={16} />
              Add a card to continue
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-[var(--border)] px-5 py-3 text-center text-sm transition-colors duration-150 hover:text-[var(--text)]"
            >
              Compare storage plans
            </Link>
            <button
              type="button"
              onClick={handleCancel}
              disabled={canceling}
              className="mt-2 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-60"
            >
              {canceling && <Spinner size={12} className="animate-spin" />}
              No thanks, cancel and keep my showcases read-only
            </button>
          </div>
        </div>
      </div>
    );
  }

  const readOnly = access.state === "canceled" || access.state === "unclaimed";

  return (
    <>
      {readOnly && access.state === "canceled" && (
        <div className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-2.5 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-2">
              <LockSimple size={14} />
              Your account is read-only. Existing showcases are kept but you can&apos;t publish new ones.
            </span>
            <Link href="/billing?plan=starter&mode=continue" className="text-[var(--accent)] hover:underline">
              Reactivate
            </Link>
          </div>
        </div>
      )}
      {children({ user, access, readOnly })}
    </>
  );
}
