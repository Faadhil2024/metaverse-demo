"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Envelope, LockKey, User as UserIcon, Spinner, Storefront, Binoculars, ArrowLeft, Check } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { signup, TRIAL_DAYS, type Role } from "@/lib/auth";

const roles: { id: Role; title: string; tagline: string; icon: typeof Storefront; note: string }[] = [
  {
    id: "seller",
    title: "Entrepreneur",
    tagline: "Showcase your products in AR and tell their story.",
    icon: Storefront,
    note: `Claim a ${TRIAL_DAYS}-day free trial · cancel anytime`,
  },
  {
    id: "buyer",
    title: "Customer",
    tagline: "Discover products brought to life.",
    icon: Binoculars,
    note: "Free forever",
  },
];

export default function Signup() {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = useState<"details" | "role">("details");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);

  function handleDetails(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      showToast("error", "Please enter your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast("error", "That email address doesn't look right.");
      return;
    }
    if (password.length < 6) {
      showToast("error", "Password must be at least 6 characters.");
      return;
    }
    setStep("role");
  }

  async function handleRole() {
    if (!role) {
      showToast("error", "Please choose how you'd like to use the platform.");
      return;
    }
    setLoading(true);
    try {
      await signup({ name, email, password, role });
      if (role === "seller") {
        showToast("success", "Account created. Let's claim your free trial.");
        router.replace("/dashboard");
      } else {
        showToast("success", "Account created. Start exploring.");
        router.push("/explore");
      }
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Signup failed.");
      setLoading(false);
    }
  }

  if (step === "role") {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-2xl flex-col justify-center px-6 py-20">
        <button
          type="button"
          onClick={() => setStep("details")}
          className="mb-8 flex w-fit items-center gap-2 text-sm text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text)]"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Step 2 of 2</p>
        <h1 className="mt-3 font-display text-3xl md:text-4xl">Are you here to create, or to discover?</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">You can always reach out to change this later.</p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {roles.map((option) => {
            const Icon = option.icon;
            const selected = role === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setRole(option.id)}
                aria-pressed={selected}
                className={`relative flex flex-col items-start gap-4 rounded-2xl border p-6 text-left transition-colors duration-150 ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-muted)]"
                }`}
              >
                {selected && (
                  <span className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[#14121A]">
                    <Check size={14} weight="bold" />
                  </span>
                )}
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                  <Icon size={22} />
                </span>
                <span>
                  <span className="block font-display text-xl">{option.title}</span>
                  <span className="mt-1 block text-sm text-[var(--text-muted)]">{option.tagline}</span>
                </span>
                <span className="mt-auto text-xs text-[var(--text-muted)]">{option.note}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRole}
          disabled={loading || !role}
          className="mt-8 flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95 disabled:opacity-60"
        >
          {loading && <Spinner size={16} className="animate-spin" />}
          {loading ? "Creating account..." : role === "seller" ? "Start my free trial" : role === "buyer" ? "Start exploring" : "Continue"}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-sm flex-col justify-center px-6 py-20">
      <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Step 1 of 2</p>
      <h1 className="mt-3 font-display text-3xl">Create your account</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Bring products to life in AR, or discover ones that already are.
      </p>

      <form onSubmit={handleDetails} className="mt-8 flex flex-col gap-4">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors duration-150 focus-within:border-[var(--accent)]">
          <UserIcon size={16} className="text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent text-sm placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors duration-150 focus-within:border-[var(--accent)]">
          <Envelope size={16} className="text-[var(--text-muted)]" />
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-transparent text-sm placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 transition-colors duration-150 focus-within:border-[var(--accent)]">
          <LockKey size={16} className="text-[var(--text-muted)]" />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent text-sm placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95"
        >
          Continue
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        Already have an account?{" "}
        <Link href="/login" className="text-[var(--accent)] hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
