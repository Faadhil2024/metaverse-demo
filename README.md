# Metaverse demo

Next.js 16 demo: entrepreneurs create a live 3D playground, fill three product displays with photos and stories, and publish a walkable hall in Explore. The legacy AR showcase flow remains available as a secondary dashboard tool. The home page and its hero are intentionally unchanged.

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

## Live playground journey

1. Sign in as an **Entrepreneur** → Dashboard → **Create live playground**. Enter a name and optional tagline; creation opens `/playground/[id]/edit`. Unclaimed sellers can use this flow without claiming the legacy trial. Canceled accounts cannot create or edit.
2. Walk with **WASD / arrow keys** or the on-screen directional buttons. Hover a nearby product to inspect its story. Owners can click a display, press **E** near one, or use **Quick edit** to open its editor.
3. Pick or drop an image, add a required title (60 characters), non-negative decimal USD price, and required story (500 characters). Images preview live in the hall; **Cancel** or **Escape** restores the saved display. The drawer traps keyboard focus, restores it on close, and pauses movement.
4. **Enhance story with AI** uses the existing `/api/enhance-story` endpoint (`{ story, title }` → `{ enhanced }`). Rewrites over 500 characters are truncated with a toast; review the result before saving.
5. **Save display**, then **Publish** after at least one complete display. `/playground/[id]` is public only while published; `/explore` lists the newest published playgrounds under **Just added**. Cards use the first filled image and show a New badge during the first seven days after creation.
6. Saving changes to a published hall updates it immediately. Clearing its final filled display explicitly unpublishes it. Public **Buy** is a demo toast only: there is no actual purchase, payment, inventory reservation, or checkout in the playground.

`/project` redirects to the dashboard, whose primary action is now playground creation. Legacy showcases, orders, trial guidance, and billing remain secondary; new standalone publishing also prepares an AR scan target.

### Implementation assumptions and constraints

- A playground is one fixed hall with exactly three indexed displays; photographs are flat textures, not reconstructed 3D products. An empty slot contains only its index.
- Prices are decimal strings displayed as USD; zero is allowed. Playground rules are distinct from the legacy showcase minimum price and fee.
- JPEG, PNG, WebP, AVIF, and GIF uploads are decoded in-browser and stored as a single JPEG image at quality 0.85. Transparency is flattened onto white and animation is not retained. The longest edge is reduced to at most 1600 pixels, never enlarged, then dimensions shrink further until the **entire encoded data URL** is at most `180 * 1024` bytes, reserving room inside the original 300 KiB budget for its AR target. Actual resized dimensions are stored. The server independently validates images and slot fields.
- Playground metadata and per-display images use the existing record store. Three full-size encoded images approach 900 KB per hall; this is not a scalable media CDN. Local and Vercel persistence limitations below still apply. Writes are demo-grade, not a transactional multi-instance database.
- **Email identity is not secure authentication.** A browser localStorage session and supplied `ownerEmail` identify the demo seller. Server account/role/owner checks prevent accidental misuse, but do not prove who sent the request. Do not deploy with real customer data; production requires authenticated server sessions, authorization, password hashing, transactional persistence, and object storage.
- The hall uses `three`, `@react-three/fiber`, and `@react-three/drei`, dynamically loaded with SSR disabled from a Client Component. WebGL-capable browsers are required for the 3D view. No additional environment variables are needed for the hall; AI and persistent storage use the optional variables below.
- All three frames sit on the far wall. The camera faces them at a fixed eye height, with no pointer lock, camera rotation, head bob, or physics engine. Reduced-motion mode removes movement damping. Four directional buttons provide a touch alternative to the keyboard.
- The matte is 2.4 × 1.6 world units at 400 pixels per unit. Rendering uses `min(1, MAX_W / dispW, MAX_H / dispH)` against the stored dimensions, so small images retain native size and large images fit without cropping or stretching. Textures are disposed when replaced or unmounted; DPR is capped at 2.
- Hover details open within 3.0 units and close past 3.6 units or when hover leaves. The HTML panel is treated as an extension of the hovered product while the pointer is over it, so its Buy button remains usable; the distance limit still applies. Details never scroll: story text shrinks from 16 to 12 pixels, then overflow truncates at a complete sentence (or whole words when no sentence fits). The fallback also protects very short/narrow viewports, where a 500-character cap alone cannot guarantee that every story fits inside 60vh.
- Playground routes use the full viewport without global navigation, footer, or smooth-page scrolling; the in-hall back button returns to Explore or Dashboard. The home hero is deliberately unchanged.
- Images remain in the requested store, not Vercel Blob: keys are `playground:{id}:slot:{n}` under the existing `metaverse:` Redis namespace. Local filenames encode colons for Windows compatibility. Metadata contains no base64 images. Object storage is the production upgrade path, but would require separate credentials, URL lifecycle management, and upload policies.
- The shipped demo has a fixed creation timestamp rather than becoming artificially new after a reset. Its three product illustrations are generated locally and require no external image host.
- Next.js / ESLint configuration are pinned to 16.3.5 and sharp to 0.35.4 to address security advisories in the previous installed versions. `tsx` and Playwright are development-only test tooling.

## Camera AR scan

### Seller and customer flow

- Every published playground product has its own `/scan/p-{playground UUID}-{slot index}` link. Standalone showcase products use `/scan/s-{showcase UUID}`. These links appear on seller/Explore cards and product details; external curated module cards are not seller-owned products and have no scan target.
- A playground product's normal detail/print page is `/playground/{id}/product/{index}`. It and the existing standalone detail page include the original photo, a locally generated QR code, copy/download controls, and the scan link. The QR opens the URL; **the product photo, not the QR, is the image-tracking target**. Exit returns to this normal product page.
- Publishing compiles every filled product photo with MindAR in the seller's browser, shows progress, then submits the compiled target with the publishing request. Saved changes to published photos require an updated target; unchanged valid targets are reused. Compilation errors leave the gallery unpublished or preserve the previously published version. Photos with insufficient detectable features are rejected with actionable feedback, not silently enhanced or replaced.
- Photo upload guidance is deliberately honest: **Photos with some background detail or texture scan more reliably than plain white-background shots.** Use the whole original photo in print/on a second screen, avoid glare, and keep edges in view. This is image tracking, not recognition of the physical product from arbitrary viewpoints.
- The camera is requested only after **Start Scanning**. The rear camera is preferred, microphone capture is disabled, and video stays in the browser. A recognized photo receives a subtle coral plane/corner overlay plus a crisp HTML story card. Tracking loss fades the last pose/card, then resumes scanning. Buy only toasts; Meet the Seller uses the existing account's name and join date, not private email/password/billing fields. There is no sound toggle because there is no audio.
- Both compiler and tracker run in same-origin, nonce-checked isolated frames. Stopping/exiting, hiding the page, errors, and unmounting stop tracks and rendering; removing the frame also releases MindAR's worker/TensorFlow runtime. Starting again requires another tap. There is no real payment, multi-target tracking, model upload, paid SDK, image-generation API, or new AR key/account.

### SDK, compilation and storage decisions

- The official `hiukim/mind-ar-js` project publishes npm **`mind-ar@1.2.5`**, MIT. Only its four prebuilt image-tracking browser files are vendored under `src/vendor/mindar`, with the upstream license and bundled third-party notices preserved. No browser code is fetched from a third-party CDN at runtime. `node scripts/vendor-mindar.mjs` reproducibly fetches the pinned release and checks SHA-256 hashes before applying browser compatibility changes.
- Browser compilation avoids the npm package's unrelated native `canvas`/face-tracking dependencies and Node/Vercel native-install problems. The source compiler uses Vite-specific worker imports; the official distribution has those workers already bundled. The existing `three@0.180.0` is reused: the compatibility patch replaces removed `sRGBEncoding`/`outputEncoding` with `SRGBColorSpace`/`outputColorSpace`. Dead Node-only TensorFlow branches use browser fetch/text encoders or fail explicitly rather than requiring Node builtins in the client bundle. Browser WebGL is initialized explicitly; software WebGL is allowed but may be slow.
- Each new encoded photo is limited to **180 KiB** to leave room for tracking data. A target is compiled from a proportional copy with longest edge at most 512px (384/256 retries only if needed for size), without changing the photo's visual content. The real MessagePack `.mind` bytes are gzip-compressed and base64-encoded for the JSON store. **Photo + encoded target + metadata/reserve must together fit 300 KiB per product**, checked server-side. Oversized or featureless targets fail publication. Existing image fitting still uses stored photo dimensions, not compilation dimensions.
- Targets live separately at `scan:{scanId}:target` under the existing `metaverse:` namespace. They contain a SHA-256 binding to the exact photo data URL and its dimensions. Public `/api/scan/{id}/target` serves the decompressed binary `.mind`, not base64 or JSON. Validation requires one MindAR v2 target with real matching/tracking features, bounds gzip expansion to 4 MiB, and rejects malformed/stale targets. Unpublished, cleared, or deleted products do not expose targets. Store validation is not server-side computer vision and does not establish that an untrusted compiler described the photo accurately; production authenticated publishing is still required.
- `data/scan-demo-targets.json` contains genuine browser-compiled targets for the three shipped demo photos. They are validated and copied into their own store keys on first use. Rebuild them with the dev server running: `npx tsx scripts/compile-demo-targets.mjs` (requires Playwright Chromium). The demo photo-plus-target payloads are roughly 21–39 KB each, before small metadata overhead.
- Pre-existing published products without a target remain readable and scannable: after Start, the visitor compiles a temporary local target rather than gaining write access to seller data. New publication persists targets; an owning active seller can also repair a legacy target with `PUT /api/scan/{id}/target` and `{ ownerEmail, target }`. Large legacy photos may need replacement before their target can be persisted within the new combined budget.
- Vercel `/tmp` remains ephemeral; use the existing Upstash variables for durable seller uploads and targets. This feature does not fix the demo's plaintext passwords, email-based ownership, or lack of distributed database transactions.

### AR testing and real-device checklist

- `npm run test:scans` runs validation/API/storage regression tests using real compiled target fixtures and temporary storage.
- With localhost running, `npm run test:scans:browser` tests explicit camera start, actual MindAR recognition/loss/reacquisition with a synthetic camera stream of the photo, permission denial, seller details, toast-only Buy, QR rendering, and track shutdown. It also runs real browser compilation during seller publishing, rejects a blank photo, and validates the submitted target with the server validator through an isolated API transport. The tracker events are not mocked. This is **not** proof of printed-photo performance or a phone/browser compatibility matrix.
- On a real phone, use a trusted **HTTPS** origin. A QR containing localhost points to the phone itself, not this computer; plain HTTP over a LAN usually cannot request camera permission. No deployment/push is performed automatically.
- Display the normal product detail photo on a second screen, open its QR on the phone, tap Start, allow camera access, and hold the full photo in frame under diffuse light. Repeat with a printed copy. Test loss/reacquisition, portrait/landscape rotation, permission denial/retry, Meet Seller, exit, and confirm the browser's camera indicator turns off. Check current iOS Safari and Android Chrome. Detection latency depends on photo detail, lighting, camera focus, device GPU, and the cold-start shader/SDK load; it is not guaranteed to be a fixed number of seconds.

## Legacy seller journey

1. Sign up → choose **Entrepreneur** → Dashboard shows playground creation first, then the legacy 3-step trial guide with an animated cursor.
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

## Validation and manual tests

Run `npm run build`, `npx tsc --noEmit`, and targeted ESLint on `src/components/playground`, `src/lib/playground-*.ts`, `src/lib/playgrounds.ts`, `src/lib/store.ts`, `src/app/playground`, `src/app/api/playgrounds`, the edited layout/dashboard/explore pages, `src/components/SmoothScroll.tsx`, `src/components/ui/ToastProvider.tsx`, and `tests`. Repository-wide lint may include pre-existing failures outside this work.

- `npm run test:playgrounds`: geometry, hysteresis, ownership, drafts, image separation, publication, and invalid input tests. Uses a temporary local data directory and does not alter your demo data.
- `npx playwright install chromium`, then start `npm run dev -- --hostname 127.0.0.1` and run `npm run test:playgrounds:browser`: real Chromium/WebGL customer test plus seller UI/upload tests with isolated mocked API writes, AI responses, and compiler transport (solid-color size fixtures are deliberately not trackable). The separate scan browser suite exercises the actual compiler and tracker. This does not send emails, change demo accounts, or call Claude. Set `PLAYGROUND_TEST_URL` to change the default `http://127.0.0.1:3000` target. Browser screenshots and diagnostics go to gitignored `test-results/`.

Manual smoke checklist:

- An unclaimed seller can create and enter an empty hall; a buyer cannot edit; canceled sellers cannot mutate records.
- Upload portrait, landscape, and small images; confirm correct aspect ratio, no upscaling, encoded size at most 300 KB, and actual stored dimensions. Invalid images show an error toast.
- Edit all three displays, cancel a preview, save, reload, and verify persistence. Empty/negative/malformed prices, blank fields, and overly long fields are rejected.
- Open a drawer using keyboard Quick edit; Tab stays inside, Escape closes and restores focus, and movement does not continue while typing.
- Verify AI missing-key errors preserve the draft; successful rewrites preserve editing and any result over 500 characters is capped with feedback.
- Publishing an empty hall is unavailable. Publish a filled hall, confirm its public page and Just added card, then unpublish and verify a guest cannot access the draft. Clear the final filled display and confirm automatic unpublishing.
- Confirm movement stays within the room, the hint fades after first movement, nearby hover details appear, and Buy only shows a demo toast. Check narrow/mobile viewports and the on-screen controls.
- Confirm legacy showcase creation still works after claiming the trial, and the home hero is unchanged.

## Where things are

| Area | Files |
|---|---|
| Auth API | `src/app/api/auth/{signup,login,update,claim-trial}/route.ts`, `src/lib/accounts.ts` |
| Client session | `src/lib/auth.ts` (localStorage caches who is logged in; `getSellerAccess` derives unclaimed/trialing/active/expired/canceled) |
| Seller gate / trial | `src/components/seller/{SellerGate,ClaimGuide,TrialStats}.tsx`, `src/components/pricing/TrialCard.tsx`, `src/app/billing/page.tsx` |
| Playground UI | `src/components/playground/*`, `src/app/playground/[id]/{page,edit/page}.tsx`, `src/lib/playground-image.ts` |
| Playground data/API | `src/lib/playground-types.ts`, `src/lib/playgrounds.ts`, `src/lib/playground-validation.ts`, `src/app/api/playgrounds/*` |
| Discovery / seller entry | `src/app/explore/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/project/page.tsx` |
| Showcase builder | `src/components/showcase/*`, `src/app/dashboard/page.tsx`, `src/app/api/showcases/route.ts` |
| AI story | `src/app/api/enhance-story/route.ts` |
| Contact form | `src/app/api/contact/route.ts` |
| Product spec | `docs/specs.md` |
