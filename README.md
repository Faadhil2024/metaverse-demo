# Metaverse demo

Next.js 16 demo: entrepreneurs upload a product photo, tell its story, enhance it with AI, and publish an AR showcase that customers can browse in Explore.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

## Demo accounts

Pre-seeded in `data/accounts.json` — available from first deploy, no signup needed:

| Role | Email | Password |
|---|---|---|
| Entrepreneur (seller) | `seller@demo.com` | `demo1234` |
| Customer (buyer) | `buyer@demo.com` | `demo1234` |

The demo seller starts **unclaimed** so the guided flow can be demonstrated: Dashboard → Pricing → *Claim your free trial* → card page (test card `4242 4242 4242 4242`) → "Authorization complete" → Dashboard with trial stats. Once claimed it stays claimed until the store resets (see storage notes below).

## Seller journey

1. Sign up → choose **Entrepreneur** → Dashboard shows a 3-step guide with an animated cursor.
2. Pricing → **Claim your free trial** ($0 today, Starter $9/mo after 7 days) → card details (Luhn + expiry validated in-browser, never sent).
3. Email "Authorization complete" (via Resend, if configured) → Dashboard: **Trial account · 7 days** with day/showcase/storage stats.
4. Builder (max **3** showcases): photo → AR room preview → *Keep it still* / *Rotate in 3D* (staged AI step; CSS turntable, not real reconstruction) → story → **Rephrase with AI** → price ≥ **$12** with the **8%** Metaverse fee shown live → Publish → live in `/explore`.

## Environment variables

Create `.env.local` (gitignored). Everything is optional — the app runs without any of these, features degrade gracefully.

| Variable | Purpose | Without it |
|---|---|---|
| `RESEND_API_KEY` | Signup/login/contact notification emails via [Resend](https://resend.com) | Emails skipped, logged to server console |
| `RESEND_FROM` | Verified sender, e.g. `Metaverse <hello@yourdomain.com>` | Uses `onboarding@resend.dev` (only delivers to the Resend account owner's email) |
| `NOTIFY_EMAIL` | Recipient for notifications | `Endofreaktech@gmail.com` |
| `ANTHROPIC_API_KEY` | "Enhance with AI" story rewriting | Button shows a friendly "not configured" error |
| `ANTHROPIC_MODEL` | Model id | `claude-haiku-4-5` |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | Persistent record store ([Upstash](https://upstash.com) free tier) | Flat JSON files (see below) |

## Account & showcase storage (demo-grade, not secure)

Accounts and showcases live in a plain JSON record store (`src/lib/store.ts`), **not a database**. Passwords are plaintext. This is dummy-only.

- **Local:** written to `data/runtime/*.json` (gitignored). Seed accounts come from `data/accounts.json`.
- **Vercel:** the filesystem is read-only except `/tmp`, so writes go to `/tmp` and are **lost on cold starts and redeploys**. Seeded demo accounts always work. New signups and published showcases survive within a warm instance — fine for a live pitch, not for a full day.
- **Persistent:** set the two Upstash variables and the same store transparently uses Redis instead. Recommended before a real demo.

## Where things are

| Area | Files |
|---|---|
| Auth API | `src/app/api/auth/{signup,login,update,claim-trial}/route.ts`, `src/lib/accounts.ts` |
| Client session | `src/lib/auth.ts` (localStorage caches who is logged in; `getSellerAccess` derives unclaimed/trialing/active/expired/canceled) |
| Seller gate / trial | `src/components/seller/{SellerGate,ClaimGuide,TrialStats}.tsx`, `src/components/pricing/TrialCard.tsx`, `src/app/billing/page.tsx` |
| Showcase builder | `src/components/showcase/*`, `src/app/dashboard/page.tsx`, `src/app/api/showcases/route.ts` |
| AI story | `src/app/api/enhance-story/route.ts` |
| Contact form | `src/app/api/contact/route.ts` |
| Product spec | `docs/specs.md` |
