# Metaverse Shop Builder — Product Specification (MVP)

> **One-liner:** Sellers upload their products; AI turns them into a browsable 3D store that buyers can walk through and order from — as easy as opening an online shop today.
>
> **Status:** Draft v1 · **Scope:** MVP with real backend · **Codebase:** pivots this Next.js 16 project (`metaverse-demo`)

---

## Table of contents

1. [Overview](#1-overview)
2. [Personas](#2-personas)
3. [User flows](#3-user-flows)
4. [Functional requirements](#4-functional-requirements)
5. [Routes & information architecture](#5-routes--information-architecture)
6. [Data model](#6-data-model)
7. [AI store generation pipeline](#7-ai-store-generation-pipeline)
8. [3D store viewer](#8-3d-store-viewer)
9. [Payments & subscriptions](#9-payments--subscriptions)
10. [Email](#10-email)
11. [Storage & limits](#11-storage--limits)
12. [Pricing tiers](#12-pricing-tiers)
13. [Non-functional requirements](#13-non-functional-requirements)
14. [Tech stack](#14-tech-stack)
15. [Milestones](#15-milestones)
16. [Open questions](#16-open-questions)
17. [Acceptance criteria](#17-acceptance-criteria)

---

## 1. Overview

### 1.1 Problem

Building a 3D / metaverse storefront today requires a 3D artist, a game-engine pipeline, and weeks of work. Small businesses never get there. Meanwhile, opening a 2D online shop takes an afternoon.

### 1.2 Solution

A platform where a business owner:

1. Signs up and starts a **7-day free trial** (card captured, cancel anytime).
2. Uploads **products** (images + name, price, description) and **store info** (name, logo, description).
3. Clicks **Generate** — AI arranges the products into a themed 3D store.
4. **Customizes** the result (layout template, featured items, theme) and **publishes** to a public URL.

Buyers open the store link, explore in 3D, tap a product, and place an **order request**. Buyer and seller each receive an email containing the item picture.

### 1.3 Goals (MVP)

- G1. Seller goes from signup to a published 3D store in under 15 minutes without technical skill.
- G2. Buyer can open a store on desktop or mobile browser, find a product, and place an order in under 2 minutes.
- G3. Sellers are billed via subscription with a 7-day trial; storage is included.
- G4. All state lives in a real backend (auth, DB, object storage) — no localStorage demo state.

### 1.4 Non-goals (MVP)

- Real payment capture from buyers (order request only — see §9.3).
- Generative 3D asset creation (v1 uses templated layouts — see §7).
- Inventory, shipping, tax, or refunds.
- Multiplayer / avatars / VR headset support.
- Custom domains, multi-language stores.

### 1.5 Analogy

| Shopify / Amazon | This platform |
|---|---|
| Choose a theme | AI picks a 3D template from your products |
| Add products | Upload images + details |
| Publish store | Publish 3D store URL |
| Customer browses pages | Customer walks through a room |
| Cart → checkout | Product → order request → email |

---

## 2. Personas

| Persona | Who | Primary goal | Key pain |
|---|---|---|---|
| **Seller** (business owner, entrepreneur, artist) | Runs a small shop, gallery, or brand. Non-technical. | Get an impressive 3D presence fast; keep it updated. | No time or budget for 3D production. |
| **Buyer** (visitor) | Arrives via a shared link or the marketplace. Any device. | Explore products, decide, order. | Doesn't want to install anything or create an account. |
| **Admin** (internal, minimal) | Platform operator. | Monitor generation jobs, subscriptions, abuse. | Needs visibility without building a full back-office. |

---

## 3. User flows

### 3.1 Seller onboarding (signup → trial → dashboard)

```mermaid
flowchart TD
  A[Landing page] -->|Get started| B[Sign up: name, email, password]
  B --> C[Choose plan: Starter / Growth / Business]
  C --> D[Stripe Checkout<br/>card required, 7-day trial]
  D -->|success webhook| E[Subscription = trialing]
  E --> F[Seller Dashboard<br/>empty state: Create your first store]
  D -->|cancel| C
  F -.->|Manage billing| G[Stripe Customer Portal<br/>cancel anytime]
```

**Steps**

1. Seller lands on `/`, clicks **Get started**.
2. `/signup` — name, email, password. Account created (`User.role = seller`).
3. Redirect to `/pricing?onboarding=1`. Seller picks a plan.
4. Redirect to Stripe Checkout (`mode=subscription`, `trial_period_days=7`, `payment_method_collection=always`).
5. Stripe webhook `checkout.session.completed` → create `Subscription` (status `trialing`, `trial_ends_at`).
6. Redirect to `/dashboard`. Empty state prompts store creation.
7. Trial reminder email 2 days before `trial_ends_at`. Cancel via Customer Portal at any time; access continues until period end.

### 3.2 Store creation & AI generation

```mermaid
flowchart TD
  A[Dashboard] -->|New store| B[Store info<br/>name, logo, description, category]
  B --> C[Add products<br/>images + name, price, description]
  C -->|optional| C2[CSV import]
  C --> D{At least 1 product?}
  D -->|no| C
  D -->|yes| E[Generate my store]
  E --> F[GenerationJob: queued → running]
  F -->|progress polling| G[Preview 3D store]
  F -->|failed| H[Error + Retry]
  G --> I[Customize]
```

**Steps**

1. `/dashboard/stores/new` — store name (→ slug), logo upload, description (≤500 chars), category (Fashion, Art, Home, Food, Electronics, Other), optional "vibe" free text (e.g., "minimal, warm wood").
2. `/dashboard/stores/[id]/products` — add products one by one (drag-drop images, up to 5 per product) or CSV import (`name,price,description,image_url`).
3. Click **Generate my store**. Creates a `GenerationJob`; UI shows step progress (Analyzing products → Choosing layout → Placing items → Writing signage → Done).
4. On success, `Store.layout` is populated; seller lands on `/dashboard/stores/[id]/preview` with the live 3D viewer.

### 3.3 Customize & publish

```mermaid
flowchart LR
  A[Preview] --> B[Pick layout template<br/>Gallery / Boutique / Showroom]
  A --> C[Reorder & feature products]
  A --> D[Theme: wall, floor, lighting preset]
  A --> E[Edit signage text]
  B & C & D & E --> F[Save draft]
  F --> G{Subscription active or trialing?}
  G -->|yes| H[Publish → /store/slug]
  G -->|no| I[Blocked: Reactivate plan]
  H --> J[Share: copy link, embed code]
```

**Steps**

1. Left panel: template picker, product list (drag to reorder; toggle **Featured** → placed at entrance), theme presets, signage editor.
2. **Save** writes `Store.layout` (JSON, see §6.3). **Regenerate** re-runs the job with current template/theme but keeps manual overrides.
3. **Publish** sets `Store.status = published`, `published_at`. Public URL: `/store/[slug]`. Embed snippet: `<iframe src=".../store/[slug]/embed">`.
4. **Unpublish** returns to draft; URL shows a "This store is currently closed" page.

### 3.4 Subscription lifecycle

```mermaid
stateDiagram-v2
  [*] --> trialing: Checkout complete
  trialing --> active: Trial ends, payment succeeds
  trialing --> canceled: Seller cancels
  active --> past_due: Payment fails
  past_due --> active: Payment retried OK
  past_due --> canceled: Retries exhausted
  active --> canceled: Seller cancels (at period end)
  canceled --> [*]
```

| Status | Dashboard | Publish | Public store |
|---|---|---|---|
| `trialing` / `active` | Full | Yes | Live |
| `past_due` | Full + banner | No | Live (grace 7 days) |
| `canceled` | Read-only | No | Unpublished; data retained 30 days, then deleted |

### 3.5 Buyer: explore & order

```mermaid
flowchart TD
  A[Marketplace /explore<br/>or shared link] --> B[/store/slug: 3D viewer loads]
  B --> C[Walk / orbit; hotspots on products]
  C --> D[Click product → detail panel<br/>images, price, description]
  D -->|Buy| E[Order form<br/>name, email, phone, address<br/>card fields UI only]
  E --> F[Summary: You're ordering X for $Y]
  F -->|Confirm order| G[Order created]
  G --> H[Email → buyer: receipt + item picture]
  G --> I[Email → seller: new order + item picture + buyer contact]
  G --> J[Confirmation screen]
```

**Steps**

1. Buyer arrives at `/explore` (grid of published stores, reusing the illustrated card component) or directly at `/store/[slug]`.
2. Viewer loads (skeleton + progress). Controls hint overlay on first visit. Mobile shows touch controls; a **List view** toggle shows the same products as a 2D grid.
3. Clicking a product hotspot opens a side panel with gallery, price, description, **Buy** button.
4. Order form collects: full name, email, phone (optional), delivery address, and **card fields (number, expiry, CVC)**. Card fields are **format-validated client-side only and never sent to the server** (see §9.3). The form is labeled *"Order request — no payment is taken now"*.
5. Summary screen: product image, name, quantity, price, seller name → **Confirm order**.
6. Server creates `Order` + `OrderItem`, sends two emails (§10), shows confirmation with order reference.

### 3.6 Seller: order handling

1. `/dashboard/orders` lists orders (newest first): reference, product thumbnail, buyer name/email, status.
2. Seller opens an order → full details → **Mark as fulfilled** or **Cancel** (optional buyer note → email).
3. Dashboard home shows counters: stores, products, orders (last 30 days), storage used.

---

## 4. Functional requirements

Priority: **M** must · **S** should · **C** could.

### 4.1 Accounts & auth

| ID | Requirement | Pri |
|---|---|---|
| FR-A1 | Email/password signup and login with server-side sessions | M |
| FR-A2 | Password reset via email | M |
| FR-A3 | Roles: `seller`, `admin`; buyers are anonymous | M |
| FR-A4 | OAuth (Google) | C |

### 4.2 Subscriptions & trial

| ID | Requirement | Pri |
|---|---|---|
| FR-B1 | Plan selection redirects to Stripe Checkout with 7-day trial; card required | M |
| FR-B2 | Webhooks keep `Subscription` in sync (trialing/active/past_due/canceled) | M |
| FR-B3 | Cancel anytime via Stripe Customer Portal; access until period end | M |
| FR-B4 | Trial-ending reminder email (T-2 days) | S |
| FR-B5 | Plan upgrade/downgrade via Portal with proration | S |
| FR-B6 | Canceled accounts: stores unpublished, data retained 30 days | M |

### 4.3 Store & products

| ID | Requirement | Pri |
|---|---|---|
| FR-C1 | Create store: name, slug (unique), logo, description, category, vibe text | M |
| FR-C2 | Add/edit/delete products: name, price, currency, description, ≤5 images | M |
| FR-C3 | Image upload to object storage with validation (jpg/png/webp, ≤10 MB) | M |
| FR-C4 | CSV product import | S |
| FR-C5 | Plan quotas enforced: stores, products, storage GB | M |
| FR-C6 | Multiple stores per seller (plan-dependent) | S |

### 4.4 AI generation

| ID | Requirement | Pri |
|---|---|---|
| FR-D1 | One-click generation producing a complete `StoreLayout` | M |
| FR-D2 | Async job with progress states and failure/retry | M |
| FR-D3 | Auto background removal / square-crop of product images | S |
| FR-D4 | LLM-generated signage, welcome text, product blurbs (editable) | S |
| FR-D5 | Template auto-selection from category + product count | M |
| FR-D6 | Regenerate preserving manual overrides | S |

### 4.5 Customize & publish

| ID | Requirement | Pri |
|---|---|---|
| FR-E1 | Choose among ≥3 layout templates | M |
| FR-E2 | Reorder products, mark featured | M |
| FR-E3 | Theme presets (wall, floor, lighting) | M |
| FR-E4 | Edit signage text | S |
| FR-E5 | Publish / unpublish; public URL `/store/[slug]` | M |
| FR-E6 | Embed snippet | C |

### 4.6 Buyer experience

| ID | Requirement | Pri |
|---|---|---|
| FR-F1 | Marketplace grid of published stores with search/filter by category | M |
| FR-F2 | 3D viewer: first-person walk + orbit, product hotspots | M |
| FR-F3 | Product detail panel | M |
| FR-F4 | Order form with contact + address + card UI (not charged) | M |
| FR-F5 | Order summary + confirm → order record + emails | M |
| FR-F6 | 2D list-view fallback (mobile / accessibility / WebGL unsupported) | M |
| FR-F7 | No buyer account required | M |

### 4.7 Orders

| ID | Requirement | Pri |
|---|---|---|
| FR-G1 | Seller order list and detail | M |
| FR-G2 | Mark fulfilled / cancel with optional note email | S |
| FR-G3 | Buyer receipt email with product image | M |
| FR-G4 | Seller notification email with product image + buyer contact | M |

### 4.8 Admin

| ID | Requirement | Pri |
|---|---|---|
| FR-H1 | List sellers, subscriptions, generation jobs (status, duration) | S |
| FR-H2 | Force-unpublish a store (abuse) | S |

---

## 5. Routes & information architecture

### 5.1 Route map

| Route | Today | Change | Auth |
|---|---|---|---|
| `/` | Art-transformation landing (`home/*`, `new-hero`) | **Rewrite** copy & visuals: "Your store in 3D, automatically". Reuse `Hero`, `HowItWorks` (3 steps: Upload → Generate → Publish), `ModuleTeaser` → store showcase | Public |
| `/signup` | Client-only, localStorage | **Wire** to real auth; redirect `/pricing?onboarding=1` | Public |
| `/login` | Client-only | **Wire** to real auth; redirect `/dashboard` | Public |
| `/forgot-password`, `/reset-password` | — | **New** | Public |
| `/pricing` | Art tiers, credits, compare table | **Rewrite** tiers (§12); remove `CreditsSection`, `creditPacks`, `enterpriseTiers`; keep `PricingCard`, `CompareTable`, `FAQAccordion` | Public |
| `/billing` | Fake card form | **Replace** with server action creating Stripe Checkout Session → redirect. Keep route as thin "Redirecting to secure checkout…" page | Seller |
| `/billing/success`, `/billing/cancel` | — | **New** return URLs | Seller |
| `/dashboard` | `/project` (image grid) | **Rename & rebuild**: overview counters, stores list, empty state | Seller |
| `/dashboard/stores/new` | — | **New** store info form | Seller |
| `/dashboard/stores/[id]` | — | **New** store home (status, publish toggle, share) | Seller |
| `/dashboard/stores/[id]/products` | — | **New** product CRUD + CSV import (reuse upload UX from `project/page.tsx`) | Seller |
| `/dashboard/stores/[id]/generate` | — | **New** job progress screen | Seller |
| `/dashboard/stores/[id]/preview` | — | **New** viewer + customize panel | Seller |
| `/dashboard/orders`, `/dashboard/orders/[id]` | — | **New** | Seller |
| `/dashboard/settings` | — | **New**: profile, Customer Portal link, delete account | Seller |
| `/explore` | 12 module cards → Metasteps | **Rebuild** as Marketplace of published stores; **reuse** `ModuleCard` visual design (rename `StoreCard`); artwork = store logo/hero or generated cover | Public |
| `/explore/[id]` | Module workspace | **Remove**; `ModuleWorkspace.tsx` deleted | — |
| `/store/[slug]` | — | **New** public 3D viewer | Public |
| `/store/[slug]/embed` | — | **New** chrome-less viewer | Public |
| `/store/[slug]/order/[orderId]` | — | **New** confirmation page | Public |
| `/resources`, `/resources/blog`, `/resources/faq`, `/resources/tutorials` | Blog / FAQ / Tutorials | **Keep as-is** (to be revised later, one block at a time) | Public |
| `/resources/blog/[slug]`, `/resources/guides`, `/resources/video-tutorials`, `/resources/glossary` | Redirect stubs | **Keep as-is** (legacy redirects) | Public |
| `/contact` | Contact form | **Keep** | Public |
| `/project` | Image upload | **Redirect** → `/dashboard` | — |
| `/new-hero` | Alt landing | **Remove** after `/` rewrite | — |
| `/admin` | — | **New** minimal tables (FR-H) | Admin |
| `/api/webhooks/stripe` | — | **New** route handler | Stripe signature |
| `/api/jobs/[id]` | — | **New** job status polling | Seller |

### 5.2 Component changes

| File | Action |
|---|---|
| `src/lib/auth.ts` | **Replace** localStorage helpers with server auth helpers (`getSession`, `requireSeller`) |
| `src/lib/data.ts` | **Remove** `modules`, `categoryIcon`, `creditPacks`, `enterpriseTiers`, `faqs`; **rewrite** `pricingTiers`, `compareFeatures`; **keep** `blogPosts`, `tutorials`, `faqCategories` |
| `src/components/explore/ModuleCard.tsx` | **Rename** → `StoreCard.tsx`; keep artwork system as fallback covers; accept `Store` type |
| `src/components/explore/ModuleWorkspace.tsx` | **Delete** |
| `src/components/pricing/CreditsSection.tsx`, `EnterpriseCard.tsx` | **Delete** |
| `src/components/Nav.tsx` | Links: Marketplace, Resources, Pricing, Contact; auth-aware right side (Log in / Get started ↔ Dashboard / avatar) |
| `src/components/viewer/*` | **New**: `StoreScene`, `ProductHotspot`, `ViewerControls`, `ProductPanel`, `OrderForm`, `ListView` |
| `src/components/dashboard/*` | **New**: `StoreForm`, `ProductForm`, `ProductTable`, `CsvImport`, `GenerationProgress`, `CustomizePanel`, `OrdersTable` |

### 5.3 Navigation

```
Public:  Logo | Marketplace | Resources ▾ | Pricing | Contact        [Log in] [Get started]
Seller:  Logo | Marketplace | Resources ▾ | Pricing | Contact        [Dashboard] [Avatar ▾ → Settings, Billing, Log out]
Dashboard sidebar: Overview · Stores · Orders · Settings
```

---

## 6. Data model

### 6.1 ERD

```mermaid
erDiagram
  USER ||--o| SELLER : has
  SELLER ||--o| SUBSCRIPTION : has
  SELLER ||--o{ STORE : owns
  STORE ||--o{ PRODUCT : contains
  PRODUCT ||--o{ PRODUCT_IMAGE : has
  STORE ||--o{ GENERATION_JOB : runs
  STORE ||--o{ ORDER : receives
  ORDER ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : referenced
  ORDER ||--o{ EMAIL_LOG : triggers

  USER {
    uuid id PK
    string email UK
    string password_hash
    string name
    enum role "seller|admin"
    timestamp created_at
  }
  SELLER {
    uuid id PK
    uuid user_id FK
    string stripe_customer_id UK
    string business_name
  }
  SUBSCRIPTION {
    uuid id PK
    uuid seller_id FK
    string stripe_subscription_id UK
    enum plan "starter|growth|business"
    enum status "trialing|active|past_due|canceled"
    timestamp trial_ends_at
    timestamp current_period_end
    timestamp canceled_at
  }
  STORE {
    uuid id PK
    uuid seller_id FK
    string slug UK
    string name
    string logo_url
    text description
    enum category
    string vibe
    enum template "gallery|boutique|showroom"
    json theme
    json layout
    enum status "draft|generating|ready|published"
    string cover_url
    timestamp published_at
  }
  PRODUCT {
    uuid id PK
    uuid store_id FK
    string name
    text description
    integer price_cents
    string currency
    boolean featured
    integer sort_order
    text ai_blurb
  }
  PRODUCT_IMAGE {
    uuid id PK
    uuid product_id FK
    string url
    string processed_url
    integer width
    integer height
    integer bytes
    integer position
  }
  GENERATION_JOB {
    uuid id PK
    uuid store_id FK
    enum status "queued|running|succeeded|failed"
    string step
    integer progress
    text error
    timestamp started_at
    timestamp finished_at
  }
  ORDER {
    uuid id PK
    uuid store_id FK
    string reference UK
    string buyer_name
    string buyer_email
    string buyer_phone
    text buyer_address
    integer total_cents
    string currency
    enum status "requested|fulfilled|canceled"
    text seller_note
    timestamp created_at
  }
  ORDER_ITEM {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    string product_name
    integer unit_price_cents
    integer quantity
    string image_url
  }
  EMAIL_LOG {
    uuid id PK
    uuid order_id FK
    enum template
    string to
    string provider_id
    enum status "sent|failed"
    timestamp sent_at
  }
```

### 6.2 Notes

- Prices stored as integer cents; `currency` ISO-4217 (default `USD`).
- `ORDER_ITEM` snapshots product name/price/image so later edits don't alter history.
- **No card data columns exist anywhere** (see §9.3).
- `STORE.layout` is versioned JSON (§6.3); `theme` holds preset ids.

### 6.3 `StoreLayout` JSON (v1)

```jsonc
{
  "version": 1,
  "template": "boutique",
  "theme": { "wall": "warm-plaster", "floor": "oak", "lighting": "soft-day" },
  "signage": { "title": "Nourah Studio", "welcome": "Hand-made ceramics, fired in small batches." },
  "slots": [
    { "id": "entrance-1", "kind": "pedestal", "position": [0, 0, -3], "rotation": [0, 0, 0], "productId": "…", "featured": true },
    { "id": "wall-l-1",   "kind": "frame",    "position": [-4, 1.5, -6], "rotation": [0, 1.57, 0], "productId": "…" }
  ],
  "spawn": { "position": [0, 1.6, 4], "lookAt": [0, 1.2, 0] }
}
```

Each template defines a fixed set of slots (`pedestal`, `frame`, `shelf`, `rack`). Generation fills slots; customization edits `productId`/`featured`/order.

---

## 7. AI store generation pipeline

**v1 is templated + LLM-assisted.** No generative 3D geometry. This is stated in the UI as "AI-arranged" to avoid over-promising.

```mermaid
sequenceDiagram
  participant S as Seller UI
  participant API as Next.js server action
  participant Q as Job queue
  participant W as Worker
  participant IMG as Image service
  participant LLM as LLM
  participant DB as Postgres

  S->>API: Generate(storeId)
  API->>DB: insert GenerationJob(queued)
  API->>Q: enqueue(jobId)
  API-->>S: jobId
  loop poll /api/jobs/[id]
    S->>API: status?
    API-->>S: step, progress
  end
  Q->>W: run(jobId)
  W->>DB: status=running, step=analyze
  W->>IMG: bg-remove + square-crop each image
  W->>LLM: categorize products, write signage & blurbs
  W->>W: choose template (rules), assign products → slots
  W->>DB: store.layout, store.cover_url, status=ready
  W->>DB: job succeeded
```

### 7.1 Steps

| Step | Logic | Output |
|---|---|---|
| **Analyze** | Read products + images; compute count, aspect ratios, price range | Metadata |
| **Process images** | Background removal (e.g., `rembg`/Remove.bg API) → square-crop → WebP ≤1024px | `PRODUCT_IMAGE.processed_url` |
| **Categorize** | LLM prompt: product names/descriptions → tags (`wearable`, `flat-art`, `object`, `food`) | Tags per product |
| **Choose template** | Rules: mostly `flat-art` → **Gallery**; `wearable` → **Boutique**; `object`/`electronics` → **Showroom**; seller's `vibe` text can override via LLM suggestion | `STORE.template` |
| **Place** | Featured first at entrance slots; then round-robin by tag into compatible slot kinds; overflow → additional room module (max 50 products v1) | `layout.slots` |
| **Write copy** | LLM: welcome sign, section labels, ≤30-word blurb per product (editable) | `signage`, `ai_blurb` |
| **Cover** | Server-side render of viewer at `spawn` → PNG (or fallback to illustrated SVG cover from `StoreCard`) | `STORE.cover_url` |

### 7.2 Failure handling

- Any step failure → `job.status = failed`, `error` stored, seller sees **Retry**.
- Image step failures are per-image: fall back to original image, continue.
- LLM failures → fall back to store name / product name as copy, continue.
- Timeout 5 min per job.

### 7.3 v2 upgrade path (out of scope)

Text-to-3D props, custom room geometry from vibe text, seller-uploaded GLB rooms, automatic re-layout on product changes.

---

## 8. 3D store viewer

### 8.1 Rendering

- **React Three Fiber** + **drei** inside a client component; scene built from `StoreLayout`.
- Templates shipped as optimized GLB room shells (≤3 MB each, Draco-compressed) + material presets for theme.
- Products rendered as textured planes (frames) or on pedestals as billboards / simple extrusions; `processed_url` textures ≤1024px.
- Lazy-load textures by proximity; `Suspense` skeleton with progress bar.

### 8.2 Controls

| Device | Mode | Input |
|---|---|---|
| Desktop | First-person walk (default) | WASD / arrows + mouse-look (pointer lock optional); `Tab` toggles orbit |
| Desktop | Orbit | Drag rotate, wheel zoom |
| Mobile | Orbit + tap-to-move | Touch drag, pinch zoom, tap floor to move |
| All | Product hotspots | Hover glow / tap → `ProductPanel` |
| All | **List view** toggle | 2D product grid (same data), full keyboard navigable |

### 8.3 Performance budget

- First interactive ≤4 s on mid-range laptop / 4G.
- ≤50 products per scene; ≤60 draw calls for room shell; total scene payload ≤15 MB.
- Detect no-WebGL → auto-open List view.

### 8.4 Accessibility

- All hotspots have keyboard focus equivalents via List view.
- Product panel is a proper dialog (focus trap, `Esc` closes).
- Reduced-motion preference disables camera easing.

---

## 9. Payments & subscriptions

### 9.1 Seller subscriptions (Stripe)

- Products/Prices in Stripe mirror §12 tiers (monthly; yearly optional later).
- **Checkout Session**: `mode=subscription`, `subscription_data.trial_period_days=7`, `payment_method_collection=always`, `success_url=/billing/success?session_id=…`, `cancel_url=/billing/cancel`.
- **Customer Portal**: cancel, update card, switch plan.
- **Webhooks** (`/api/webhooks/stripe`, signature verified):

| Event | Action |
|---|---|
| `checkout.session.completed` | Create `Subscription`, link `stripe_customer_id` |
| `customer.subscription.updated` | Sync status/plan/period end |
| `customer.subscription.deleted` | Status `canceled`; unpublish stores; schedule 30-day deletion |
| `invoice.payment_failed` | Status `past_due`; email seller |
| `invoice.paid` | Status `active` |
| `customer.subscription.trial_will_end` | Send trial-ending email |

### 9.2 Entitlements

Server-side check on every dashboard mutation and on publish: `subscription.status in (trialing, active)` and quotas not exceeded (§11).

### 9.3 Buyer orders — **no charge in MVP**

- The order form displays card fields (number, expiry, CVC) to match a familiar checkout flow, **but**:
  - Fields are validated for format **in the browser only** (Luhn, MM/YY, 3–4 digits).
  - Values are **never included in the request body**, never logged, never stored. The submit handler strips them before calling the server action.
  - The form shows: *"Order request — no payment is taken now. The seller will contact you to complete the purchase."*
- Server records `Order(status=requested)` and sends emails.
- **Post-MVP:** replace card fields with Stripe Elements + PaymentIntent; onboard sellers via Stripe Connect Express so funds settle to sellers directly.

---

## 10. Email

Provider: **Resend** (React Email templates) — recommended; any SMTP-compatible provider works.

| Template | To | Trigger | Content |
|---|---|---|---|
| `welcome` | Seller | Signup | Getting-started steps, dashboard link |
| `trial_ending` | Seller | Stripe `trial_will_end` (T-3d) | Trial end date, plan price, manage-billing link |
| `payment_failed` | Seller | `invoice.payment_failed` | Update card link, grace period |
| `store_published` | Seller | Publish | Public URL, share/embed snippet |
| **`order_receipt`** | **Buyer** | Order confirm | Order ref, **product image**, name, qty, price, seller name & contact, "no payment taken yet" note |
| **`order_new`** | **Seller** | Order confirm | Order ref, **product image**, buyer name/email/phone/address, link to `/dashboard/orders/[id]` |
| `order_fulfilled` / `order_canceled` | Buyer | Seller action | Status + optional seller note |

All sends logged to `EMAIL_LOG`; failures retried 3× with backoff.

---

## 11. Storage & limits

- Object storage: **Vercel Blob** (simplest on Vercel) or S3-compatible (R2/S3). Public-read URLs for product/logo/cover images; signed uploads from the browser.
- Validation: `image/jpeg|png|webp`, ≤10 MB each, ≤5 images per product; server re-encodes to WebP.
- Storage accounting: sum of `PRODUCT_IMAGE.bytes` (original + processed) + logo + cover per seller; shown in dashboard.
- Quota enforcement at upload time (HTTP 413 with friendly message) and at publish.

---

## 12. Pricing tiers

All plans: **7-day free trial**, card required, cancel anytime. Prices are proposals.

| | **Starter** | **Growth** (popular) | **Business** |
|---|---|---|---|
| Monthly | $19 | $49 | $129 |
| Stores | 1 | 3 | 10 |
| Products / store | 25 | 100 | 500 |
| Storage | 2 GB | 10 GB | 50 GB |
| Regenerations / month | 5 | 25 | Unlimited |
| Templates | Gallery | All | All |
| Custom signage & theme | — | Yes | Yes |
| Embed on your site | — | Yes | Yes |
| Order notifications | Email | Email | Email + CSV export |
| Support | Community | Standard | Priority |

Replaces `pricingTiers` / `compareFeatures` in `src/lib/data.ts`. `creditPacks` and `enterpriseTiers` removed (an "Enterprise — contact us" card can remain as a static CTA).

---

## 13. Non-functional requirements

| Area | Requirement |
|---|---|
| **Security** | Server-side sessions (HTTP-only cookies); all dashboard mutations authorize `store.seller_id == session.seller_id`; Stripe webhook signature verification; rate-limit order submissions (per IP/email) and signups |
| **Privacy / PCI** | No card data ever reaches the server or logs (§9.3). Buyer PII stored only in `ORDER`; deletable on request |
| **Data retention** | Canceled sellers: 30 days then hard delete (DB rows + blobs) |
| **Performance** | Marketplace LCP ≤2.5 s; viewer interactive ≤4 s (§8.3); generation job ≤5 min |
| **Availability** | Stateless Next.js on Vercel; managed Postgres; job worker idempotent |
| **Accessibility** | WCAG 2.1 AA for all non-3D UI; List view fallback for the viewer |
| **Observability** | Structured logs, error tracking (Sentry), job metrics (duration, failure rate), email delivery status |
| **Content safety** | Seller ToS acceptance; admin force-unpublish; image moderation API (C) |

---

## 14. Tech stack

Existing → keep: **Next.js 16 (App Router, Turbopack)**, React 19, Tailwind v4, Phosphor icons, `motion`.

| Concern | Recommendation | Alternative | Decision |
|---|---|---|---|
| Database | Postgres (Neon / Vercel Postgres) + **Prisma** | Supabase (Postgres + RLS) | ☐ confirm |
| Auth | **Auth.js v5** (credentials + optional Google) | Supabase Auth, Clerk | ☐ confirm |
| Payments | **Stripe** (Checkout, Portal, Webhooks) | — | ✅ |
| Email | **Resend** + React Email | Postmark, SES | ☐ confirm |
| Storage | **Vercel Blob** | Cloudflare R2 / S3 | ☐ confirm |
| Jobs | **Inngest** (or Vercel Cron + DB queue) | BullMQ + Redis | ☐ confirm |
| 3D | **React Three Fiber** + drei | Babylon.js | ☐ confirm |
| Image processing | `sharp` + Remove.bg API (or `rembg` service) | Cloudinary | ☐ confirm |
| LLM | OpenAI / Anthropic via SDK; small model for copy & tags | — | ☐ confirm |
| Validation | `zod` for forms & server actions | — | ✅ |

> Add dependencies with `npm add <pkg>` and prefer versions published ≥7 days ago.

---

## 15. Milestones

| # | Milestone | Scope | Exit criteria |
|---|---|---|---|
| **M0** | Pivot shell | Rewrite `/` copy, nav labels, pricing tiers data; `/project` → `/dashboard` redirect; remove module workspace & credits UI | Site reads as the new product; build green |
| **M1** | Real accounts & data | Postgres + Prisma schema (§6), Auth.js signup/login/reset, seller dashboard: create store, product CRUD, image uploads to Blob, quotas | Seller can persist a store with products across devices |
| **M2** | Generation + viewer + publish | Job queue, image processing, LLM copy, template placement → `layout`; R3F viewer with hotspots + List view; customize panel; publish to `/store/[slug]` | Seller publishes a walkable store from uploaded products |
| **M3** | Subscriptions | Stripe Checkout with 7-day trial, Portal, webhooks, entitlement checks, lifecycle emails | Trial → active → cancel flows verified in Stripe test mode |
| **M4** | Buyer orders | Product panel → order form (card UI, not charged) → order record → buyer & seller emails with image → confirmation; seller orders view | Order emails received with product picture |
| **M5** | Marketplace & polish | `/explore` store grid with search/filter, covers, admin tables, observability, a11y pass | Public marketplace live; Lighthouse ≥90 on non-3D pages |

---

## 16. Open questions

1. **Money flow post-MVP:** Stripe Connect Express (funds to seller) vs platform as merchant of record with payouts?
2. **Currencies & tax:** single currency (USD) in MVP? Display-only conversion later?
3. **Order quantity:** single item per order (simplest) or multi-item cart?
4. **Refund / dispute policy** once real charging exists.
5. **Moderation:** what's disallowed (counterfeits, adult content)? Automated or manual review before publish?
6. **Custom domains / white-label** for Business tier?
7. **Yearly billing** discount?
8. **Seller identity verification** before publish (reduce scam stores)?
9. **Who owns the illustrated card artwork** currently in `ModuleCard.tsx` — reuse as default covers, or always render real store thumbnails?

---

## 17. Acceptance criteria

### Seller

- [ ] Signup → plan → Stripe Checkout (card required) → dashboard, with `Subscription.status = trialing` and `trial_ends_at = now + 7d`.
- [ ] Seller can cancel from Customer Portal; status becomes `canceled` at period end; stores unpublish automatically.
- [ ] Seller creates a store with logo, description, category; adds ≥1 product with images; images appear in object storage and count toward quota.
- [ ] Exceeding plan quota (products/storage) is blocked with a clear message.
- [ ] Clicking **Generate** shows step progress and completes in ≤5 min with a populated 3D preview.
- [ ] Seller can switch template, reorder/feature products, change theme, edit signage, and save.
- [ ] **Publish** creates a public `/store/[slug]` page; **Unpublish** shows the closed-store page.
- [ ] Seller with `canceled` subscription cannot publish or edit (read-only dashboard).

### Buyer

- [ ] `/explore` lists only published stores, filterable by category.
- [ ] `/store/[slug]` loads on desktop and mobile; List view available; no-WebGL browsers auto-fallback.
- [ ] Clicking a product opens the detail panel; **Buy** opens the order form.
- [ ] Card fields validate format client-side; network request body contains **no** card data (verified in DevTools/tests).
- [ ] Confirming creates an `Order`, shows a confirmation with reference, and within 60 s sends:
  - [ ] buyer email containing the product image, price, seller contact, "no payment taken" note;
  - [ ] seller email containing the product image and buyer contact details.

### Platform

- [ ] Stripe webhooks are signature-verified and idempotent (replaying an event does not duplicate rows).
- [ ] Every seller mutation is rejected for a store the session does not own (403).
- [ ] `/resources/*` pages are unchanged from current behavior.
- [ ] `npm run build` and lint pass; no localStorage-based auth remains.
