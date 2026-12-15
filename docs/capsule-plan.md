# Countelle 2027 Valentine Love Notes Capsule — Architecture & Implementation Plan

> Prepared in Phase 1 (2026-12-15) for Phase 2 implementation (Claude) and Phase 3 QA review (Antigravity).
> Authoritative owner brief: `/Users/hemrmicloud.com/.orca/bots/countelle/memory/capsule-brief.md`.

---

## 1. Architecture Overview

Countelle remains an **Astro 7.3.7 static site (`output: 'static'`, `trailingSlash: 'always'`)** hosted on **Cloudflare Pages** (project `countelle`, custom domain `https://countelle.com`, Git-connected to `main` with daily automated rebuild via `.github/workflows/daily-rebuild.yml` at `05:05 UTC`).

All dynamic Love Notes Capsule functionality is added **strictly via Cloudflare Pages Functions (`functions/`) + Cloudflare D1 (`DB` → `countelle-capsules`)**, so the existing 53 prerendered static pages, countdown math, daily auto-build, and SEO metadata remain untouched.

### Key Architectural Invariants
1. **Static core untouched**: `astro.config.mjs` stays `output: 'static'`. Existing 53 routes keep identical `<title>`, `<meta name="description">`, `<h1>`, URLs, and countdown logic (verified against `tests/fixtures/seo-baseline.json`).
2. **Sitemap grows 53 → exactly 55**: Only `/valentine-love-notes/` and `/14-days-of-love-notes/` are added to `src/data/routes.json` (`enOnlyRoutes` + `sitemapPaths`), `src/data/sitemapLastmod.ts`, `src/data/llmsDirectory.ts`, and `BaseLayout.astro` footer. Dynamic `/c/*` routes are NEVER in `sitemap.xml` or `llms.txt`.
3. **Noindex + zero ads on `/c/*`**: `functions/c/[slug]/index.ts` and `functions/c/[slug]/manage.ts` ALWAYS emit `X-Robots-Tag: noindex, nofollow`, `<meta name="robots" content="noindex, nofollow">`, `Cache-Control: no-store`, and strict CSP; they NEVER load `adsbygoogle.js` or render ad containers. `BaseLayout.astro` also keeps route-level `disableAds?: boolean` support (currently no page loads `adsbygoogle.js`, enforced by `scripts/validate-site.mjs`).
4. **Strict multi-app Creem webhook isolation**: SheetPerch and Countelle may share the same Creem account. `POST /api/checkout` attaches `metadata: { app: "countelle", capsule_slug: slug }`. `POST /api/webhooks/creem` verifies HMAC-SHA256 signature first, then checks `eventType === "checkout.completed"`, `product_id === env.CREEM_PRODUCT_ID`, and `metadata.app === "countelle"`. Every non-matching event returns HTTP `200 {"ignored":true}` — NEVER 4xx/5xx.
5. **No plaintext secrets or user accounts**: Creator authentication is a no-login three-word passcode stored only as a SHA-256 hash in D1 (`edit_token_hash`). All records expire at `2027-05-15T00:00:00Z`. No mock payment mode in production.
6. **XSS-safe by construction**: Every user-supplied field (`senderName`, `recipientName`, `title`, `message`, `couponText`) is rendered as escaped text (`textContent` on client, `escapeHtml()` on server HTML), max 500 chars per note, no image uploads, and `songUrl` is restricted to `https:` Spotify/YouTube hosts.

---

## 2. File Map

### Phase 1 Scaffolded (Committed on `heme9999/capsule-mvp`)
| Path | Purpose |
| --- | --- |
| `docs/capsule-plan.md` | This architecture, API contract, security, and test plan |
| `migrations/0001_create_capsules.sql` | Exact D1 schema + `idx_capsules_expires_at` + `idx_capsules_ip_created` |
| `wrangler.toml` | Cloudflare Pages config (`pages_build_output_dir = "dist"`, `DB` D1 binding placeholder, `PUBLIC_CAPSULE_PRICE = "9.99"`, `CREEM_MODE = "live"`) |
| `vitest.config.ts` | Vitest configuration (`tests/**/*.test.ts`) |
| `tests/fixtures/seo-baseline.json` | Frozen `<title>`, `<meta name="description">`, `<h1>` baseline for all 53 existing routes |
| `src/lib/capsule/types.ts` | Shared domain types, constants, reserved slugs, API DTOs |
| `src/lib/capsule/dates.ts` | 2027 date alignment & server-side locked-day stripping stubs |
| `src/lib/capsule/escaping.ts` | HTML escaping, text sanitization, Spotify/YouTube URL allowlist, slug validation stubs |
| `src/lib/capsule/hashing.ts` | Web Crypto SHA-256, HMAC-SHA256, timing-safe compare, slug/passcode/PIN/IP hashing stubs |
| `src/lib/capsule/creem.ts` | Creem checkout client & webhook signature/isolation evaluator stubs |
| `functions/_shared/types.ts` | Structural Cloudflare D1 & PagesContext types + JSON/HTML response helpers |
| `functions/api/capsules/index.ts` | `POST /api/capsules` stub |
| `functions/api/capsules/[slug].ts` | `GET /api/capsules/:slug` & `PATCH /api/capsules/:slug` stubs |
| `functions/api/checkout.ts` | `POST /api/checkout` stub |
| `functions/api/webhooks/creem.ts` | `POST /api/webhooks/creem` stub |
| `functions/c/[slug]/index.ts` | `GET /c/:slug` recipient view stub |
| `functions/c/[slug]/manage.ts` | `GET /c/:slug/manage` creator manage view stub |
| `.gitignore` | Updated to ignore `.orca-handoff.md` and `.dev.vars` |

### Phase 2 Implementation & Updates (Claude)
| Path | Action |
| --- | --- |
| `src/lib/capsule/{dates,escaping,hashing,creem}.ts` | Implement all stubbed functions |
| `src/lib/capsule/presets.ts` | New: Sweet, Funny, Long-Distance, and Date Night Coupons 14-day preset libraries (shared between `/valentine-love-notes/` and `/14-days-of-love-notes/`) |
| `src/lib/capsule/ics.ts` | New: Pure `.ics` calendar reminder generator (daily 09:00 local reminder across capsule dates with capsule URL) |
| `src/lib/capsule/qr.ts` | New (optional tiny pure-TS QR or short-link badge renderer for the 9:16 Canvas PNG card on `/c/[slug]`) |
| `functions/api/capsules/index.ts` | Implement `POST /api/capsules` |
| `functions/api/capsules/[slug].ts` | Implement `GET` & `PATCH /api/capsules/:slug` |
| `functions/api/checkout.ts` | Implement `POST /api/checkout` |
| `functions/api/webhooks/creem.ts` | Implement `POST /api/webhooks/creem` (+ optional async Resend confirmation email) |
| `functions/c/[slug]/index.ts` | Implement recipient envelope UI, PIN gate, daily unlock countdown, `.ics` export, 9:16 Canvas PNG share image, sticky CTA |
| `functions/c/[slug]/manage.ts` | Implement creator manage UI, localStorage + passcode unlock, `?paid=1` banner, note/theme/slug/PIN editor, `@media print` 300-DPI A4 keepsake PDF |
| `public/capsule-client.js` (or inline/bundled JS under `public/assets/`) | Client runtime for `/c/[slug]` and `/c/[slug]/manage` (keeps Pages Functions small and CSP `script-src 'self'` friendly) |
| `public/capsule.css` | Shared theme styles (`classic-cream`, `midnight-gold`, `blush-wax`, `vintage-rose`) + `@media print` A4 keepsake layout for `/c/*` |
| `src/pages/valentines-day/index.astro` | Insert conversion CTA card directly below `<Countdown ... />` (NO `<h2>`, NO TDH/countdown changes, NO `COMMERCIAL_WORD_RE` terms) |
| `src/pages/valentine-love-notes/index.astro` | New static SEO + interactive 3-step generator page (indexable, >= 600 words editorial + free vs paid table + FAQ) |
| `src/pages/14-days-of-love-notes/index.astro` | New static SEO template library page (indexable, 4 categories, copy single note + load preset into `/valentine-love-notes/?preset=...`, >= 1000 words + FAQ) |
| `src/pages/privacy/index.astro` | Keep TDH; add Love Notes Capsules D1/localStorage/Creem data terms; update `Last updated` to December 15, 2026 |
| `src/pages/terms/index.astro` | Keep TDH; add "Digital Products, Payments, and Refunds" section; update `Last reviewed` to December 15, 2026 |
| `src/pages/authors/index.astro` | Keep TDH; soften "pure static / no user forms" wording; fix `Spain's<em>` missing space and `strategies— without` extra space |
| `src/data/routes.json`, `src/lib/i18n.ts`, `src/data/sitemapLastmod.ts`, `src/data/llmsDirectory.ts`, `src/layouts/BaseLayout.astro` | Register `/valentine-love-notes/` and `/14-days-of-love-notes/` (sitemap 53 → 55, footer links, `llms.txt`, `lastmod`, `disableAds` prop) |
| `public/_headers` | Add `/c/*` `X-Robots-Tag: noindex, nofollow` defense-in-depth (in addition to Function response headers) |
| `scripts/validate-site.mjs` | Support 55 routes, register `/valentine-love-notes/` (WebApplication + FAQPage + >= 600w) and `/14-days-of-love-notes/` (Article + FAQPage + >= 1000w), scope `COMMERCIAL_WORD_RE` exemption ONLY to the new capsule pages + `/terms/` |
| `tests/countdown.test.ts` | Update `SITEMAP_PATHS` size assertion 53 → 55 |
| `tests/seo-regression.test.ts` | New: asserts zero TDH regression on all 53 routes in `seo-baseline.json`, sitemap == 55, no `/c/*` in sitemap |
| `tests/capsule-dates.test.ts` | New: 2027 3/7/14 alignment, timezone boundary dates, server-side stripping |
| `tests/capsule-security.test.ts` | New: XSS escaping, URL allowlist, passcode/PIN hashing, custom slug regex + reserved blacklist |
| `tests/capsule-api.test.ts` | New: full handler tests (with in-memory D1 mock) for all 5 API endpoints + `/c/*` headers/no-ads + free/paid boundaries + rate limit |
| `tests/creem-webhook.test.ts` | New: HMAC verify (valid, uppercase, invalid, missing), idempotent update, SheetPerch cross-site event → 200 `{ ignored: true }` |

---

## 3. API Contracts (`functions/api/`)

All API endpoints return `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. Max JSON request body: `32 KiB` (`413` if exceeded; `415` if `Content-Type` is not `application/json` on JSON endpoints; `400` on invalid JSON).

### 3.1 `POST /api/capsules` (`functions/api/capsules/index.ts`)
Creates a new unpaid capsule (`is_paid = 0`).

- **Headers**: `Content-Type: application/json` (client IP read from `CF-Connecting-IP`, fallback `X-Forwarded-For`, fallback `"unknown"`).
- **Request Body** (`CreateCapsuleRequest`):
  ```json
  {
    "senderName": "Alex",
    "recipientName": "Sam",
    "duration": 7,
    "theme": "classic-cream",
    "days": [
      { "day": 1, "title": "Day 1", "message": "Remember our first coffee..." },
      { "day": 2, "title": "Day 2", "message": "..." }
    ]
  }
  ```
- **Validation & Business Rules**:
  - `senderName`, `recipientName`: required, trimmed, 1..60 chars.
  - `duration`: required, must be `3`, `7`, or `14`.
  - `theme`: optional (defaults to `"classic-cream"`). On creation (`is_paid = 0`), non-classic theme is accepted in preview on the client, OR stored as `"classic-cream"` when `duration === 3` free; if user chooses `7` or `14` days (or paid theme) intending to unlock via checkout immediately after creation, allow storing the requested `duration` (`7`/`14`) and `theme` draft ONLY with `is_paid = 0`, while enforcing the free/paid gate at **read/serve time** AND **PATCH time** — wait: let's make this crystal clear and airtight!
    - **Cleanest free/paid boundary**:
      - On `POST /api/capsules`:
        - Users may pick `duration` in `{3, 7, 14}` and fill up to 3 notes free (or all notes in draft before checkout — wait: brief says *"No paywall on entry; may pick 7/14 and fill first 3 notes free; 'Preview & Unlock Full Capsule' shows preview + $9.99 Creem checkout. 3-day free can generate share link directly."*).
        - Therefore on `POST /api/capsules`:
          - If `duration === 3`: free capsule! Must use `theme = "classic-cream"`, max 3 days, no `songUrl`, no `couponText`. (If paid-only fields `songUrl`/`couponText`/paid theme are sent with `duration === 3` or unpaid: either reject with `403 { error, code: "payment_required" }` or only allow saving a draft awaiting checkout when `duration` is `7`/`14` — better: **strict rule**: on creation (`is_paid = 0`), `theme` MUST be `"classic-cream"` unless paid, OR allow creating a `7`/`14`-day **draft** with up to 3 notes (and `theme` stored as `"classic-cream"` until paid, or theme selectable on `/manage` after payment), and `songUrl`/`couponText` rejected with `403` while `is_paid === 0`. Even better: allow `POST /api/capsules` to create:
            - `duration: 3` with 1..3 notes, `theme: "classic-cream"`, no `songUrl`, no `couponText` → immediately shareable free capsule (`is_paid = 0`).
            - `duration: 7 | 14` with 1..3 notes (pre-checkout draft; `theme` defaults to `"classic-cream"` or requested theme saved ONLY as preference while recipient view/API enforces free boundary until `is_paid = 1`), no `songUrl`/`couponText` until paid → returns `{ slug, editToken, manageUrl, shareUrl }`, and the generator immediately calls `POST /api/checkout` to unlock!
            - If an unpaid (`is_paid = 0`) `duration: 7 | 14` capsule is accessed by a recipient before payment completes: `GET /api/capsules/:slug` returns `402` or caps visible days to 3 + `classic-cream`? **Best**: recipient `GET /api/capsules/:slug` returns `403 { error: "This capsule has not been unlocked yet", code: "payment_required" }` for unpaid 7/14-day capsules (or only unlocks after `is_paid = 1`), while **manage mode** (`X-Edit-Token`) can always view and trigger checkout! And `POST /api/capsules` rejects `days.length > 3`, non-`classic-cream` theme (if `duration === 3`), `songUrl`, or `couponText` when unpaid with `403 { code: "payment_required" }`!
            - Let's verify against the brief:
              > *"No paywall on entry; may pick 7/14 and fill first 3 notes free; 'Preview & Unlock Full Capsule' shows preview + $9.99 Creem checkout. 3-day free can generate share link directly."*
              > *"PATCH /api/capsules/[slug]: verify X-Edit-Token hash; unpaid can't enable paid fields; paid can atomically change custom slug (conflict 409)."*
            - Perfect! Summary of free vs paid enforcement:
              1. `POST /api/capsules` always inserts `is_paid = 0`.
              2. Rejects `songUrl` or `couponText` on creation (`403 payment_required`) and rejects > 3 filled notes on creation (`403 payment_required`), and rejects non-`classic-cream` theme on `duration = 3` (`403 payment_required`). For `duration` in `{7, 14}` with <= 3 notes, allows creating the pending draft (`theme` stored as requested or `"classic-cream"`, `is_paid = 0`) so the client can immediately call `POST /api/checkout` with `{ slug }` + `X-Edit-Token`!
              3. `GET /api/capsules/:slug` in **recipient mode** for `is_paid === 0 && duration !== 3` returns `403 { error: "Capsule is not unlocked yet", code: "payment_required" }` (so nobody can bypass payment to share a 7/14-day capsule for free!). For `is_paid === 0 && duration === 3`, forces `theme: "classic-cream"` and strips any `songUrl`/`couponText`.
              4. `PATCH /api/capsules/:slug` when `is_paid === 0` rejects ANY paid-only field (`duration` 7/14 upgrade, non-`classic-cream` `theme`, `customSlug`, `pin`, `days.length > 3`, `songUrl`, `couponText`) with `403 { error, code: "payment_required" }`.
              5. Once Creem webhook sets `is_paid = 1`, `PATCH /api/capsules/:slug` unlocks all 7/14 days, all 4 themes, `songUrl`, `couponText`, `customSlug`, and `pin`!
  - `days`: array of `{ day, title?, message }`:
    - Each `message`: required, trimmed, 1..500 chars.
    - Each `title`: optional, trimmed, 0..80 chars.
    - `day`: integer `1..duration`, unique; server computes `unlockDate` from `buildUnlockSchedule(duration)` (never trusts client-sent `unlockDate`).
  - **Rate Limit**: query `SELECT COUNT(*) AS cnt FROM capsules WHERE created_ip_hash = ? AND created_at >= ?` using `idx_capsules_ip_created`:
    - Limit: **5 capsules per IP hash per rolling 1 hour** (and **15 per 24 hours**). Exceeding returns `429 { error: "Too many capsules created. Please try again later.", code: "rate_limited" }` with `Retry-After: 3600`.
  - **Slug & Passcode Generation**:
    - Generate 6-char random slug (`generateRandomSlug()`), retry up to 5 times on PRIMARY KEY collision.
    - Generate plaintext passcode (`generateEditPasscode()`, e.g. `rose-moon-42`). Hash via `hashEditToken(passcode)` and store ONLY the hash in `edit_token_hash`.
    - Set `start_date = getStartDateForDuration(duration)`, `expires_at = "2027-05-15T00:00:00Z"`.
- **Responses**:
  - `201 Created`:
    ```json
    {
      "slug": "x8k2p9",
      "editToken": "rose-moon-42",
      "manageUrl": "https://countelle.com/c/x8k2p9/manage",
      "shareUrl": "https://countelle.com/c/x8k2p9",
      "duration": 3,
      "startDate": "2027-02-12",
      "expiresAt": "2027-05-15T00:00:00Z",
      "isPaid": false
    }
    ```
  - `400 Bad Request`: invalid JSON or field validation failure (`{ error, field? }`)
  - `403 Forbidden`: paid-only field attempted while unpaid (`{ error, code: "payment_required" }`)
  - `413 Payload Too Large` / `415 Unsupported Media Type`
  - `429 Too Many Requests`: IP rate limit exceeded

---

### 3.2 `GET /api/capsules/:slug` (`functions/api/capsules/[slug].ts`)
Reads a capsule in either **manage mode** or **recipient mode**.

- **Query Params**:
  - `tzOffset`: optional integer minutes from UTC, clamped/validated to `-720..840` (default `0` if omitted; `400` if non-numeric or out of range `[-720, 840]`).
    - **Sign convention**: UTC offset in minutes (`UTC+8` = `+480`, `UTC-5` = `-300`; client sends `-new Date().getTimezoneOffset()`).
- **Headers**:
  - `X-Edit-Token`: optional creator passcode. If present and valid (`timingSafeEqual(await hashEditToken(token), row.edit_token_hash)`), switches to **manage mode** (bypasses PIN and date-stripping). If `X-Edit-Token` is sent but **invalid**, returns `401 { error: "Invalid edit passcode", code: "invalid_edit_token" }`.
  - `X-Capsule-Pin`: optional 4-digit PIN (recipient mode).
- **Behavior**:
  1. Validate `slug` param (`isValidSlugParam`); if invalid or not found or `now >= expires_at`, return `404 { error: "Capsule not found" }`.
  2. **Manage mode** (valid `X-Edit-Token`): returns all stored days (`locked: false` on each) + full capsule metadata (never returns `edit_token_hash`, `pin_hash`, `created_ip_hash`, or `owner_email`).
  3. **Recipient mode** (no `X-Edit-Token`):
     - If `row.is_paid === 0 && row.duration !== 3`: return `403 { error: "This capsule is not unlocked yet", code: "payment_required" }`.
     - If `row.pin_hash !== null`:
       - Missing `X-Capsule-Pin` → `401 { pinRequired: true, error: "PIN required" }`.
       - Invalid format or hash mismatch (`hashCapsulePin(row.edit_token_hash, pin) !== row.pin_hash`) → `401 { pinRequired: true, error: "Incorrect PIN" }`.
     - Compute `recipientLocalDate = getRecipientLocalDate(new Date(), tzOffset)`.
     - Call `stripLockedDays(storedDays, recipientLocalDate)`:
       - For every day where `recipientLocalDate < day.unlockDate`, return ONLY `{ day, unlockDate, locked: true }` — **`title`, `message`, `songUrl`, and `couponText` are completely absent from the JSON payload**.
       - For unlocked days (`recipientLocalDate >= day.unlockDate`), return `{ day, unlockDate, title, message, ...(isPaid ? { songUrl, couponText } : {}), locked: false }`.
- **Responses**:
  - `200 OK`: `GetCapsuleResponse`
  - `400 Bad Request`: invalid `tzOffset`
  - `401 Unauthorized`: invalid `X-Edit-Token`, OR `{ pinRequired: true }` when PIN missing/wrong
  - `403 Forbidden`: unpaid 7/14-day capsule accessed in recipient mode
  - `404 Not Found`: unknown or expired capsule

---

### 3.3 `PATCH /api/capsules/:slug` (`functions/api/capsules/[slug].ts`)
Updates capsule content, theme, PIN, or custom slug.

- **Headers**: `Content-Type: application/json`, required `X-Edit-Token`.
- **Auth**: Missing `X-Edit-Token` → `401`. Hash mismatch → `403 { error: "Invalid edit passcode", code: "invalid_edit_token" }`.
- **Free vs Paid Boundary Enforcement** (when `row.is_paid === 0`):
  - Reject with `403 { error: "...", code: "payment_required" }` if request tries to:
    - change `theme` to anything other than `"classic-cream"`,
    - set `duration` to `7` or `14` (or expand `days` beyond 3 entries),
    - include non-empty `songUrl` or `couponText` on any day,
    - set `customSlug`, or
    - set `pin` (non-null/non-empty).
- **Paid Capabilities** (when `row.is_paid === 1`):
  - Edit `senderName`, `recipientName`, `theme` (all 4), `duration` (`3 | 7 | 14`, recomputing `start_date` and every day's `unlockDate`), `days` (up to `duration`, including validated `songUrl` and `couponText`).
  - Set 4-digit `pin` (validated `^\d{4}$`, stored as `hashCapsulePin(row.edit_token_hash, pin)`) or clear (`pin: null` or `""` → `pin_hash = NULL`).
  - **Atomic Custom Slug Rename** (`customSlug`):
    - Validate via `validateCustomSlug(customSlug)` (`^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$`, no `--`, not in `RESERVED_SLUGS`) → `400` if invalid.
    - If `customSlug !== row.slug`, execute `UPDATE capsules SET slug = ?, ... WHERE slug = ? AND edit_token_hash = ?`.
    - Catch SQLite `UNIQUE constraint failed: capsules.slug` (PRIMARY KEY conflict) and return `409 { error: "That custom link is already taken.", code: "slug_taken" }`. (Because `pin_hash` is salted with immutable `edit_token_hash`, renaming `slug` preserves any existing PIN!)
- **Responses**:
  - `200 OK`: `UpdateCapsuleResponse` (contains the updated `slug`, `manageUrl`, `shareUrl`)
  - `400 Bad Request`: invalid fields / invalid slug / invalid PIN / invalid `songUrl`
  - `401 Unauthorized`: missing `X-Edit-Token`
  - `403 Forbidden`: wrong `X-Edit-Token`, or paid field attempted while unpaid (`code: "payment_required"`)
  - `404 Not Found`: capsule not found
  - `409 Conflict`: `customSlug` already exists (`code: "slug_taken"`)

---

### 3.4 `POST /api/checkout` (`functions/api/checkout.ts`)
Creates a Creem one-time checkout session for a capsule.

- **Headers**: `Content-Type: application/json`, required `X-Edit-Token`.
- **Request Body**: `{ "slug": "x8k2p9", "email": "optional@example.com" }`
- **Flow**:
  1. Validate `slug` and verify `X-Edit-Token` against `capsules.edit_token_hash` (`401`/`403`/`404`).
  2. If `row.is_paid === 1`, return `409 { error: "This capsule is already unlocked.", code: "already_paid" }`.
  3. Check `env.CREEM_API_KEY`, `env.CREEM_PRODUCT_ID`, and `resolveCreemMode(env.CREEM_MODE)`. If missing or invalid → **fail closed** with `503 { error: "Checkout is temporarily unavailable. Please try again shortly.", code: "checkout_unavailable" }` (NEVER mock payment in prod).
  4. POST to `${CREEM_API_BASE[mode]}/v1/checkouts` with header `x-api-key: env.CREEM_API_KEY` and JSON body:
     ```json
     {
       "product_id": "<env.CREEM_PRODUCT_ID>",
       "request_id": "cnt_<slug>_<uuid>",
       "success_url": "https://countelle.com/c/<slug>/manage?paid=1",
       "metadata": {
         "app": "countelle",
         "capsule_slug": "<slug>"
       }
     }
     ```
     (Include `customer: { email }` only if valid optional email provided.)
  5. Validate returned `checkout_url` is an `https:` URL; if Creem errors or returns bad payload, return `502 { error: "Checkout service error.", code: "checkout_failed" }`.
- **Responses**:
  - `200 OK`: `{ "checkoutUrl": "https://checkout.creem.io/...", "slug": "x8k2p9" }`
  - `400`, `401`, `403`, `404`, `409` (already paid), `502` (Creem upstream failure), `503` (payments not configured)

---

### 3.5 `POST /api/webhooks/creem` (`functions/api/webhooks/creem.ts`)
Handles Creem payment completion webhooks with strict isolation and idempotency.

- **Headers**: `creem-signature` (lowercase or uppercase hex HMAC-SHA256 of raw body).
- **Flow**:
  1. Read raw body text (`const rawBody = await request.text()`).
  2. If `!env.CREEM_WEBHOOK_SECRET`, fail closed with `503 { error: "Webhook not configured" }`.
  3. Verify `creem-signature` via `verifyHmacSha256Hex(rawBody, sig, env.CREEM_WEBHOOK_SECRET)` (Web Crypto HMAC-SHA256 + constant-time compare). If invalid or missing → `401 { error: "Invalid webhook signature" }`.
  4. Parse JSON (`400` if malformed).
  5. If `!env.CREEM_PRODUCT_ID`, return `503 { error: "Product not configured" }` (so Creem retries once configured).
  6. **Strict Multi-App Isolation** (`evaluateCreemWebhookEvent`):
     - Require `event.eventType === "checkout.completed"`.
     - Extract product ID from `event.object?.product?.id ?? (typeof event.object?.product === 'string' ? event.object.product : undefined) ?? event.object?.order?.product`.
     - Require `productId === env.CREEM_PRODUCT_ID`.
     - Require `event.object?.metadata?.app === "countelle"`.
     - Extract `slug = event.object?.metadata?.capsule_slug` and verify `isValidSlugParam(slug)`.
     - **If ANY of the above checks fail (e.g., a SheetPerch checkout/subscription event or unrelated event type), return HTTP `200 { "ignored": true }` — NEVER 4xx/5xx!**
  7. Extract `orderId = event.object?.order?.id ?? event.id ?? "creem_order"` and `ownerEmail = typeof event.object?.customer === 'object' ? event.object?.customer?.email ?? null : null`.
  8. **Atomic Idempotent D1 Update**:
     ```sql
     UPDATE capsules
     SET is_paid = 1,
         creem_order_id = COALESCE(creem_order_id, ?),
         owner_email = COALESCE(owner_email, ?),
         updated_at = ?
     WHERE slug = ?
     ```
     (Calling this repeatedly for re-delivered webhooks is 100% idempotent; `is_paid` stays `1`, first `creem_order_id` and `owner_email` are preserved.)
  9. **Optional Async Confirmation Email**: If `env.RESEND_API_KEY` is non-empty AND `ownerEmail` is present AND capsule was newly unlocked (`changes > 0`), schedule a best-effort async `POST https://api.resend.com/emails` via `context.waitUntil(...)` sending the manage link (NEVER include plaintext passcode, since server doesn't store it). If `RESEND_API_KEY` is absent, skip silently.
- **Responses**:
  - `200 OK`: `{ "received": true, "updated": true|false }` (matching Countelle checkout) OR `{ "ignored": true }` (non-Countelle / unrelated event)
  - `400 Bad Request`: invalid JSON
  - `401 Unauthorized`: invalid/missing signature
  - `503 Service Unavailable`: `CREEM_WEBHOOK_SECRET` or `CREEM_PRODUCT_ID` missing

---

## 4. Pages, Routing, Legal & Validation Updates

### 4.1 `/valentines-day/` (Existing, Indexable — ZERO TDH/H2/Countdown Regression)
- Keep `<title>`, `<meta name="description">`, `<h1>`, all 7 `<h2>` headings in exact order, `<Countdown />`, and all existing body text verbatim.
- Insert a subtle, high-craft conversion card directly below `<Countdown ... />` (using `<section class="capsule-promo-card" aria-label="Valentine Love Notes Capsule">` with `<p>` elements — **NO `<h2>`**, **NO words matching `COMMERCIAL_WORD_RE`**):
  - Copy: *"Turn this countdown into a 3-, 7-, or 14-day Love Notes Capsule for your partner — online, no print needed."*
  - CTA button: `<a href="/valentine-love-notes/">Create Your Love Notes Capsule →</a>`

### 4.2 `/valentine-love-notes/` (New Static Page, Indexable, in Sitemap)
- Title (<= 70 chars): `Valentine's Day Love Notes Capsule — Online, No Print Needed` (60 chars)
- Description (<= 160 chars): `Create a 3-, 7-, or 14-day Valentine's Day 2027 love notes countdown online — no printing needed. Unlock one daily digital envelope through February 14.` (151 chars)
- H1: `Valentine's Day Love Notes Capsule — Online, No Print Needed`
- Interactive no-login 3-step creator:
  1. **Step 1 — Duration**: 3-day Free (`Feb 12–14, 2027`), 7-day Default (`Feb 8–14, 2027`), 14-day (`Feb 1–14, 2027`).
  2. **Step 2 — Theme**: 4 presets (`classic-cream` free, `midnight-gold`, `blush-wax`, `vintage-rose` with live visual swatch preview).
  3. **Step 3 — Names & Notes**: sender name, recipient name, One-click Auto-Fill (`Sweet`, `Funny`, `Long-Distance`, also reads `?preset=sweet|funny|long-distance|coupons` query param from `/14-days-of-love-notes/`!), editable note cards (500-char counter).
  - **Free vs Paid flow**: No paywall on entry. Users picking 3-day + `classic-cream` click "Generate Free Capsule Link" → `POST /api/capsules` → saves `{ slug, editToken }` in `localStorage` (`countelle_capsule_<slug>`) → redirects/shows share link + passcode + manage link. Users picking 7/14 days (or paid theme) can write first 3 notes free, click "Preview & Unlock Full Capsule" → opens live envelope preview + `$9.99` (from `PUBLIC_CAPSULE_PRICE`) one-time Creem checkout (`POST /api/capsules` → saves `editToken` in `localStorage` BEFORE redirect → `POST /api/checkout` → redirects to `checkoutUrl`).
- Editorial content below tool (>= 600 words): How It Works (2027 date schedule table), Free vs Full Unlock comparison table, and FAQ accordion (`FAQPage` JSON-LD matching `<details>` count, plus `WebApplication` + `BreadcrumbList` JSON-LD).

### 4.3 `/14-days-of-love-notes/` (New Static Page, Indexable, in Sitemap)
- Title (<= 70 chars): `14 Days of Love Notes for Valentine's Day 2027 (Ready Templates)` (64 chars)
- Description (<= 160 chars): `56 ready-to-use Valentine's Day love note templates across Sweet, Funny, Long-Distance, and Date Night Coupons. Copy any note or load all 14 online.` (147 chars)
- H1: `14 Days of Love Notes for Valentine's Day 2027`
- 4 complete 14-day template categories (`Sweet`, `Funny`, `Long-Distance`, `Date Night Coupons`) aligned to `Feb 1–14, 2027`:
  - Per-note "Copy note" button (clipboard API with inline feedback)
  - Per-category CTA "Load all 14 into Online Capsule →" linking to `/valentine-love-notes/?preset=sweet|funny|long-distance|coupons`
- Editorial guide + writing tips + FAQ accordion (`Article` + `BreadcrumbList` + `FAQPage` JSON-LD, body >= 1000 words).

### 4.4 `/c/[slug]` (`functions/c/[slug]/index.ts`, Dynamic, `noindex, nofollow`, Zero Ads)
- Emits `X-Robots-Tag: noindex, nofollow` + `<meta name="robots" content="noindex, nofollow">` + zero `adsbygoogle`.
- Client fetches `GET /api/capsules/:slug?tzOffset=<offset>` where `offset = -new Date().getTimezoneOffset()`.
- If `401 { pinRequired: true }`: renders 4-digit PIN entry modal/gate, retries with `X-Capsule-Pin`.
- Renders themed envelope grid (`classic-cream`, `midnight-gold`, `blush-wax`, `vintage-rose`):
  - Unlocked days (`locked: false`): openable letter card with escaped `title`, `message`, optional verified Spotify/YouTube link button (`target="_blank" rel="noopener noreferrer"`), and optional Date-Night Coupon stub.
  - Locked days (`locked: true`): sealed wax-seal envelope showing `unlockDate` and live local countdown to midnight on `unlockDate`.
- Actions:
  - **Add Daily Reminder (.ics)**: generates RFC 5545 `.ics` file covering the capsule's date range with a daily 9:00 AM alert and link `https://countelle.com/c/<slug>` (Blob download).
  - **Save 9:16 Share Story (PNG)**: pure HTML5 Canvas (`1080x1920`) themed share card with recipient/sender header, capsule progress badge, short link (`countelle.com/c/<slug>`), and vector QR code drawn on canvas (no external API calls, CSP-safe).
  - **Sticky bottom CTA**: *"Make one back for them"* → `/valentine-love-notes/`.

### 4.5 `/c/[slug]/manage` (`functions/c/[slug]/manage.ts`, Dynamic, `noindex, nofollow`, Zero Ads)
- Emits `X-Robots-Tag: noindex, nofollow` + `<meta name="robots" content="noindex, nofollow">` + zero `adsbygoogle`.
- Auth bootstrap: checks `localStorage.getItem('countelle_capsule_' + slug)`. If absent (cross-device), prompts for the three-word passcode (`rose-moon-42`), validates via `GET /api/capsules/:slug` with `X-Edit-Token`, and caches in `localStorage` on success.
- Post-payment banner (`?paid=1`): prominently displays:
  1. Copyable Manage Link (`https://countelle.com/c/<slug>/manage`)
  2. Copyable Three-Word Passcode (from `localStorage`, or reminder if opened on another device)
  3. Screenshot reminder (*"Screenshot or save this passcode now — we don't require accounts and cannot recover lost passcodes."*)
  4. If webhook hasn't landed yet (`isPaid === false` with `?paid=1`), polls `GET /api/capsules/:slug` up to 5 times (every 2s) with a clean "Confirming your unlock..." status.
- Editing controls:
  - Free capsules: edit 3 notes, sender/recipient names, copy share link, or click "Unlock Full 7/14-Day Capsule ($9.99)" → `POST /api/checkout`.
  - Paid capsules: edit all 7/14 notes (incl. per-note Spotify/YouTube URL & Date-Night Coupon), switch all 4 themes, set custom slug (`PATCH` with 409 conflict feedback + automatic URL & `localStorage` migration), set/remove 4-digit PIN, and **Print / Save 300-DPI Keepsake PDF** (`window.print()` with dedicated `@media print` A4 two-up or four-up keepsake card sheet, `@page { size: A4; margin: 12mm; }`, hiding interactive chrome).

### 4.6 Legal & Editorial Pages (Keep Exact TDH!)
- `/privacy/` (`src/pages/privacy/index.astro`):
  - Keep exact `<title>`, `<meta name="description">`, `<h1>`.
  - Update `Last updated` to `December 15, 2026`.
  - Add section **Love Notes Capsules (Optional Feature)**: capsule text is stored in Cloudflare D1 and automatically deleted after **May 15, 2027** (`2027-05-15`); browser `localStorage` stores only the creator's no-login edit passcode locally; optional one-time payments and receipt emails are processed by Merchant of Record **Creem** (`creem.io`).
- `/terms/` (`src/pages/terms/index.astro`):
  - Keep exact `<title>`, `<meta name="description">`, `<h1>`.
  - Update `Last reviewed` to `December 15, 2026`.
  - Add section **Digital Products, Payments, and Refunds**: one-time digital unlock (no subscription or auto-renewal); payments, invoicing, and applicable sales/VAT taxes are handled by Merchant of Record **Creem**; full refund within **14 days** for technical failure or unshared capsules by emailing `contact@countelle.com`; acceptable-use clause prohibiting illegal, harassing, or abusive capsule content.
- `/authors/` (`src/pages/authors/index.astro`):
  - Keep exact `<title>`, `<meta name="description">`, `<h1>`.
  - Gently update "How the site is built" so it notes that Countelle's core holiday calendar remains static and account-free, and the optional Valentine Love Notes Capsule also requires no account or sign-up.
  - Fix exact typos: `Spain's{' '}<em>Estatuto de los Trabajadores</em>` (missing space) and `long-weekend strategies—without` (extra space after em-dash). Update `Last updated` date to `December 15, 2026`.

---

## 5. Security, Slug, Passcode, PIN & Rate-Limit Design

| Mechanism | Specification |
| --- | --- |
| **Random slug (free default)** | 6 chars from unambiguous lowercase alphabet `abcdefghjkmnpqrstuvwxyz23456789` (31^6 ≈ 887M space, e.g. `x8k2p9`), generated with `crypto.getRandomValues()`. |
| **Custom slug (paid)** | Normalized lowercase trim, must match `/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/`, no `--`, length 3..40, rejected if in `RESERVED_SLUGS`. Atomic DB `UPDATE` handles races with `409 Conflict`. |
| **Creator edit passcode** | `word-word-NN` format (e.g. `rose-moon-42`) using two curated 128-word romantic/celestial wordlists + `10..99` (`128 * 128 * 90 ≈ 1.47M` combinations, generated via `crypto.getRandomValues()`). Returned **only once** in `POST /api/capsules`. Stored only as `SHA-256("countelle:edit:" + passcode.trim().toLowerCase())`. Verified with constant-time compare. |
| **Recipient 4-digit PIN (paid)** | Optional `^\d{4}$`. Stored as `SHA-256("countelle:pin:" + edit_token_hash + ":" + pin)`. Salted with immutable `edit_token_hash` so custom-slug renames never break an existing PIN. Verified with constant-time compare. |
| **IP rate limiting** | `created_ip_hash = SHA-256("countelle:ip:" + clientIp)`. Enforced on `POST /api/capsules` via `idx_capsules_ip_created`: max 5 capsules / 1h and max 15 / 24h per IP hash (`429`). |
| **XSS prevention** | Server-side HTML uses `escapeHtml()`. Client-side JS uses `textContent` / `createElement` (never `innerHTML` with user text). Notes capped at 500 chars; titles 80; names 60; coupons 160. No file/image uploads. `songUrl` allowlisted to `https:` Spotify/YouTube hosts only. |
| **Webhook signature** | `creem-signature` verified via Web Crypto `HMAC-SHA256(CREEM_WEBHOOK_SECRET, rawBody)` + constant-time lowercase hex compare (matching SheetPerch `apps/edge-worker/src/http.ts`). |
| **Data retention** | Every row sets `expires_at = "2027-05-15T00:00:00Z"`. `GET` treats rows past `expires_at` as `404`. |

---

## 6. 2027 Date-Unlock Algorithm

All 2027 capsules end on **Sunday, February 14, 2027**:

| Duration | Start Date | End Date | Days |
| --- | --- | --- | --- |
| `14` (paid) | `2027-02-01` (Monday) | `2027-02-14` (Sunday) | 14 (`Feb 1 .. Feb 14`) |
| `7` (paid, default) | `2027-02-08` (Monday) | `2027-02-14` (Sunday) | 7 (`Feb 8 .. Feb 14`) |
| `3` (free) | `2027-02-12` (Friday) | `2027-02-14` (Sunday) | 3 (`Feb 12 .. Feb 14`) |

### Timezone-Aware Local Date Calculation
1. Client computes `tzOffset = -new Date().getTimezoneOffset()` (minutes east of UTC: e.g. `UTC-5` → `-300`, `UTC+8` → `+480`, `UTC+14` → `+840`, `UTC-12` → `-720`).
2. Server validates `Number.isInteger(tzOffset) && tzOffset >= -720 && tzOffset <= 840` (rejects invalid input with `400`).
3. Server computes `shifted = new Date(now.getTime() + tzOffset * 60_000)` and extracts UTC year/month/day as `YYYY-MM-DD`:
   `recipientLocalDate = "${y}-${mm}-${dd}"`.
4. Since both `recipientLocalDate` and `day.unlockDate` are zero-padded ISO `YYYY-MM-DD`, lexicographical comparison `recipientLocalDate >= day.unlockDate` is exact, DST-safe, and locale-independent!
5. Any day with `recipientLocalDate < day.unlockDate` is stripped server-side to `{ day, unlockDate, locked: true }` before serialization.

---

## 7. Creem Integration & Reference Implementation Notes

Reference codebase inspected (read-only) in `/Users/hemrmicloud.com/Projects/sheetperch-monorepo` (`origin/main`):
- `apps/edge-worker/src/creem.ts`: `CREEM_API_BASE` (`https://test-api.creem.io` / `https://api.creem.io`), `POST /v1/checkouts` with `x-api-key` header, `{ product_id, request_id, success_url, metadata, customer? }`, reads `checkout_url`.
- `apps/edge-worker/src/webhook.ts`: `creem-signature` header, `event.eventType === "checkout.completed"`, product ID extraction (`object.product.id` / `object.product` / `object.order.product`), metadata extraction (`object.metadata`), customer extraction (`object.customer`).
- `apps/edge-worker/src/http.ts`: Web Crypto `hmacSha256`, `toHex`, constant-time `timingSafeEqual`, `verifyHmacSha256Hex`.
- **NEVER reuse any SheetPerch product ID** (`prod_...` in SheetPerch's `products.ts`). Countelle uses its own `env.CREEM_PRODUCT_ID`.
- **Creem API capabilities verified against `docs.creem.io`**:
  - `POST /v1/products` supports creating a one-time product (`billing_type: "onetime"`, `price: 999`, `currency: "USD"`, `name`, `description`).
  - `POST /v1/webhooks` supports creating a webhook endpoint (`url`, `events: ["checkout.completed"]`) returning the signing `secret` once, **provided the API key has `webhooks:write` scope** (if scope is missing, fallback to Creem dashboard + `wrangler pages secret put CREEM_WEBHOOK_SECRET --project-name countelle`).

---

## 8. Test Plan Mapped to Phase 3 Blocker Gate

Every Phase 3 Blocker gate item maps directly to automated verification:

| Phase 3 Gate Item | Automated Test / Command | Pass Criteria |
| --- | --- | --- |
| **1. 53 existing pages TDH zero regression; sitemap == 55, no `/c/*`** | `tests/seo-regression.test.ts` + `npm run build && npm run validate:site` | Every route in `tests/fixtures/seo-baseline.json` (53 routes) matches built `dist/` `<title>`, `<meta description>`, `<h1>` byte-for-byte; `dist/sitemap.xml` has exact 55 `<loc>` entries (53 + `/valentine-love-notes/` + `/14-days-of-love-notes/`) and zero `/c/` URLs; `/valentines-day/` H2 order unchanged. |
| **2. `/c/[slug]` & `/c/[slug]/manage` return `noindex, nofollow` + `X-Robots-Tag`; zero `adsbygoogle`** | `tests/capsule-api.test.ts` | Direct handler invocations of `functions/c/[slug]/index.ts` and `functions/c/[slug]/manage.ts` assert header `X-Robots-Tag: noindex, nofollow`, HTML `<meta name="robots" content="noindex, nofollow">`, and `!/adsbygoogle|googlesyndication/i`. |
| **3. 2027 3/7/14 date alignment** | `tests/capsule-dates.test.ts` | 14-day = `2027-02-01`..`2027-02-14` (Mon..Sun); 7-day = `2027-02-08`..`2027-02-14` (Mon..Sun); 3-day = `2027-02-12`..`2027-02-14` (Fri..Sun); `tzOffset` boundary tests (`-720`, `-300`, `0`, `+480`, `+840`, plus invalid out-of-range rejected). |
| **4. Server-side locked-day stripping** | `tests/capsule-dates.test.ts` + `tests/capsule-api.test.ts` | On `2027-02-12`, Day 1 unlocked while Days 2 & 3 contain ONLY `{ day, unlockDate, locked: true }` — raw JSON string does NOT contain locked `title`, `message`, `songUrl`, or `couponText`. |
| **5. XSS escaping & URL allowlist** | `tests/capsule-security.test.ts` + `tests/capsule-api.test.ts` | `<script>alert(1)</script>`, `" onmouseover="`, `javascript:alert(1)` escaped in HTML responses and rejected in `songUrl`; only Spotify/YouTube `https:` URLs accepted; >500 char notes rejected. |
| **6. Passcode auth & PIN lock** | `tests/capsule-security.test.ts` + `tests/capsule-api.test.ts` | Plaintext `editToken` returned once on `POST`, only SHA-256 stored in D1; valid `X-Edit-Token` unlocks manage mode & `PATCH`; invalid token → `401`/`403`; PIN-protected capsule returns `401 { pinRequired: true }` without/with wrong PIN, `200` with right PIN, and PIN survives custom-slug rename! |
| **7. Free/paid boundary & custom slug conflict** | `tests/capsule-api.test.ts` | Unpaid `PATCH` attempting paid theme, `songUrl`, `couponText`, `customSlug`, `pin`, or >3 days returns `403 payment_required`; unpaid 7/14 recipient `GET` returns `403`; paid `PATCH` succeeds and duplicate `customSlug` returns `409`; reserved slugs rejected `400`; IP rate limit triggers `429`. |
| **8. Creem webhook signature + idempotent update + cross-site SheetPerch isolation** | `tests/creem-webhook.test.ts` | Missing/invalid HMAC → `401`; valid lowercase & uppercase hex HMAC accepted; matching Countelle `checkout.completed` sets `is_paid = 1` + `creem_order_id` + `owner_email` and replay is idempotent (`200`); SheetPerch event (wrong `product_id` or `metadata.app !== "countelle"` or `subscription.paid`) returns HTTP `200 { "ignored": true }` and leaves DB untouched. |
| **9. Legal pages updated & HTML/a11y valid** | `tests/seo-regression.test.ts` + `npm run verify` | `/privacy/` mentions D1 + `2027-05-15` deletion + `localStorage` + Creem + updated date; `/terms/` mentions one-time digital + Creem + 14-day refund + `contact@countelle.com` + updated date; `/authors/` fixes both typos; `npm run check && npm run test && npm run build && npm run validate:site && npm run validate:a11y` all green. |
| **10. Repo hygiene (no secrets / `.dev.vars` / `.orca-handoff.md`)** | `git status` + `git diff` audit | Zero plaintext keys, `.dev.vars` and `.orca-handoff.md` untracked/gitignored. |
