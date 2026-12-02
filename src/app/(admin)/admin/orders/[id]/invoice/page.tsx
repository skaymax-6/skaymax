import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { PrintInvoiceButton } from "@/components/admin/PrintInvoiceButton";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";
import { STORE_INFO } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { db, orderItems, orders } from "@/server/db";

interface InvoicePageProps {
  params: Promise<{ id: string }>;
}

async function InvoiceContent({ params }: InvoicePageProps) {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) {
    notFound();
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return (
    <main className="min-h-screen bg-[#f4f4f2] px-4 py-8 text-[#141414] print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[720px] items-center justify-between print:hidden">
        <Link href="/admin/orders" className="text-sm font-semibold underline">
          ← অর্ডার তালিকায় ফিরুন
        </Link>
        <PrintInvoiceButton />
      </div>

      <article className="mx-auto max-w-[720px] rounded-xl border border-[#dcdcd8] bg-white p-8 shadow-sm print:border-0 print:shadow-none">
        <header className="flex items-start justify-between border-b border-[#dcdcd8] pb-5">
          <div>
            <Image
              src="/images/logo/skaymax-light.webp"
              alt="SkayMax"
              width={140}
              height={42}
              className="h-10 w-auto"
            />
            <p className="mt-2 text-xs text-[#4d4d4d]">{STORE_INFO.addressBn}</p>
            <p className="text-xs text-[#4d4d4d]">হটলাইন: {STORE_INFO.phoneDisplay}</p>
          </div>
          <div className="text-right">
            <h1 className="font-[family-name:var(--font-head)] text-xl font-bold">
              INVOICE #{order.orderNo}
            </h1>
            <p className="text-xs text-[#4d4d4d]">
              তারিখ: {new Date(order.createdAt).toLocaleDateString("bn-BD")}
            </p>
            <p className="mt-1 inline-block rounded bg-[#f4f4f2] px-2 py-0.5 text-xs font-bold uppercase">
              {order.paymentMethod} · {order.status}
            </p>
          </div>
        </header>

        <section className="mt-5 grid gap-1 text-sm">
          <p className="font-bold">গ্রাহকের তথ্য:</p>
          <p>নাম: {order.customerName}</p>
          <p>মোবাইল: {order.phone}</p>
          <p>
            ঠিকানা: {order.address}, {order.district}
          </p>
        </section>

        <table className="mt-6 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-[#dcdcd8] bg-[#f4f4f2]">
              <th className="py-2.5 pl-2">পণ্য</th>
              <th className="py-2.5">সাইজ</th>
              <th className="py-2.5 text-right">দর</th>
              <th className="py-2.5 text-right">পরিমাণ</th>
              <th className="py-2.5 pr-2 text-right">মোট</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-[#dcdcd8]/70">
                <td className="py-2.5 pl-2 font-medium">{item.nameSnapshot}</td>
                <td className="py-2.5">{item.sizeSnapshot}</td>
                <td className="py-2.5 text-right">{formatBdtBn(item.unitPrice)}</td>
                <td className="py-2.5 text-right">{toBnDigits(item.qty)}</td>
                <td className="py-2.5 pr-2 text-right font-semibold">
                  {formatBdtBn(item.unitPrice * item.qty)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 ml-auto max-w-[260px] space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span>সাবটোটাল:</span>
            <span>{formatBdtBn(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>ডেলিভারি চার্জ:</span>
            <span>{formatBdtBn(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between border-t border-[#141414] pt-2 text-base font-bold">
            <span>মোট প্রদেয় (COD):</span>
            <span>{formatBdtBn(order.total)}</span>
          </div>
        </div>

        <footer className="mt-8 border-t border-[#dcdcd8] pt-4 text-center text-xs text-[#4d4d4d]">
          SkayMax-এর সাথে থাকার জন্য ধন্যবাদ। ৩ দিনের মধ্যে সাইজ বদলযোগ্য।
        </footer>
      </article>
    </main>
  );
}

export default function AdminInvoicePage(props: InvoicePageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <InvoiceContent params={props.params} />
    </Suspense>
  );
}
