"use client";

import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { ExternalLink, PackageCheck, Search, Truck } from "lucide-react";
import type { OrderStatus } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import type { TrackedOrderView } from "@/server/services/orders";

const STATUS_LABEL_BN: Record<OrderStatus, string> = {
  pending: "অপেক্ষমাণ (Pending)",
  confirmed: "নিশ্চিত হয়েছে (Confirmed)",
  packed: "প্যাকিং সম্পন্ন (Packed)",
  shipped: "কুরিয়ারে পাঠানো হয়েছে (Shipped)",
  delivered: "ডেলিভারি সম্পন্ন (Delivered)",
  returned: "রিটার্ন হয়েছে (Returned)",
  cancelled: "বাতিল হয়েছে (Cancelled)",
};

interface OrderTrackClientProps {
  initialOrderNo?: string;
  initialPhone?: string;
}

export function OrderTrackClient({
  initialOrderNo = "",
  initialPhone = "",
}: OrderTrackClientProps) {
  const [orderNo, setOrderNo] = useState(initialOrderNo);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrderView | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNo, phone }),
      });
      const data = (await res.json()) as { order?: TrackedOrderView; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error ?? "অর্ডার তথ্য পাওয়া যায়নি।");
        return;
      }
      setOrder(data.order);
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[740px]">
      <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs md:p-8">
        <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-widest text-[#b85a00] uppercase">
          Order Tracking
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold md:text-3xl">
          আপনার অর্ডার ট্র্যাক করুন
        </h1>
        <p className="mt-1 text-sm text-[var(--peach-muted)]">
          অর্ডার নম্বর এবং অর্ডারের সময় দেওয়া মোবাইল নম্বর লিখুন।
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="grid gap-1.5 text-sm font-semibold">
            অর্ডার নম্বর
            <input
              type="text"
              inputMode="numeric"
              required
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              placeholder="যেমন: 1"
              className="h-12 rounded-lg border border-[#e3d9cc] bg-white px-4 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
            />
          </label>

          <label className="grid gap-1.5 text-sm font-semibold">
            মোবাইল নম্বর
            <input
              type="tel"
              inputMode="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="h-12 rounded-lg border border-[#e3d9cc] bg-white px-4 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] px-6 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "খোঁজা হচ্ছে..." : "খুঁজুন"}
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#c62828]/40 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#b91c1c]"
          >
            {error}
          </div>
        )}
      </div>

      {order && (
        <MotionConfig reducedMotion="user">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs md:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3d9cc] pb-4">
              <div className="flex items-center gap-2.5">
                <PackageCheck className="h-6 w-6 text-[#b85a00]" />
                <div>
                  <h2 className="font-[family-name:var(--font-head)] text-xl font-bold">
                    অর্ডার #{order.orderNo}
                  </h2>
                  <p className="text-xs text-[var(--peach-muted)]">
                    গ্রাহক: {order.customerName} · {order.district}
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#1c1714] px-4 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-white">
                {STATUS_LABEL_BN[order.status]}
              </span>
            </div>

            {order.courierTrackingCode && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e3d9cc] bg-white px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Truck className="h-4 w-4 text-[#b85a00]" />
                  <span className="font-semibold">
                    কুরিয়ার: {order.courierProvider === "steadfast" ? "Steadfast Courier" : order.courierProvider}
                  </span>
                  <span className="rounded bg-[#faf7f3] px-2 py-0.5 font-mono text-xs font-bold text-[#141414]">
                    Tracking ID: {order.courierTrackingCode}
                  </span>
                </div>
                <a
                  href={`https://steadfast.com.bd/t/${encodeURIComponent(order.courierTrackingCode)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#161412] px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--orange)] hover:text-[#141414]"
                >
                  Steadfast লাইভ ট্র্যাক <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2.5 font-[family-name:var(--font-head)] text-sm font-bold uppercase">
                  পণ্যের বিবরণ
                </h3>
                <ul className="grid list-none gap-2 rounded-xl border border-[#e3d9cc] bg-white p-4 text-sm">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        {item.nameSnapshot} ({item.sizeSnapshot}) × {toBnDigits(item.qty)}
                      </span>
                      <span className="font-bold">{formatBdtBn(item.unitPrice * item.qty)}</span>
                    </li>
                  ))}
                  <li className="flex justify-between border-t border-[#e3d9cc] pt-2 text-base font-bold">
                    <span>মোট (COD)</span>
                    <span>{formatBdtBn(order.total)}</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-2.5 font-[family-name:var(--font-head)] text-sm font-bold uppercase">
                  অর্ডার আপডেট টাইমলাইন
                </h3>
                <ol className="grid list-none gap-3 border-l-2 border-[var(--orange)] pl-4">
                  {order.events.map((ev, idx) => {
                    const isLatest = idx === order.events.length - 1;
                    return (
                      <motion.li
                        key={idx}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.25, delay: idx * 0.06 }}
                        className="relative text-sm"
                      >
                        <span
                          className={`absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-[var(--orange)] ${
                            isLatest ? "ring-4 ring-[var(--orange)]/25" : ""
                          }`}
                        />
                        <strong className="block font-[family-name:var(--font-head)]">
                          {STATUS_LABEL_BN[ev.status]}
                        </strong>
                        {ev.note && <span className="block text-[var(--peach-muted)]">{ev.note}</span>}
                        <small className="text-xs text-[#7a6f67]">
                          {new Date(ev.createdAt).toLocaleString("bn-BD")}
                        </small>
                      </motion.li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </motion.div>
        </MotionConfig>
      )}
    </div>
  );
}
