"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, signup, TRIAL_DAYS, type Role } from "@/lib/auth";

type Props = { mode: "login" | "signup"; next?: string | string[] };
type Field = "name" | "email" | "password" | "role";
type Errors = Partial<Record<Field | "form", string>>;

const fieldClass = "mt-2 block min-h-12 w-full rounded-md border border-[#9E9384] bg-transparent px-3 text-base font-normal text-[#20201E] focus-visible:outline-2 focus-visible:outline-offset-2 aria-invalid:border-[#943B27]";
const linkClass = "font-medium text-[#20201E] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4";

function returnPath(value: Props["next"]) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  try {
    const url = new URL(value, "https://gallery.invalid");
    if (url.origin !== "https://gallery.invalid" || url.pathname.startsWith("//")) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export default function AccountForm({ mode, next }: Props) {
  const router = useRouter();
  const creating = mode === "signup";
  const destination = returnPath(next);
  const alternate = (creating ? "/login" : "/signup") +
    (destination ? "?next=" + encodeURIComponent(destination) : "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  function clear(field: Field) {
    setErrors((previous) => ({ ...previous, [field]: undefined, form: undefined }));
  }

  function demo(account: Role) {
    setEmail(account + "@demo.com");
    setPassword("demo1234");
    setVisible(false);
    setErrors({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const invalid: Errors = {};
    if (creating && !role) invalid.role = "Choose Creator or Visitor.";
    if (creating && !name.trim()) invalid.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) invalid.email = "Enter a complete email address.";
    if (password.length < 6) invalid.password = "Enter at least 6 characters.";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      event.currentTarget.querySelector<HTMLInputElement>('input[name="' + first + '"]')?.focus();
      return;
    }
    setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      const account = creating && role
        ? await signup({ ...credentials, name: name.trim(), role })
        : await login(credentials);
      router.replace(destination ?? (account.role === "seller" ? "/dashboard" : "/explore"));
    } catch (error) {
      setBusy(false);
      setErrors({ form: error instanceof Error && !(error instanceof TypeError)
        ? error.message : "Could not connect. Check your connection and try again." });
    }
  }

  function feedback(field: Field) {
    return errors[field] && (
      <p role="alert" id={field + "-error"} className="mt-2 text-sm font-medium text-[#8B3528]">{errors[field]}</p>
    );
  }

  return (
    <section className="grid min-h-[82svh] bg-[#F5F1E8] text-[#20201E] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col justify-center px-5 py-10 sm:px-10 lg:px-[5vw] lg:py-14">
        <div className="w-full max-w-xl">
          <h1 className="font-display text-4xl leading-[1.06] tracking-tight sm:text-5xl xl:text-6xl">
            {creating ? "Create an account" : "Welcome back"}
          </h1>
          <p className="mt-4 text-base text-[#655D54]">
            {creating ? "Already have an account? " : "New here? "}
            <Link href={alternate} className={linkClass}>{creating ? "Log in" : "Create an account"}</Link>
          </p>

          <form noValidate onSubmit={submit} aria-busy={busy} className="mt-8 space-y-5">
            {creating && (
              <>
                <fieldset disabled={busy} aria-describedby={errors.role ? "role-error" : undefined}>
                  <legend className="mb-2 text-base font-medium">Account type</legend>
                  {(["seller", "buyer"] as const).map((option) => (
                    <label key={option} className="flex cursor-pointer items-start gap-3 border-b border-[#CFC4B6] py-3">
                      <input type="radio" name="role" value={option} required checked={role === option}
                        aria-describedby={errors.role ? "role-error" : undefined}
                        onChange={() => { setRole(option); clear("role"); }}
                        className="mt-1 size-5 shrink-0 accent-[#20201E] focus-visible:outline-2 focus-visible:outline-offset-4" />
                      <span>
                        <span className="block font-medium">{option === "seller" ? "Creator" : "Visitor"}</span>
                        <span className="mt-1 block text-sm leading-5 text-[#655D54]">
                          {option === "seller" ? "Publish exhibitions and make QR codes for your work." : "Explore exhibitions and scan artworks."}
                        </span>
                      </span>
                    </label>
                  ))}
                  {feedback("role")}
                  {role === "seller" && (
                    <p className="mt-3 text-sm text-[#655D54]">Your {TRIAL_DAYS}-day showcase trial starts when you claim it.</p>
                  )}
                </fieldset>
                <div>
                  <label htmlFor="name" className="font-medium">Name</label>
                  <input id="name" name="name" autoComplete="name" required disabled={busy} value={name}
                    onChange={(e) => { setName(e.target.value); clear("name"); }}
                    className={fieldClass} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                  {feedback("name")}
                </div>
              </>
            )}
            <div>
              <label htmlFor="email" className="font-medium">Email address</label>
              <input id="email" name="email" type="email" autoComplete={creating ? "email" : "username"}
                required disabled={busy} value={email} onChange={(e) => { setEmail(e.target.value); clear("email"); }}
                className={fieldClass} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
              {feedback("email")}
            </div>
            <div>
              <label htmlFor="password" className="font-medium">Password</label>
              <div className="relative">
                <input id="password" name="password" type={visible ? "text" : "password"}
                  autoComplete={creating ? "new-password" : "current-password"} minLength={6} required
                  disabled={busy} value={password} onChange={(e) => { setPassword(e.target.value); clear("password"); }}
                  className={fieldClass + " pr-20"} aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-note password-error" : "password-note"} />
                <button type="button" disabled={busy} onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-medium focus-visible:outline-2">
                  {visible ? "Hide" : "Show"}
                </button>
              </div>
              {feedback("password")}
              <p id="password-note" className="mt-2 text-sm leading-5 text-[#655D54]">
                {creating && "At least 6 characters. "}This demo stores passwords in plain text. Use a demo-only password.
              </p>
            </div>
            {errors.form && <p role="alert" className="break-words font-medium text-[#8B3528]">{errors.form}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="submit" disabled={busy} className="min-h-12 whitespace-nowrap rounded-md bg-[#20201E] px-7 font-medium text-[#F5F1E8] hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
                {busy ? (creating ? "Creating account..." : "Logging in...") : (creating ? "Create account" : "Log in")}
              </button>
              <Link href="/explore" className={linkClass}>Explore as a guest</Link>
            </div>
          </form>

          {!creating && (
            <details className="mt-8 border-t border-[#CFC4B6] pt-4">
              <summary className="w-fit cursor-pointer py-2 font-medium focus-visible:outline-2">Demo accounts</summary>
              <p className="mt-1 text-sm text-[#655D54]">Choose an account to fill in the login form.</p>
              <div className="mt-2 flex gap-6">
                <button type="button" disabled={busy} className={linkClass + " min-h-11"} onClick={() => demo("seller")}>Creator demo</button>
                <button type="button" disabled={busy} className={linkClass + " min-h-11"} onClick={() => demo("buyer")}>Visitor demo</button>
              </div>
            </details>
          )}
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/step-upload.png" alt="Koi painting" fill sizes="52vw" className="object-cover" />
      </div>
    </section>
  );
}
