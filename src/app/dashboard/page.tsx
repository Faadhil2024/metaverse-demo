"use client";

import { useEffect, useState } from "react";
import { Plus, Cube } from "@phosphor-icons/react/dist/ssr";
import SellerGate from "@/components/seller/SellerGate";
import PlaygroundDashboard from "@/components/playground/PlaygroundDashboard";
import ClaimGuide from "@/components/seller/ClaimGuide";
import TrialStats from "@/components/seller/TrialStats";
import SalesList from "@/components/seller/SalesList";
import ShowcaseBuilder from "@/components/showcase/ShowcaseBuilder";
import ShowcaseCard from "@/components/showcase/ShowcaseCard";
import { useToast } from "@/components/ui/ToastProvider";
import type { Showcase } from "@/lib/showcase-types";
import type { Order } from "@/lib/order-types";
import { MAX_SHOWCASES, useSession, type User, type SellerAccess } from "@/lib/auth";

function Dashboard({ user, access, readOnly }: { user: User; access: SellerAccess; readOnly: boolean }) {
  const { showToast } = useToast();
  const [items, setItems] = useState<Showcase[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [building, setBuilding] = useState(false);

  useEffect(() => {
    fetch("/api/showcases", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { showcases: Showcase[] }) => setItems(d.showcases.filter((s) => s.ownerEmail.toLowerCase() === user.email.toLowerCase())))
      .catch(() => setItems([]));
    if (access.state !== "unclaimed") {
      fetch(`/api/orders?sellerEmail=${encodeURIComponent(user.email)}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { orders: Order[] }) => setOrders(d.orders ?? []))
        .catch(() => setOrders([]));
    }
  }, [user.email, access.state]);

  async function handleDelete(id: string) {
    const res = await fetch("/api/showcases", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ownerEmail: user.email }),
    });
    if (res.ok) {
      setItems((prev) => prev?.filter((s) => s.id !== id) ?? null);
      showToast("success", "Showcase removed.");
    } else showToast("error", "Couldn't remove that showcase.");
  }

  const count = items?.length ?? 0;
  const atLimit = count >= MAX_SHOWCASES;
  const storageMb = (items ?? []).reduce((sum, s) => sum + (s.image.length * 0.75) / 1024 / 1024, 0);
  const earnings = (orders ?? []).reduce((sum, o) => sum + o.sellerReceives, 0);
  const soldCount = (id: string) => (orders ?? []).filter((o) => o.showcaseId === id).length;
  const first = user.name.split(" ")[0];

  if (access.state === "unclaimed") {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Dashboard</p>
        <h2 className="mb-8 font-display text-3xl">Set up legacy showcases</h2>
        <ClaimGuide firstName={first} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Dashboard</p>
          <h2 className="font-display text-3xl">Your AR showcases, {first}</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Your AR showcases, at a glance.</p>
        </div>
        {!building && (
          <button
            type="button"
            onClick={() => (atLimit ? showToast("error", `You've used all ${MAX_SHOWCASES} showcase slots. Remove one to add another.`) : setBuilding(true))}
            disabled={readOnly}
            className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-transform duration-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} weight="bold" />
            New showcase
          </button>
        )}
      </div>

      <TrialStats access={access} showcases={count} storageMb={storageMb} sales={orders?.length ?? 0} earnings={earnings} />

      {building && !readOnly && (
        <div className="mb-12">
          <ShowcaseBuilder
            user={user}
            onClose={() => setBuilding(false)}
            onSaved={(s) => { setItems((prev) => [s, ...(prev ?? [])]); setBuilding(false); }}
          />
        </div>
      )}

      <SalesList orders={orders} />

      <h2 className="mb-5 font-display text-2xl">Your showcases</h2>
      {items === null ? (
        <div className="py-20 text-center text-sm text-[var(--text-muted)]">Loading your showcases...</div>
      ) : items.length === 0 && !building ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[var(--border)] py-24 text-center">
          <Cube size={40} className="text-[var(--text-muted)]" />
          <div>
            <h3 className="font-display text-lg">No showcases yet</h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Upload a product photo and tell its story to get started.</p>
          </div>
          {!readOnly && (
            <button type="button" onClick={() => setBuilding(true)} className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm hover:text-[var(--text)]">
              Create your first showcase
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <ShowcaseCard key={s.id} showcase={s} soldCount={soldCount(s.id)} onDelete={readOnly ? undefined : () => handleDelete(s.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const user = useSession();

  if (user?.role !== "seller") {
    return (
      <SellerGate>
        {(ctx) => <Dashboard {...ctx} />}
      </SellerGate>
    );
  }

  return (
    <>
      <section className="min-h-[75svh] bg-[#F5F1E8] px-6 py-12 text-[#20201E] sm:px-8 lg:px-16 lg:py-20 2xl:px-20">

        <div className="mb-12">

          <h1 className="font-display text-5xl font-normal tracking-tight sm:text-6xl">
            Creator workspace
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#655D54]">
            Create, curate and publish your interactive exhibitions.
          </p>

        </div>

        <PlaygroundDashboard
          key={user.email}
          user={user}
        />

      </section>

      {/* Existing individual artwork and commerce tools */}
      <section className="bg-[#25221F] text-[#F5F1E8]">

        <details className="group">

          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-5 px-6 py-8 focus-visible:outline-2 focus-visible:outline-offset-[-4px] sm:px-8 lg:px-16 2xl:px-20 [&::-webkit-details-marker]:hidden">

            <div>
              <h2 className="font-display text-2xl sm:text-3xl">
                Individual showcases &amp; sales
              </h2>

              <p className="mt-2 text-sm text-[#C5B9AB]">
                Manage standalone artworks, purchases and account plans.
              </p>
            </div>

            <Plus
              size={24}
              aria-hidden="true"
              className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
            />

          </summary>

          <SellerGate>
            {(ctx) => <Dashboard {...ctx} />}
          </SellerGate>

        </details>

      </section>
    </>
  );
}