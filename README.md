# SkayMax

Bengali-first fashion shop for premium Panjabi and Emirati Thobe. Next.js 16, PostgreSQL, Redis, one BullMQ worker.

## Run locally

```bash
copy .env.example .env
npm install
npm run db:start
npm run db:migrate
npm run db:seed
npm run db:seed-admin
npm run dev
```

Shop: [http://localhost:3000](http://localhost:3000)  
Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before `db:seed-admin`.

Worker (SMS / alerts): `npm run worker:dev`

## Checks

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Playwright (`npm run test:e2e`) needs a built app or a running `npm run dev` on port 3000.

## Business config (do not invent in code)

| Setting | Where to change |
|---|---|
| Delivery fee Dhaka / outside | Admin → Delivery (seed default ৳120 / ৳120) |
| Per-size stock | Admin → Products (`SEED_DEFAULT_STOCK=10` is **dev only**; `n5`/`n6` start at 0) |
| SMS | `SMS_PROVIDER=custom` plus `SMS_API_URL` and `SMS_API_KEY` |
| Phone OTP | `ENABLE_PHONE_OTP=true` when you want account login |
| Courier | Steadfast keys in `.env`; leave empty for manual booking |
| Analytics | `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `SENTRY_DSN` |

Prices in seed: Panjabi ৳2,450 · Emirati Thobe ৳2,950. Sizes M–XXL.

## Layout

`src/app/(shop)` storefront · `src/app/(admin)/admin` admin · `src/app/api` routes · `worker/` queue · `drizzle/` migrations · `docs/SPEC.md` full spec.
