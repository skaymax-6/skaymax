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
