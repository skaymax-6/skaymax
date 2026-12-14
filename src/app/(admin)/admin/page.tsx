import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { asc, desc, eq, lte } from "drizzle-orm";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  CloudUpload,
  Crown,
  FolderKanban,
  Layers,
  LayoutTemplate,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
} from "lucide-react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTwoFactorPanel } from "@/components/admin/AdminTwoFactorPanel";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";
import { getLiveDeliveryFeeConfig } from "@/features/cms/queries";
import { formatBdtEn } from "@/lib/money";
import { categories, db, orders, products, stockAlerts, variants } from "@/server/db";
import { getR2ConfigStatus } from "@/server/storage/r2";

export const metadata: Metadata = {
  title: "SkayMax Admin Portal",
  robots: { index: false, follow: false },
};

async function AdminDashboardContent() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    return <AdminLoginClient customerSignedIn={Boolean(actor)} />;
  }

  let allOrders: Array<{
    id: string;
    orderNo: number;
    customerName: string;
    phone: string;
    district: string;
    status: string;
    total: number;
    createdAt: Date;
  }> = [];
  let lowStockRows: Array<{
    sku: string;
    size: string;
    stock: number;
    productName: string;
  }> = [];
  let productStats = {
    total: 0,
    active: 0,
    panjabi: 0,
    thobe: 0,
    newArrival: 0,
    hero: 0,
  };
  let totalStockUnits = 0;
  let oosVariantsCount = 0;
  let waitingAlertsCount = 0;
  let dbError = false;

  try {
    const [orderRows, lowRows, prodRows, variantRows, alertRows] = await Promise.all([
      db
        .select({
          id: orders.id,
          orderNo: orders.orderNo,
          customerName: orders.customerName,
          phone: orders.phone,
          district: orders.district,
          status: orders.status,
          total: orders.total,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt)),
      db
        .select({
          sku: variants.sku,
          size: variants.size,
          stock: variants.stock,
          productName: products.nameBn,
        })
        .from(variants)
        .innerJoin(products, eq(variants.productId, products.id))
        .where(lte(variants.stock, 3))
        .orderBy(asc(variants.stock)),
      db
        .select({
          isActive: products.isActive,
          isNewArrival: products.isNewArrival,
          showInHero: products.showInHero,
          categorySlug: categories.slug,
        })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id)),
      db.select({ stock: variants.stock }).from(variants),
      db
        .select({ id: stockAlerts.id })
        .from(stockAlerts)
        .where(eq(stockAlerts.status, "waiting")),
    ]);

    allOrders = orderRows;
    lowStockRows = lowRows;
    productStats = {
      total: prodRows.length,
      active: prodRows.filter((p) => p.isActive).length,
      panjabi: prodRows.filter((p) => p.categorySlug === "panjabi").length,
      thobe: prodRows.filter((p) => p.categorySlug === "emirati-thobe").length,
      newArrival: prodRows.filter((p) => p.isNewArrival).length,
      hero: prodRows.filter((p) => p.showInHero).length,
    };
    totalStockUnits = variantRows.reduce((sum, v) => sum + v.stock, 0);
    oosVariantsCount = variantRows.filter((v) => v.stock <= 0).length;
    waitingAlertsCount = alertRows.length;
  } catch (err) {
    console.error("[AdminDashboard] DB query failed:", err);
    dbError = true;
  }

  const pendingCount = allOrders.filter((o) => o.status === "pending").length;
  const confirmedCount = allOrders.filter((o) => o.status === "confirmed").length;
  const packedCount = allOrders.filter((o) => o.status === "packed").length;
  const shippedCount = allOrders.filter((o) => o.status === "shipped").length;
  const activeCount = confirmedCount + packedCount + shippedCount;
  const deliveredCount = allOrders.filter((o) => o.status === "delivered").length;
  const cancelledCount = allOrders.filter(
    (o) => o.status === "cancelled" || o.status === "returned"
  ).length;

  const deliveredOrdersList = allOrders.filter((o) => o.status === "delivered");
  const orderBalance = deliveredOrdersList.reduce((sum, o) => sum + o.total, 0);
  const pipelineValue = allOrders
    .filter((o) => ["pending", "confirmed", "packed", "shipped"].includes(o.status))
    .reduce((sum, o) => sum + o.total, 0);
  const avgCompletedValue =
    deliveredOrdersList.length > 0
      ? Math.round(orderBalance / deliveredOrdersList.length)
      : 0;

  const recentOrders = allOrders.slice(0, 5);

  const districtMap = new Map<string, number>();
  for (const o of allOrders) {
    districtMap.set(o.district, (districtMap.get(o.district) ?? 0) + 1);
  }
  const topDistricts = Array.from(districtMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  // 7-day order & revenue trend
  const today = new Date();
  const dailyBuckets: Array<{ key: string; label: string; count: number; total: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    dailyBuckets.push({ key, label, count: 0, total: 0 });
  }
  const bucketByKey = new Map(dailyBuckets.map((b) => [b.key, b]));
  for (const o of allOrders) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    const target = bucketByKey.get(key);
    if (target) {
      target.count += 1;
      if (o.status !== "cancelled" && o.status !== "returned") {
        target.total += o.total;
      }
    }
  }
  const maxDailyOrders = Math.max(1, ...dailyBuckets.map((b) => b.count));

  const pipelineRows = [
    { label: "Pending", count: pendingCount, color: "bg-[var(--orange)]" },
    { label: "Confirmed & Packed", count: confirmedCount + packedCount, color: "bg-[#2563eb]" },
    { label: "Shipped", count: shippedCount, color: "bg-[#7c3aed]" },
    { label: "Delivered", count: deliveredCount, color: "bg-[#15803d]" },
    { label: "Cancelled / Returned", count: cancelledCount, color: "bg-[#c4201c]" },
  ];
  const totalOrdersCount = Math.max(1, allOrders.length);

  const catalogViewLinks = [
    {
      href: "/admin/products",
      label: "All Products",
      count: productStats.total,
      sub: `${productStats.active} visible on storefront`,
      icon: Package,
    },
    {
      href: "/admin/new-arrivals",
      label: "New Arrivals",
      count: productStats.newArrival,
      sub: "Hanger rack & drops",
      icon: Sparkles,
    },
    {
      href: "/admin/panjabi",
      label: "Signature Panjabi",
      count: productStats.panjabi,
      sub: "Panjabi collection",
      icon: Layers,
    },
    {
      href: "/admin/emirati-thobe",
      label: "Emirati Thobe",
      count: productStats.thobe,
      sub: "Thobe collection",
      icon: Crown,
    },
    {
      href: "/admin/hero-featured",
      label: "Hero & Featured",
      count: productStats.hero,
      sub: "Home slider cards",
      icon: Star,
    },
    {
      href: "/admin/collections",
      label: "Shop Collections",
      count: "+",
      sub: "Create pages like Shirt, Eid drop + navbar",
      icon: FolderKanban,
    },
    {
      href: "/admin/landing-pages",
      label: "Landing Pages",
      count: "∞",
      sub: "Ads, boosts & campaign URLs",
      icon: LayoutTemplate,
    },
    {
      href: "/admin/low-stock",
      label: "Low Stock / OOS",
      count: lowStockRows.length,
      sub: `${oosVariantsCount} variants at 0 stock`,
      icon: AlertTriangle,
    },
  ];

  const r2Status = getR2ConfigStatus();
  const liveDelivery = await getLiveDeliveryFeeConfig();

  return (
    <AdminShell actor={actor}>
      <div className="space-y-6">
        {/* Luxury Dark Executive Command Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-[#2c241d] bg-gradient-to-br from-[#161311] via-[#211b17] to-[#2e2118] p-6 text-white shadow-lg sm:p-7">
          <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[var(--orange)]/15 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--orange)]/20 px-2.5 py-0.5 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#ffb067] uppercase">
                  Executive Command Center
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    r2Status.configured
                      ? "bg-[#15803d]/30 text-[#86efac]"
                      : "bg-white/10 text-[#d6cec6]"
                  }`}
                >
                  <CloudUpload className="h-3 w-3" />
                  {r2Status.configured ? "Cloudflare R2 CDN Active" : "Local Image Storage"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#f3ece4]">
                  <Truck className="h-3 w-3 text-[var(--orange)]" />
                  Delivery: {formatBdtEn(liveDelivery.dhaka ?? 120)} / {formatBdtEn(liveDelivery.outside ?? 120)}
                </span>
              </div>
              <h1 className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold tracking-tight sm:text-3xl">
                Welcome back, {actor.name ?? "Admin"}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[#cec5bc]">
                Control live COD orders, Steadfast courier dispatches, delivery charges, catalog placements, and Cloudflare R2 media assets in real time.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--orange)] px-4 py-2.5 font-[family-name:var(--font-head)] text-xs font-extrabold text-[#141414] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Orders ({pendingCount} Pending)
              </Link>
              <Link
                href="/admin/delivery"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:border-[var(--orange)] hover:bg-white/15"
              >
                <Truck className="h-3.5 w-3.5 text-[var(--orange)]" />
                Delivery Charges
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:border-[var(--orange)] hover:bg-white/15"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--orange)]" />
                Catalog &amp; R2 Media
              </Link>
            </div>
          </div>
        </div>

        <AdminTwoFactorPanel
          twoFactorEnabled={actor.twoFactorEnabled}
          isAdmin={actor.role === "admin"}
        />

        {dbError ? (
          <div className="rounded-xl border border-[#c4201c]/30 bg-white p-6 text-sm">
            Database connection unavailable. Please verify PostgreSQL is running and migrated.
          </div>
        ) : (
          <>
            {/* 4 Responsive Revenue & Order KPI Cards */}
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
              <Link
                href="/admin/orders"
                className="group rounded-2xl border border-[#dcd4ca] bg-white p-4 transition-all hover:border-[var(--orange)] sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">Pending Orders</p>
                  <Clock className="h-4 w-4 text-[var(--orange)]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] sm:text-3xl">
                  {pendingCount}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e] group-hover:text-[#141414]">
                  Awaiting confirmation →
                </p>
              </Link>

              <div className="rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">In Processing</p>
                  <Package className="h-4 w-4 text-[#2563eb]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold sm:text-3xl">
                  {activeCount}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e]">
                  Confirmed, packed &amp; shipped
                </p>
              </div>

              <div className="rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">Delivered</p>
                  <CheckCircle2 className="h-4 w-4 text-[#15803d]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold text-[#15803d] sm:text-3xl">
                  {deliveredCount}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e]">
                  Avg order: {formatBdtEn(avgCompletedValue)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#15803d]/30 bg-[#f5fbf7] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#14532d] uppercase">
                    Delivered Balance
                  </p>
                  <TrendingUp className="h-4 w-4 text-[#15803d]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#14532d] sm:text-2xl">
                  {formatBdtEn(orderBalance)}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#4d6b57]">
                  Active pipeline: {formatBdtEn(pipelineValue)}
                </p>
              </div>
            </div>

            {/* Dedicated Catalog & Placement Shortcut Cards */}
            <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                    Catalog Views &amp; Storefront Placements
                  </h2>
                  <p className="text-xs text-[#5b534e]">
                    Jump straight to a dedicated product category or placement view.
                  </p>
                </div>
                <Link
                  href="/admin/products"
                  className="text-xs font-bold text-[#9c4c00] hover:underline"
                >
                  Open All Products →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {catalogViewLinks.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      className="group flex flex-col justify-between rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5 transition-colors hover:border-[var(--orange)] hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Icon className="h-4 w-4 text-[var(--orange)]" />
                        <span className="font-[family-name:var(--font-head)] text-xl font-extrabold text-[#141414]">
                          {card.count}
                        </span>
                      </div>
                      <div className="mt-2.5">
                        <p className="font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] group-hover:text-[#9c4c00]">
                          {card.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6b645e]">{card.sub}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Two-Column Operations Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2 cols: 7-Day Activity + Pipeline + Recent Orders */}
              <div className="space-y-6 lg:col-span-2">
                {/* 7-Day Order Volume Bar Summary */}
                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                      7-Day Order Activity
                    </h2>
                    <span className="text-xs font-semibold text-[#5b534e]">
                      {allOrders.length} total orders
                    </span>
                  </div>
                  <div className="grid h-36 grid-cols-7 items-end gap-2 sm:gap-3">
                    {dailyBuckets.map((day) => {
                      const heightPct = Math.max(8, Math.round((day.count / maxDailyOrders) * 100));
                      return (
                        <div key={day.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                          <span className="text-[10px] font-bold text-[#5b534e]">
                            {day.count > 0 ? day.count : "0"}
                          </span>
                          <div className="flex w-full flex-1 items-end rounded-lg bg-[#faf7f3] p-1">
                            <div
                              style={{ height: `${day.count > 0 ? heightPct : 8}%` }}
                              title={`${day.label}: ${day.count} orders (${formatBdtEn(day.total)})`}
                              className={`w-full rounded ${
                                day.count > 0 ? "bg-[var(--orange)]" : "bg-[#e5dfd6]"
                              }`}
                            />
                          </div>
                          <span className="font-[family-name:var(--font-head)] text-[10px] font-bold text-[#5b534e]">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Order Pipeline */}
                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                      Order Pipeline Summary
                    </h2>
                    <Link
                      href="/admin/orders"
                      className="text-xs font-bold text-[#9c4c00] hover:underline"
                    >
                      All Orders →
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {pipelineRows.map((row) => {
                      const pct = Math.round((row.count / totalOrdersCount) * 100);
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{row.label}</span>
                            <span>
                              {row.count} orders ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#efeae3]">
                            <div
                              style={{ width: `${Math.max(row.count > 0 ? 4 : 0, pct)}%` }}
                              className={`h-full rounded-full ${row.color}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Recent 5 Orders */}
                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                      Recent 5 Orders
                    </h2>
                    <Link
                      href="/admin/orders"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#141414] hover:text-[var(--orange)]"
                    >
                      Manage All <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {recentOrders.length === 0 ? (
                    <p className="text-sm text-[#5b534e]">No orders received yet.</p>
                  ) : (
                    <div className="divide-y divide-[#ece6de]">
                      {recentOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-[family-name:var(--font-head)] text-sm font-bold">
                                #{ord.orderNo}
                              </span>
                              <span className="rounded-full bg-[#161412] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                {ord.status}
                              </span>
                              <span className="truncate text-sm font-medium text-[#141414]">
                                {ord.customerName}
                              </span>
                            </div>
                            <p className="text-xs text-[#6b645e]">
                              {ord.phone} · {ord.district}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="font-[family-name:var(--font-head)] text-sm font-bold">
                              {formatBdtEn(ord.total)}
                            </span>
                            <Link
                              href={`/admin/orders/${ord.id}/invoice`}
                              target="_blank"
                              className="rounded border border-[#dcd4ca] px-2.5 py-1 text-[11px] font-bold hover:border-[var(--orange)]"
                            >
                              Invoice
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right 1 col: Store Health & Top Districts */}
              <div className="space-y-6">
                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                    Store Inventory Snapshot
                  </h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between rounded-xl bg-[#faf7f3] px-3.5 py-2.5">
                      <span className="text-[#5b534e]">Active Products</span>
                      <span className="font-bold">{productStats.active} items</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-[#faf7f3] px-3.5 py-2.5">
                      <span className="text-[#5b534e]">Total Stock Units</span>
                      <span className="font-bold">{totalStockUnits} pcs</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-[#faf7f3] px-3.5 py-2.5">
                      <span className="text-[#5b534e]">Media Storage</span>
                      <span
                        className={`font-bold ${
                          r2Status.configured ? "text-[#15803d]" : "text-[#9c4c00]"
                        }`}
                      >
                        {r2Status.configured ? "Cloudflare R2" : "Local Disk"}
                      </span>
                    </div>
                    <Link
                      href="/admin/customers"
                      className="flex items-center justify-between rounded-xl bg-[#fff7ed] px-3.5 py-2.5 text-[#9c4c00] transition-colors hover:bg-[#ffedd5]"
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <BellRing className="h-4 w-4" />
                        Stock Alert Requests
                      </span>
                      <span className="font-bold">{waitingAlertsCount} waiting →</span>
                    </Link>
                  </div>

                  <div className="mt-4 border-t border-[#ece6de] pt-4">
                    <Link
                      href="/admin/settings"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dcd4ca] py-2.5 text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Site Settings &amp; Cache Control
                    </Link>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                    Top Delivery Districts
                  </h2>
                  {topDistricts.length === 0 ? (
                    <p className="mt-3 text-xs text-[#5b534e]">Not enough order data yet.</p>
                  ) : (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {topDistricts.map(([dist, cnt]) => (
                        <li
                          key={dist}
                          className="flex items-center justify-between border-b border-[#ece6de]/70 pb-2 last:border-0 last:pb-0"
                        >
                          <span className="font-medium">{dist}</span>
                          <span className="rounded-full bg-[#faf7f3] px-2.5 py-0.5 text-xs font-bold">
                            {cnt} orders
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>

            {/* Low Stock Alert Table */}
            <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                  Low Stock &amp; Out-of-Stock Alerts (≤ 3 pcs)
                </h2>
                <Link
                  href="/admin/low-stock"
                  className="text-xs font-bold text-[#9c4c00] hover:underline"
                >
                  Restock Inventory →
                </Link>
              </div>
              {lowStockRows.length === 0 ? (
                <p className="mt-3 text-sm text-[#4d4d4d]">All product sizes have healthy stock.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#dcdcd8] text-xs text-[#4d4d4d] uppercase">
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Size</th>
                        <th className="py-2 pr-4">SKU</th>
                        <th className="py-2">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockRows.map((row) => (
                        <tr key={row.sku} className="border-b border-[#dcdcd8]/60">
                          <td className="py-2 pr-4 font-medium">{row.productName}</td>
                          <td className="py-2 pr-4">{row.size}</td>
                          <td className="py-2 pr-4 font-mono text-xs">{row.sku}</td>
                          <td className="py-2 font-bold text-[#c4201c]">
                            {row.stock === 0 ? "Out of Stock (0)" : `${row.stock} pcs`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
