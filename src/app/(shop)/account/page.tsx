import type { Metadata } from "next";
import { Suspense } from "react";
import { desc, eq, or } from "drizzle-orm";
import { AccountClient } from "@/components/shop/AccountClient";
import { addresses, db, orderItems, orders } from "@/server/db";
import {
  getCustomerFromSessionCookie,
  isPhoneOtpEnabled,
} from "@/server/services/otp";

export const metadata: Metadata = {
  title: "আমার অ্যাকাউন্ট",
  description: "SkayMax গ্রাহক অ্যাকাউন্ট, অর্ডার হিস্ট্রি ও সংরক্ষিত ঠিকানা।",
};

async function AccountContent() {
  const otpEnabled = isPhoneOtpEnabled();
  const user = await getCustomerFromSessionCookie();

  if (!user) {
    return (
      <AccountClient
        otpEnabled={otpEnabled}
        initialUser={null}
        initialAddress={null}
        initialOrders={[]}
      />
    );
  }

  const [savedAddresses, customerOrders] = await Promise.all([
    db.select().from(addresses).where(eq(addresses.userId, user.id)),
    db
      .select()
      .from(orders)
      .where(or(eq(orders.userId, user.id), eq(orders.phone, user.phone)))
      .orderBy(desc(orders.createdAt))
      .limit(50),
  ]);

  const itemRows = customerOrders.length
    ? await db.select().from(orderItems)
    : [];

  return (
    <AccountClient
      otpEnabled={otpEnabled}
      initialUser={user}
      initialAddress={
        savedAddresses[0]
          ? { line: savedAddresses[0].line, district: savedAddresses[0].district }
          : null
      }
      initialOrders={customerOrders.map((o) => ({
        id: o.id,
        orderNo: o.orderNo,
        status: o.status,
        total: o.total,
        district: o.district,
        address: o.address,
        createdAt: o.createdAt.toISOString(),
        items: itemRows.filter((it) => it.orderId === o.id),
      }))}
    />
  );
}

export default function AccountPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-[260px] max-w-[640px] animate-pulse rounded-2xl bg-[#f0e5d8]" />}>
        <AccountContent />
      </Suspense>
    </main>
  );
}
