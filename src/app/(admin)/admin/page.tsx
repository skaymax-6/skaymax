import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { asc, desc, eq, lte } from "drizzle-orm";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTwoFactorPanel } from "@/components/admin/AdminTwoFactorPanel";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { db, orders, products, stockAlerts, variants } from "@/server/db";

export const metadata: Metadata = {
  title: "SkayMax অ্যাডমিন পোর্টাল",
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
  let activeProductsCount = 0;
  let totalStockUnits = 0;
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
      db.select({ isActive: products.isActive }).from(products),
      db.select({ stock: variants.stock }).from(variants),
      db
        .select({ id: stockAlerts.id })
        .from(stockAlerts)
        .where(eq(stockAlerts.status, "waiting")),
    ]);

    allOrders = orderRows;
    lowStockRows = lowRows;
    activeProductsCount = prodRows.filter((p) => p.isActive).length;
    totalStockUnits = variantRows.reduce((sum, v) => sum + v.stock, 0);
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
    .filter((o) =>
      ["pending", "confirmed", "packed", "shipped"].includes(o.status)
    )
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

  const pipelineRows = [
    { label: "Pending", count: pendingCount, color: "bg-[var(--orange)]" },
    { label: "Confirmed & Packed", count: confirmedCount + packedCount, color: "bg-[#2563eb]" },
    { label: "Shipped", count: shippedCount, color: "bg-[#7c3aed]" },
    { label: "Delivered", count: deliveredCount, color: "bg-[#15803d]" },
    { label: "Cancelled / Return", count: cancelledCount, color: "bg-[#c4201c]" },
  ];
  const totalOrdersCount = Math.max(1, allOrders.length);

  return (
    <AdminShell actor={actor}>
      <div className="space-y-6">
        {/* Welcome Command Strip */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
              Executive Overview
            </p>
            <h1 className="mt-0.5 font-[family-name:var(--font-head)] text-xl font-bold sm:text-2xl">
              স্বাগতম, {actor.name ?? "অ্যাডমিন"}
            </h1>
            <p className="mt-0.5 text-sm text-[#5b534e]">
              এক জায়গা থেকেই অর্ডার, ইনভেন্টরি, ক্রেতা এবং পুরো স্টোরফ্রন্ট পরিচালনা করুন।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-4 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--red)]"
            >
              <ShoppingCart className="h-3.5 w-3.5 text-[var(--orange)]" />
              অর্ডার ম্যানেজ
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-4 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)]"
            >
              <Plus className="h-3.5 w-3.5 text-[#9c4c00]" />
              পণ্য ও স্টক
            </Link>
          </div>
        </div>

        <AdminTwoFactorPanel
          twoFactorEnabled={actor.twoFactorEnabled}
          isAdmin={actor.role === "admin"}
        />

        {dbError ? (
          <div className="rounded-xl border border-[#c4201c]/30 bg-white p-6 text-sm">
            ডাটাবেজ সংযোগ পাওয়া যায়নি। PostgreSQL চালু আছে কি না দেখুন।
          </div>
        ) : (
          <>
            {/* 4 Responsive KPI Cards */}
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
              <Link
                href="/admin/orders"
                className="group rounded-2xl border border-[#dcd4ca] bg-white p-4 transition-all hover:border-[var(--orange)] sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">নতুন (Pending)</p>
                  <Clock className="h-4 w-4 text-[var(--orange)]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] sm:text-3xl">
                  {toBnDigits(pendingCount)}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e] group-hover:text-[#141414]">
                  কনফার্ম করার অপেক্ষায় →
                </p>
              </Link>

              <div className="rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">প্রক্রিয়াধীন</p>
                  <Package className="h-4 w-4 text-[#2563eb]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold sm:text-3xl">
                  {toBnDigits(activeCount)}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e]">
                  কুরিয়ার ও প্যাকিং ধাপে
                </p>
              </div>

              <div className="rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#5b534e] uppercase">ডেলিভারি সম্পন্ন</p>
                  <CheckCircle2 className="h-4 w-4 text-[#15803d]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-extrabold text-[#15803d] sm:text-3xl">
                  {toBnDigits(deliveredCount)}
                </p>
                <p className="mt-1 text-[11px] text-[#6b645e]">
                  গড় সম্পন্ন অর্ডার: {formatBdtBn(avgCompletedValue)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#15803d]/30 bg-[#f5fbf7] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#14532d] uppercase">
                    মোট অর্ডার ব্যালেন্স
                  </p>
                  <TrendingUp className="h-4 w-4 text-[#15803d]" />
                </div>
                <p className="mt-2 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#14532d] sm:text-2xl">
                  {formatBdtBn(orderBalance)}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#4d6b57]">
                  চলমান পাইপলাইন: {formatBdtBn(pipelineValue)}
                </p>
              </div>
            </div>

            {/* Two-Column Operations Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2 cols: Pipeline + Recent Orders */}
              <div className="space-y-6 lg:col-span-2">
                {/* Order Pipeline */}
                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                      অর্ডার পাইপলাইন সারসংক্ষেপ
                    </h2>
                    <Link
                      href="/admin/orders"
                      className="text-xs font-bold text-[#9c4c00] hover:underline"
                    >
                      সব অর্ডার →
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
                              {toBnDigits(row.count)}টি ({toBnDigits(pct)}%)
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
                      সাম্প্রতিক ৫টি অর্ডার
                    </h2>
                    <Link
                      href="/admin/orders"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#141414] hover:text-[var(--orange)]"
                    >
                      ম্যানেজ করুন <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {recentOrders.length === 0 ? (
                    <p className="text-sm text-[#5b534e]">এখনো কোনো অর্ডার আসেনি।</p>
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
                              {formatBdtBn(ord.total)}
                            </span>
                            <Link
                              href={`/admin/orders/${ord.id}/invoice`}
                              target="_blank"
                              className="rounded border border-[#dcd4ca] px-2.5 py-1 text-[11px] font-bold hover:border-[var(--orange)]"
                            >
                              ইনভয়েস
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
                    স্টোর ক্যাটালগ স্ন্যাপশট
                  </h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between rounded-xl bg-[#faf7f3] px-3.5 py-2.5">
                      <span className="text-[#5b534e]">সক্রিয় পণ্য</span>
                      <span className="font-bold">{toBnDigits(activeProductsCount)}টি</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-[#faf7f3] px-3.5 py-2.5">
                      <span className="text-[#5b534e]">মোট স্টক ইউনিট</span>
                      <span className="font-bold">{toBnDigits(totalStockUnits)} পিস</span>
                    </div>
                    <Link
                      href="/admin/customers"
                      className="flex items-center justify-between rounded-xl bg-[#fff7ed] px-3.5 py-2.5 text-[#9c4c00] transition-colors hover:bg-[#ffedd5]"
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <BellRing className="h-4 w-4" />
                        স্টক অ্যালার্ট রিকোয়েস্ট
                      </span>
                      <span className="font-bold">{toBnDigits(waitingAlertsCount)}টি →</span>
                    </Link>
                  </div>

                  <div className="mt-4 border-t border-[#ece6de] pt-4">
                    <Link
                      href="/admin/settings"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dcd4ca] py-2.5 text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      সাইট সেটিংস ও ক্যাশ কন্ট্রোল
                    </Link>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
                  <h2 className="font-[family-name:var(--font-head)] text-base font-bold sm:text-lg">
                    শীর্ষ ডেলিভারি জেলা
                  </h2>
                  {topDistricts.length === 0 ? (
                    <p className="mt-3 text-xs text-[#5b534e]">এখনো পর্যাপ্ত ডেটা নেই।</p>
                  ) : (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {topDistricts.map(([dist, cnt]) => (
                        <li
                          key={dist}
                          className="flex items-center justify-between border-b border-[#ece6de]/70 pb-2 last:border-0 last:pb-0"
                        >
                          <span className="font-medium">{dist}</span>
                          <span className="rounded-full bg-[#faf7f3] px-2.5 py-0.5 text-xs font-bold">
                            {toBnDigits(cnt)} অর্ডার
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
                  কম স্টক / স্টক শেষ সতর্কতা (≤ ৩টি)
                </h2>
                <Link
                  href="/admin/products"
                  className="text-xs font-bold text-[#9c4c00] hover:underline"
                >
                  স্টক আপডেট করুন →
                </Link>
              </div>
              {lowStockRows.length === 0 ? (
                <p className="mt-3 text-sm text-[#4d4d4d]">সব সাইজে পর্যাপ্ত স্টক আছে।</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#dcdcd8] text-xs text-[#4d4d4d] uppercase">
                        <th className="py-2 pr-4">পণ্য</th>
                        <th className="py-2 pr-4">সাইজ</th>
                        <th className="py-2 pr-4">SKU</th>
                        <th className="py-2">স্টক</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockRows.map((row) => (
                        <tr key={row.sku} className="border-b border-[#dcdcd8]/60">
                          <td className="py-2 pr-4 font-medium">{row.productName}</td>
                          <td className="py-2 pr-4">{row.size}</td>
                          <td className="py-2 pr-4 font-mono text-xs">{row.sku}</td>
                          <td className="py-2 font-bold text-[#c4201c]">
                            {row.stock === 0 ? "স্টকে নেই (০)" : `${toBnDigits(row.stock)}টি`}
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
