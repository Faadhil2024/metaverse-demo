"use client";

import { useState } from "react";
import { Envelope, Question, Buildings, Globe, PaperPlaneTilt, Spinner, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";

const initial = { firstName: "", lastName: "", email: "", inquiry: "", company: "", country: "", message: "" };

export default function Contact() {
  const { showToast } = useToast();
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (key: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setSent(true);
      showToast("success", "Message sent. We'll be in touch shortly.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Couldn't send your message.");
    } finally {
      setLoading(false);
    }
  }

  const field =
    "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none";
  const wrapped = "flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 focus-within:border-[var(--accent)]";
  const inner = "w-full bg-transparent text-sm placeholder:text-[var(--text-muted)] focus:outline-none";

  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
        {/* Left: intro */}
        <div>
          <span className="text-xs uppercase tracking-wide text-[var(--accent)]">
            Contact us
          </span>
          <h1 className="mt-3 font-display text-4xl">How can we help?</h1>
          <p className="mt-4 text-[var(--text-muted)]">
            We work closely with entrepreneurs, makers, and studios bringing
            their products to life in AR.
          </p>
          <p className="mt-4 text-[var(--text-muted)]">
            From showcase setup to partnership questions, our team is here to
            help at every stage.
          </p>
        </div>

        {/* Right: form */}
        {sent ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <CheckCircle size={40} weight="fill" className="text-[var(--accent)]" />
            <h2 className="font-display text-2xl">Thanks, {form.firstName}.</h2>
            <p className="text-sm text-[var(--text-muted)]">Your message is on its way. We usually reply within one business day.</p>
            <button
              onClick={() => { setForm(initial); setSent(false); }}
              className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm hover:text-[var(--text)]"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="First name *" value={form.firstName} onChange={set("firstName")} className={field} />
              <input placeholder="Last name *" value={form.lastName} onChange={set("lastName")} className={field} />
            </div>

            <div className={wrapped}>
              <Envelope size={16} className="text-[var(--text-muted)]" />
              <input type="email" placeholder="Email address *" value={form.email} onChange={set("email")} className={inner} />
            </div>

            <div className={wrapped}>
              <Question size={16} className="text-[var(--text-muted)]" />
              <select value={form.inquiry} onChange={set("inquiry")} className={`${inner} ${form.inquiry ? "" : "text-[var(--text-muted)]"}`}>
                <option value="">Type of inquiry *</option>
                <option>General question</option>
                <option>Partnership</option>
                <option>Support</option>
              </select>
            </div>

            <div className={wrapped}>
              <Buildings size={16} className="text-[var(--text-muted)]" />
              <input placeholder="Company name" value={form.company} onChange={set("company")} className={inner} />
            </div>

            <div className={wrapped}>
              <Globe size={16} className="text-[var(--text-muted)]" />
              <select value={form.country} onChange={set("country")} className={`${inner} ${form.country ? "" : "text-[var(--text-muted)]"}`}>
                <option value="">Country *</option>
                <option>Malaysia</option>
                <option>Singapore</option>
                <option>United States</option>
                <option>Other</option>
              </select>
            </div>

            <textarea placeholder="Message *" rows={4} value={form.message} onChange={set("message")} className={field} />

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95 disabled:opacity-60"
            >
              {loading ? <Spinner size={16} className="animate-spin" /> : null}
              {loading ? "Sending..." : "Send message"}
              {!loading && <PaperPlaneTilt size={16} weight="fill" />}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
