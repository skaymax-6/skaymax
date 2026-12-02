import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc, eq, lte } from "drizzle-orm";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTwoFactorPanel } from "@/components/admin/AdminTwoFactorPanel";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { db, orders, products, variants } from "@/server/db";

async function AdminDashboardContent() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin/login");
  }

  let allOrders: Array<{ status: string; total: number }> = [];
  let lowStockRows: Array<{
    sku: string;
    size: string;
    stock: number;
    productName: string;
  }> = [];
  let dbError = false;

  try {
    allOrders = await db
      .select({ status: orders.status, total: orders.total })
      .from(orders);

    lowStockRows = await db
      .select({
        sku: variants.sku,
        size: variants.size,
        stock: variants.stock,
        productName: products.nameBn,
      })
      .from(variants)
      .innerJoin(products, eq(variants.productId, products.id))
      .where(lte(variants.stock, 3))
      .orderBy(asc(variants.stock));
  } catch (err) {
    console.error("[AdminDashboard] DB query failed:", err);
    dbError = true;
  }

  const pendingCount = allOrders.filter((o) => o.status === "pending").length;
  const activeCount = allOrders.filter((o) =>
    ["confirmed", "packed", "shipped"].includes(o.status)
  ).length;
  const deliveredCount = allOrders.filter((o) => o.status === "delivered").length;
  const grossRevenue = allOrders
    .filter((o) => o.status !== "cancelled" && o.status !== "returned")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <AdminShell actor={actor}>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
              অ্যাডমিন ওভারভিউ
            </h1>
            <p className="text-sm text-[#4d4d4d]">
              SkayMax অর্ডার, স্টক এবং ক্যাটালগ ম্যানেজমেন্ট
            </p>
          </div>
          <div className="flex gap-2.5">
            <Link
              href="/admin/orders"
              className="rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2.5 text-sm font-bold text-white"
            >
              অর্ডার ম্যানেজ করুন
            </Link>
            <Link
              href="/admin/products"
              className="rounded-lg border border-[#dcdcd8] bg-white px-4 py-2.5 text-sm font-bold hover:border-[var(--orange)]"
            >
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
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-xl border border-[#dcdcd8] bg-white p-5">
                <p className="text-xs font-bold text-[#4d4d4d] uppercase">নতুন (Pending)</p>
                <p className="mt-2 font-[family-name:var(--font-head)] text-3xl font-bold text-[var(--orange)]">
                  {toBnDigits(pendingCount)}
                </p>
              </div>
              <div className="rounded-xl border border-[#dcdcd8] bg-white p-5">
                <p className="text-xs font-bold text-[#4d4d4d] uppercase">প্রক্রিয়াধীন</p>
                <p className="mt-2 font-[family-name:var(--font-head)] text-3xl font-bold">
                  {toBnDigits(activeCount)}
                </p>
              </div>
              <div className="rounded-xl border border-[#dcdcd8] bg-white p-5">
                <p className="text-xs font-bold text-[#4d4d4d] uppercase">ডেলিভারি সম্পন্ন</p>
                <p className="mt-2 font-[family-name:var(--font-head)] text-3xl font-bold text-[#15803d]">
                  {toBnDigits(deliveredCount)}
                </p>
              </div>
              <div className="rounded-xl border border-[#dcdcd8] bg-white p-5">
                <p className="text-xs font-bold text-[#4d4d4d] uppercase">মোট অর্ডার মূল্য</p>
                <p className="mt-2 font-[family-name:var(--font-head)] text-2xl font-bold">
                  {formatBdtBn(grossRevenue)}
                </p>
              </div>
            </div>

            <section className="rounded-xl border border-[#dcdcd8] bg-white p-6">
              <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                কম স্টক / স্টক শেষ সতর্কতা (≤ ৩টি)
              </h2>
              {lowStockRows.length === 0 ? (
                <p className="mt-3 text-sm text-[#4d4d4d]">সব সাইজে পর্যাপ্ত স্টক আছে।</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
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
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
