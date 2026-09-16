"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Envelope, LockKey, Spinner } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import { login } from "@/lib/auth";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();
  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast("error", "That email address doesn't look right.");
      return;
    }
    if (password.length < 6) {
      showToast("error", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const account = await login({ email, password });
      showToast("success", `Welcome back, ${account.name.split(" ")[0]}.`);
      router.replace(safeNext ?? (account.role === "seller" ? "/dashboard" : "/explore"));
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-sm flex-col justify-center px-6 py-20">
      <h1 className="font-display text-3xl">Welcome back</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Log in to continue to your showcases.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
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
          disabled={loading}
          className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95 disabled:opacity-60"
        >
          {loading && <Spinner size={16} className="animate-spin" />}
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-[var(--accent)] hover:underline">
          Sign up
        </Link>
      </p>

      <div className="mt-8 rounded-xl border border-dashed border-[var(--border)] p-4 text-xs text-[var(--text-muted)]">
        <p className="mb-2 font-medium text-[var(--text)]">Demo accounts</p>
        <div className="flex flex-col gap-1">
          <button type="button" onClick={() => { setEmail("seller@demo.com"); setPassword("demo1234"); }} className="text-left hover:text-[var(--text)]">
            Entrepreneur — <span className="font-mono">seller@demo.com</span> / <span className="font-mono">demo1234</span>
          </button>
          <button type="button" onClick={() => { setEmail("buyer@demo.com"); setPassword("demo1234"); }} className="text-left hover:text-[var(--text)]">
            Customer — <span className="font-mono">buyer@demo.com</span> / <span className="font-mono">demo1234</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
