"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

const initial = { firstName: "", lastName: "", email: "", inquiry: "", company: "", country: "", message: "" };

export default function Contact() {
  const { showToast } = useToast();
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const set = (key: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      if (data.delivered !== true) {
        setError("Message not sent. Email delivery is unavailable. Your text is still here to copy.");
        return;
      }
      setSent(true);
      showToast("success", "Message sent. We'll be in touch shortly.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your message.");
    } finally {
      setLoading(false);
    }
  }

  const field = "mt-2 block min-h-12 w-full min-w-0 rounded-md border border-[#9E9384] bg-[#F5F1E8] px-3 py-2 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <section className="grid min-h-[75svh] content-start gap-9 bg-[#F5F1E8] px-5 py-10 text-[#20201E] sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] lg:gap-16 lg:px-16 lg:py-24 2xl:px-20">
      <div>
        <h1 className="font-display text-5xl tracking-tight sm:text-6xl xl:text-7xl">Contact us</h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-[#655D54] sm:text-lg">
          Tell us about an exhibition you are planning, a partnership idea or a problem with the scanner.
        </p>
      </div>
      {sent ? (
        <div role="status" className="min-w-0">
          <h2 className="font-display text-3xl [overflow-wrap:anywhere]">Thanks, {form.firstName}.</h2>
          <p className="mt-3">Your message was sent.</p>
          <button type="button" onClick={() => { setForm(initial); setSent(false); }}
            className="mt-4 min-h-11 font-medium underline underline-offset-4 focus-visible:outline-2">
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={loading} className="min-w-0">
          <fieldset disabled={loading} className="grid min-w-0 grid-cols-1 gap-5 font-medium sm:grid-cols-2">
            <label>First name
              <input autoComplete="given-name" required value={form.firstName} onChange={set("firstName")} className={field} />
            </label>
            <label>Last name
              <input autoComplete="family-name" required value={form.lastName} onChange={set("lastName")} className={field} />
            </label>
            <label className="sm:col-span-2">Email address
              <input type="email" autoComplete="email" required value={form.email} onChange={set("email")} className={field} />
            </label>
            <label>Type of inquiry
              <select required value={form.inquiry} onChange={set("inquiry")} className={field}>
                <option value="">Choose a topic</option>
                <option>General question</option>
                <option>Partnership</option>
                <option>Support</option>
              </select>
            </label>
            <label>Country
              <input required autoComplete="country-name" value={form.country} onChange={set("country")} className={field} />
            </label>
            <label className="sm:col-span-2">Organisation (optional)
              <input autoComplete="organization" value={form.company} onChange={set("company")} className={field} />
            </label>
            <label className="sm:col-span-2">Message
              <textarea rows={5} required minLength={10} value={form.message} onChange={set("message")} className={field} />
            </label>
          </fieldset>
          {error && <p role="alert" className="mt-4 text-[#8B3528]">{error}</p>}
          <button type="submit" disabled={loading}
            className="mt-6 min-h-12 whitespace-nowrap rounded-md bg-[#20201E] px-6 font-medium text-[#F5F1E8] hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
            {loading ? "Sending..." : "Send message"}
          </button>
        </form>
      )}
    </section>
  );
}
