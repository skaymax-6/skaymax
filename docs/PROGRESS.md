# SkayMax Progress

## Phase 1 — Setup, Docker Compose, Schema, Migrations, Seed

- [x] Phase scope and business rules documented in `docs/SPEC.md`.
- [x] Inspected Next.js 16.5 project and `node_modules/next/dist/docs/` guides.
- [x] Extracted 11 product assets (card + full WebP/AVIF), 2 logos, and 3 why-us images into `public/images/` and `src/server/db/reference-catalog.json`.
- [x] Installed dependencies, created `docker-compose.yml`, `.env.example`, Drizzle schema, SQL migration (`0000_sweet_shape.sql`), `seed.ts`, and `GET /api/health`.
- [x] Ran `typecheck`, `lint`, `test:run`, and `build`.
- [ ] Live DB verification (`docker compose up -d`, `npm run db:migrate`, `npm run db:seed`, `GET /api/health`) — pending Docker Desktop running interactively on host.

## Phase 2 — Home, Listing, Product Detail, Search, Info Pages

- [x] Catalog data layer (`src/features/catalog/queries.ts`) with Redis 5-min metadata cache and live PostgreSQL stock/price queries.
- [x] Public API endpoints: `GET /api/products` (filter, sort, paginate, Bengali/English search) and `GET /api/products/[slug]`.
- [x] Shop layout: `ShopHeader` (with live search dropdown, hotline, Zustand cart badge, account menu), `ShopFooter`, `FloatingSupport` (WhatsApp & Call), `SizeGuideDialog`.
- [x] Home page (`/`): `HeroBannerSlider` (fanned panels, slow zoom, line-by-line rising copy, Motion spring transitions), `HangerRailSection` (draggable swaying hanger rail + inline preview + size guide), Panjabi grid, Emirati Thobe showcase, Why-Us, Trust Band, and Contact Band.
- [x] Listing page (`/products`): category tabs, color chips, size availability filter, sort, and Bengali/English search synced to URL.
- [x] Product detail page (`/products/[slug]`): zoom gallery, View Transitions morphing, live per-size stock, size guide, add-to-cart, related products, Bengali metadata, and JSON-LD `Product` schema.
- [x] Info & policy pages: `/about`, `/contact`, `/refund-policy`, `/privacy-policy`, `/terms`.
- [x] Ran Phase 2 `typecheck`, `lint`, `test:run` (4 files / 13 tests), and `build` cleanly (`/` and `/products` Partial Prerender, static info pages, dynamic API routes).
- [ ] Live DB UI verification of `/`, `/products`, `/products/[slug]`, and `/api/products` — pending Docker Desktop + `db:migrate` + `db:seed` on host.

## Phase 3 — Cart, Checkout, Atomic Order Transaction, Tracking

- [x] Atomic order service (`src/server/services/orders.ts`): Zod validation, BD phone normalization, idempotency replay, deterministic variant locking & atomic stock decrement (`stock >= qty`), DB-authoritative totals, BullMQ notification enqueueing, and exact-once restock on cancel/return.
- [x] Redis fixed-window rate limiter (`src/server/redis/rate-limit.ts`) for `POST /api/orders` and `POST /api/orders/track`.
- [x] Cart UI: Zustand `useCartStore`, slide-over `CartDrawer` in `ShopHeader`, `/cart` page, and 1-tap "এখনই অর্ডার করুন (COD)" on `/products/[slug]`.
- [x] Guest COD Checkout (`/checkout`) with district selector, configurable `DELIVERY_FEE_DHAKA` / `DELIVERY_FEE_OUTSIDE` notice, animated SVG success check-mark, order number, and optional WhatsApp copy button.
- [x] Order Tracking (`/track`) with order number + phone lookup and status timeline.
- [x] Added Phase 3 unit tests (`tests/unit/order-rules.test.ts`).
- [x] Ran Phase 3 `typecheck`, `lint`, `test:run` (5 files / 16 tests), and `build` cleanly (`/cart` static; `/checkout`, `/track` Partial Prerender; `/api/orders`, `/api/orders/track` dynamic).
- [ ] Live DB checkout, idempotency replay, concurrent stock decrement, and order tracking integration tests — pending Docker Desktop Postgres + Redis running on host.

## Phase 4 — Admin Panel, RBAC, 2FA, Image Upload, Invoice Print

- [x] Better Auth server & client (`src/server/auth/index.ts`, `src/features/auth/client.ts`, `/api/auth/[...all]`) with Drizzle PG adapter (`usePlural: true`), `twoFactor()` plugin, and `disableSignUp: true`.
- [x] Role checks inside every admin endpoint & page (`src/features/auth/server.ts`: `admin` & `staff` RBAC + admin 2FA enrollment prompt).
- [x] Admin bootstrap script `npm run db:seed-admin` (`src/server/db/seed-admin.ts`).
- [x] Admin APIs: `GET/POST /api/admin/products`, `PATCH/DELETE /api/admin/products/[id]` (with Redis cache invalidation), `POST /api/admin/upload` (Sharp WebP optimization), `GET /api/admin/orders`, and `GET/PATCH /api/admin/orders/[id]` (exact-once restock on cancel/return).
- [x] Admin UI: `/admin/login` (email/password + TOTP 2FA), `/admin` dashboard + 2FA setup, `/admin/products`, `/admin/orders`, and printable `/admin/orders/[id]/invoice`.
- [x] Added Phase 4 RBAC & 2FA unit tests (`tests/unit/admin-rbac.test.ts`).
- [x] Ran Phase 4 `typecheck`, `lint`, `test:run` (6 files / 20 tests), and `build` cleanly.
- [ ] Live DB admin authentication, 2FA TOTP verification, image upload, and order status restock runtime tests — pending Docker Desktop Postgres + Redis running on host.

## Phase 5 — Customer Account, SMS, Webhooks & Worker (Phone OTP OFF for now)

- [x] Owner requested Phone OTP kept OFF for now (`ENABLE_PHONE_OTP=false` added to `.env`, `.env.example`, `src/lib/config/env.ts`, and `docs/SPEC.md`).
- [x] Implemented Redis-hashed OTP service + signed HTTP-only customer session (`src/server/services/otp.ts`), cleanly gated off when `ENABLE_PHONE_OTP=false`.
- [x] Implemented `POST /api/auth/otp`, `POST /api/auth/verify`, `GET /api/me/orders`, and `POST/DELETE /api/me/addresses`.
- [x] Implemented signature-verified `POST /api/webhooks/[provider]` (`src/server/services/webhook.ts`) for courier status updates.
- [x] Built `/account` page (`src/app/(shop)/account/page.tsx`, `src/components/shop/AccountClient.tsx`) showing guest-checkout guidance while OTP is disabled.
- [x] Added Phase 5 unit tests (`tests/unit/otp-sms-webhook.test.ts`).
- [x] Ran Phase 5 `typecheck`, `lint`, `test:run` (7 files / 24 tests), and `build` cleanly (31 routes).
- [ ] Live Redis OTP, PostgreSQL `/api/me/orders`, BullMQ worker execution, and webhook delivery tests — pending Docker Desktop Postgres + Redis running on host.

## Phase 6 — Animation Polish, SEO & Analytics

- [x] Lazy-loaded GSAP ScrollTrigger fabric close-up story scene (`src/components/shop/FabricStoryScene.tsx`), loaded via `IntersectionObserver` + `next/dynamic` (`ssr: false`), respecting `prefers-reduced-motion` and animating `transform`/`opacity` only.
- [x] Added fly-to-cart motion pulse (`ProductDetailClient.tsx`), View Transitions CSS polish (`globals.css`), and Next Image AVIF/WebP priority (`next.config.ts`).
- [x] Added SEO routes (`src/app/sitemap.ts`, `src/app/robots.ts`) and Open Graph / Twitter metadata (`src/app/layout.tsx`).
- [x] Added GA4 & Meta Pixel scripts (`src/components/analytics/AnalyticsScripts.tsx`) and commerce event helpers (`src/lib/analytics/events.ts`).
- [x] Added Phase 6 unit tests (`tests/unit/seo-analytics.test.ts`).
- [x] Ran Phase 6 `typecheck`, `lint`, `test:run` (8 files / 27 tests), and `build` cleanly (33 routes, including `/robots.txt` and `/sitemap.xml`).

## Phase 7 — Live Database, Extra Animations, Security, Tests, CI/CD & Production Setup

- [x] Configured live PostgreSQL 18 (`127.0.0.1:5433`, role `skaymax`, DB `skaymax`) and Redis 8 (`127.0.0.1:6379`) via `scripts/wsl-db-setup.sh` + `scripts/start-db.ps1` (`npm run db:start`).
- [x] Applied Drizzle migrations (`npm run db:migrate`), seeded 2 categories / 11 products / 44 variants (`npm run db:seed`), and seeded dev admin account (`npm run db:seed-admin`).
- [x] Added extra storefront animations across `HeroBannerSlider.tsx` (touch drag swipe, slide counter, crossfade CTA), `ShopHeader.tsx` (scroll-progress bar + animated search/account popovers), `HangerRailSection.tsx` (crossfade inline detail preview), `ProductCard.tsx` (hover zoom + quick badge), `AnimatedGrid.tsx` (staggered scroll reveals), `CartDrawer.tsx` (layout item add/remove motion), `OrderTrackClient.tsx` (timeline reveal), `HomeEditorialSections.tsx` (collage hover zoom + staggered trust cards), and `FloatingSupport.tsx` (WhatsApp pulse).
- [x] Added security headers & CSP + `output: "standalone"` (`next.config.ts`).
- [x] Added live PostgreSQL concurrency, idempotency & single-restock integration test (`tests/integration/concurrency.test.ts` via `npm run test:db`).
- [x] Installed `@playwright/test` and added E2E test spec (`playwright.config.ts`, `tests/e2e/shop.spec.ts`).
- [x] Added GitHub Actions CI workflow (`.github/workflows/ci.yml`), production `Dockerfile`, `docker-compose.prod.yml`, and `scripts/backup-db.sh`.
- [x] Verified `typecheck`, `lint`, `test:run`, live `test:db`, `build`, and live server `/api/health`, `/api/products`, `/sitemap.xml`, and security headers.

## Phase 8 — Top-Notch Look, Bangladesh Conversion Features & Full E2E Polish

- [x] Added `stock_alerts` PostgreSQL table (`drizzle/0002_ancient_thena.sql`), `POST /api/stock-alerts`, and automatic BullMQ `stock_restocked_sms` dispatch when Admin increases variant stock from 0.
- [x] Upgraded `src/features/catalog/queries.ts` with Banglish phonetic synonyms & single-typo tolerance (`kalo panjabe`, `sada thob`, etc.).
- [x] Added Meta Conversions API (server-side CAPI `Purchase` event with `order-${orderNo}` deduplication) in `src/lib/analytics/capi.ts` + BullMQ worker.
- [x] Added Bengali Smart Fit Finder (`src/lib/config/fit-finder.ts`, `src/components/shop/FitFinderDialog.tsx`), low-stock urgency dot, out-of-stock waitlist card, and sticky mobile bottom quick-order bar in `ProductDetailClient.tsx`.
- [x] Added dynamic `src/app/(shop)/products/[slug]/opengraph-image.tsx` for WhatsApp/Facebook share previews.
- [x] Added Dark/Light `ThemeToggle` with cohesive obsidian-gold dark tokens (`globals.css`), top promo announcement bar (`ShopHeader.tsx`), hero price preview pill + keyboard controls (`HeroBannerSlider.tsx`), and multi-item delivery encouragement bar (`CartDrawer.tsx`).
- [x] Added customer return/delivery risk badges (`নতুন ক্রেতা`, `বিশ্বস্ত`, `সতর্কতা`) in Admin Orders (`GET /api/admin/orders`, `AdminOrdersClient.tsx`) and `4×6` thermal courier label print mode (`?format=label`).
- [x] Fixed `twoFactors` Better Auth columns (`drizzle/0001_tricky_hobgoblin.sql`), HTTP localhost cookie/CORS config (`SITE_URL`-based `useSecureCookies`), checkout render `setState`, and `connection()` prerender guards.
- [x] Editorial Redesign ("Human-Crafted Boutique"): replaced boxy stacked cards and emoji bands with 4-column studio `aspect-[3/4]` editorial product cards (`ProductCard.tsx`), direct-to-detail Hanger Rail with SVG hanger hooks (`HangerRailSection.tsx`), asymmetric `LookbookHighlight.tsx`, Deep Obsidian Emirati Thobe showcase, numbered ordering timeline + interactive FAQ (`HomeEditorialSections.tsx`), and Obsidian Footer (`ShopFooter.tsx`) with theme-aware header logo/colors.
- [x] Luxury Details, Cart & Checkout Upgrade: redesigned `ProductDetailClient.tsx` (vertical thumbnail rail, cursor-follow studio gallery, crisp size matrix, tactile `-`/`+` stepper, craft/delivery/care accordions), `cart/page.tsx` + `CartDrawer.tsx` (`CheckoutSteps`, animated bag rows, Obsidian summary), and `CheckoutClient.tsx` (3-step indicator, structured COD sections, Obsidian order summary, celebratory digital receipt confirmation).
- [x] Homepage & Brand Experience Upgrade: added `BrandMarquee.tsx` ribbon, interactive `ColorShowcase.tsx` palette studio, redesigned `/products` + `CatalogExplorer.tsx` (animated underline category tabs, color dot swatches, 4-column studio lookbook grid), luxury `about/page.tsx` (atelier story, craft photos, metrics strip, 4 pillars), flagship `contact/page.tsx` + `ContactConciergeClient.tsx` (direct channels + WhatsApp concierge form), and cohesive dark-header `InfoPageShell.tsx`.
- [x] Mobile Native App Experience (100% Responsive): added 5-tab frosted `MobileBottomNav.tsx` (`হোম`, `কালেকশন`, `ব্যাগ`, `ট্র্যাক`, `অ্যাকাউন্ট`) with safe-area padding (`(shop)/layout.tsx`), aligned `FloatingSupport.tsx` & PDP sticky quick-order bar cleanly above bottom nav, fixed hero card auto-cycle & mobile framing (`HeroBannerSlider.tsx`), enabled global `overflow-x: clip` + `touch-action: manipulation` (`globals.css`), polished `AdminShell.tsx` mobile nav, and added mobile viewport overflow E2E assertion (`tests/e2e/shop.spec.ts`).
- [x] Luxury Hover Quick-Action Bar: added glass obsidian pill `ProductCardHoverBar.tsx` with `কার্ট` + English `Buy Now` gliding up cleanly on card hover (size box clutter removed), clean direct-to-detail click on `HangerRailSection.tsx` (overlay text removed), designer rounded size pills (`ProductDetailClient.tsx`, `CatalogExplorer.tsx`), and English `Buy Now` CTAs.

## Gap fixes (spec honesty, districts, SMS, CI)

- [x] Replaced the short district dropdown with all **64** Bangladesh districts (`src/lib/config/districts.ts`); removed the fake “অন্যান্য জেলা” catch-all.
- [x] Documented delivery ৳120/৳120 as the **Admin-editable store default** (not a hidden invented checkout amount). Live checkout still reads CMS, never the browser.
- [x] Wired `SMS_PROVIDER=custom` to `HttpSmsProvider` (`SMS_API_URL` + `SMS_API_KEY`); console remains the default. Phone OTP stays off.
- [x] Removed Lenis (extra shop JS). Motion still honors `prefers-reduced-motion`. Native CSS smooth scroll kept.
- [x] Added shadcn `components.json` plus `Input` / `Label` primitives beside the existing `Button`.
- [x] Replaced the default create-next-app README with SkayMax run/config docs.
- [x] CI now seeds admin, installs Chromium, and runs Playwright after build.
- [ ] Real per-size stock and a production SMS/courier vendor still need owner values in Admin / `.env` — not inventable in code.
- [ ] R2 CDN, Sentry, GA4, and Meta Pixel stay optional until credentials are provided.
