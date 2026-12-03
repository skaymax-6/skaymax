# SkayMax Self-Hosted VPS Deployment Guide

এই গাইডটি এমন VPS-এর জন্য তৈরি যেখানে **আগে থেকেই আরেকটি প্রোজেক্ট চলছে** এবং **PostgreSQL ও Redis দুটিই Self-Hosted** থাকবে — যাতে আগের প্রোজেক্টের কোনো পোর্ট, ডাটাবেজ বা Redis কী-তে কোনো সমস্যা না হয়।

---

## আইসোলেশন আর্কিটেকচার (Zero Conflict Guarantee)
- **HTTP অ্যাপ পোর্ট:** `127.0.0.1:3010` (ডিফল্ট `3000` ব্যবহার করা হয়নি, তাই আগের প্রোজেক্ট চালু থাকবে)
- **PostgreSQL ডাটাবেজ:** শুধুমাত্র ডেডিকেটেড ইউজার `skaymax` ও ডেডিকেটেড ডাটাবেজ `skaymax`
- **Redis ক্যাশ ও BullMQ:** `REDIS_KEY_PREFIX=skx` + আলাদা Redis DB `/1` (`redis://127.0.0.1:6379/1`), তাই আগের প্রোজেক্টের Redis ডেটা বা `clear_cache`-এ কোনো প্রভাব পড়বে না
- **PM2 ও Nginx:** `skaymax-web` / `skaymax-worker` নাম ও আলাদা Nginx সাইট কনফিগ (`deploy/nginx-skaymax.conf`)

---

## পদ্ধতি ১: নেটিভ Self-Hosted PostgreSQL + Redis + PM2 (সুপারিশকৃত)

### ধাপ ১ — ফাইল আপলোড / গিট পুল
VPS-এ আলাদা ফোল্ডারে কোড রাখুন (যেমন `/var/www/skaymax`):
```bash
git clone <your-repo-url> /var/www/skaymax
cd /var/www/skaymax
```
*(অথবা লোকাল থেকে `node_modules`, `.next`, `.env` বাদ দিয়ে `rsync`/`scp` করুন)*

### ধাপ ২ — প্রোডাকশন এনভায়রনমেন্ট সেটআপ
```bash
cp .env.production.example .env
nano .env
```
অবশ্যই নিচের মানগুলো সঠিকভাবে বসাবেন:
- `SITE_URL=https://yourdomain.com`
- `POSTGRES_PASSWORD` এবং `DATABASE_URL`
- `REDIS_URL=redis://127.0.0.1:6379/1` (যদি Redis পাসওয়ার্ড দেওয়া থাকে: `redis://:YOUR_REDIS_PASS@127.0.0.1:6379/1`)
- `AUTH_SECRET` (`openssl rand -base64 32` দিয়ে জেনারেট করুন)
- `ADMIN_MASTER_KEY` (কমপক্ষে ১৬ অক্ষরের গোপন মাস্টার কী)
- `DELIVERY_FEE_DHAKA` ও `DELIVERY_FEE_OUTSIDE`
- `STEADFAST_API_KEY` ও `STEADFAST_SECRET_KEY`

### ধাপ ৩ — নিরাপদ ডেটাবেজ তৈরি, মাইগ্রেশন ও বিল্ড
```bash
chmod +x scripts/vps-setup.sh
RUN_SEED=1 bash scripts/vps-setup.sh
```
*(প্রথমবারের পর পরবর্তী আপডেটে `RUN_SEED=0` বা `bash scripts/vps-setup.sh` চালাবেন যাতে কেবল মাইগ্রেশন ও বিল্ড হয়)*

### ধাপ ৪ — PM2 দিয়ে চালু করা
```bash
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 status
```
এখন আগের প্রোজেক্ট আগের মতোই চলবে, আর SkayMax চলবে `127.0.0.1:3010`-এ।

### ধাপ ৫ — Nginx রিভার্স প্রক্সি ও SSL যুক্ত করা
`deploy/nginx-skaymax.conf` ফাইলে আপনার আসল ডোমেইন (`server_name`) বসিয়ে অ্যাক্টিভ করুন:
```bash
sudo cp deploy/nginx-skaymax.conf /etc/nginx/sites-available/skaymax.conf
sudo nano /etc/nginx/sites-available/skaymax.conf
sudo ln -s /etc/nginx/sites-available/skaymax.conf /etc/nginx/sites-enabled/skaymax.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

### ধাপ ৬ — হেলথ চেক ও অ্যাডমিন অ্যাকাউন্ট তৈরি
1. ব্রাউজার বা `curl`-এ দেখুন: `https://yourdomain.com/api/health` (`status: "ok"`, `postgres: "ok"`, `redis: "ok"`)।
2. `https://yourdomain.com/admin`-এ গিয়ে **`নতুন রেজিস্টার`** ট্যাবে আপনার `.env`-এর `ADMIN_MASTER_KEY` দিয়ে প্রথম অ্যাডমিন অ্যাকাউন্ট তৈরি করুন।

---

## পদ্ধতি ২: আইসোলেটেড Self-Hosted Docker Compose (ঐচ্ছিক)
আপনি চাইলে হোস্টের PostgreSQL/Redis না ছুঁয়েই ডকার নেটওয়ার্কের ভেতরে সম্পূর্ণ আলাদা Self-Hosted Postgres + Redis + App + Worker চালাতে পারেন:
```bash
cp .env.production.example .env.production
# .env.production এ POSTGRES_HOST=postgres ব্যবহার করুন:
# DATABASE_URL=postgresql://skaymax:STRONG_PASS@postgres:5432/skaymax
# REDIS_URL=redis://:STRONG_REDIS_PASS@redis:6379/0
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec app npx drizzle-kit migrate
```
এটি কেবল `127.0.0.1:3010` পোর্টে অ্যাপ এক্সপোজ করবে এবং Postgres/Redis পোর্ট হোস্টে উন্মুক্ত করবে না।
