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
  searchParams: Promise<{ format?: string }>;
}

async function InvoiceContent({ params, searchParams }: InvoicePageProps) {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }

  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const isThermalLabel = sp.format === "label";
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) {
    notFound();
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  if (isThermalLabel) {
    return (
      <main className="min-h-screen bg-[#f4f4f2] px-4 py-8 text-[#141414] print:bg-white print:p-0">
        <div className="mx-auto mb-4 flex max-w-[420px] items-center justify-between gap-2 print:hidden">
          <Link href="/admin/orders" className="text-xs font-semibold underline">
            ← অর্ডার তালিকা
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href={`/admin/orders/${order.id}/invoice`}
              className="rounded border border-[#dcdcd8] bg-white px-2.5 py-1 text-xs font-bold"
            >
              A4 ইনভয়েস
            </Link>
            <PrintInvoiceButton />
          </div>
        </div>

        <article className="mx-auto max-w-[384px] border-2 border-[#141414] bg-white p-4 font-sans print:max-w-none print:border">
          <div className="flex items-center justify-between border-b-2 border-[#141414] pb-2.5">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo/skaymax-light.webp"
                alt="SkayMax"
                width={120}
                height={34}
                className="h-7 w-auto"
              />
              <p className="text-[11px] font-semibold">{STORE_INFO.phoneDisplay}</p>
            </div>
            <div className="text-right">
              <p className="font-[family-name:var(--font-head)] text-lg font-black">
                #{order.orderNo}
              </p>
              <p className="text-[10px] font-bold uppercase">{order.paymentMethod}</p>
            </div>
          </div>

          <div className="border-b border-dashed border-[#141414] py-3">
            <p className="text-[10px] font-bold tracking-wider uppercase">প্রাপক (Recipient)</p>
            <p className="text-sm font-extrabold">{order.customerName}</p>
            <p className="text-sm font-bold">{order.phone}</p>
            <p className="mt-1 text-xs leading-snug">
              {order.address}, <strong>{order.district}</strong>
            </p>
            {order.courierTrackingCode && (
              <p className="mt-1.5 inline-block border border-[#141414] px-2 py-0.5 font-mono text-[11px] font-bold">
                STEADFAST: {order.courierTrackingCode}
                {order.courierConsignmentId ? ` (CID ${order.courierConsignmentId})` : ""}
              </p>
            )}
          </div>

          <div className="border-b border-dashed border-[#141414] py-2.5 text-xs">
            <p className="mb-1 text-[10px] font-bold uppercase">পণ্য</p>
            {items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  {item.nameSnapshot} ({item.sizeSnapshot}) × {toBnDigits(item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3">
            <span className="text-xs font-bold uppercase">COD সংগ্রহ</span>
            <span className="font-[family-name:var(--font-head)] text-xl font-black">
              {formatBdtBn(order.total)}
            </span>
          </div>
        </article>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f4f2] px-4 py-8 text-[#141414] print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[720px] items-center justify-between print:hidden">
        <Link href="/admin/orders" className="text-sm font-semibold underline">
          ← অর্ডার তালিকায় ফিরুন
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/orders/${order.id}/invoice?format=label`}
            className="rounded-lg border border-[#dcdcd8] bg-white px-3 py-2 text-xs font-bold hover:border-[var(--orange)]"
          >
            4×6 থার্মাল লেবেল
          </Link>
          <PrintInvoiceButton />
        </div>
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
          {order.courierTrackingCode && (
            <p className="mt-1 inline-flex w-fit items-center gap-2 rounded bg-[#f4f4f2] px-2.5 py-1 font-mono text-xs font-bold">
              <span>Steadfast Tracking ID: {order.courierTrackingCode}</span>
              {order.courierConsignmentId && <span>· CID: {order.courierConsignmentId}</span>}
            </p>
          )}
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
      <InvoiceContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
