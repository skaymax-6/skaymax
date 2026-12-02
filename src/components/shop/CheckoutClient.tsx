"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { trackInitiateCheckout, trackPurchase } from "@/lib/analytics/events";
import {
  BD_DISTRICTS,
  isDhakaDistrict,
  STORE_INFO,
} from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";
import type { CreatedOrderSummary } from "@/server/services/orders";

interface CheckoutClientProps {
  deliveryFees: {
    dhaka: number | null;
    outside: number | null;
    isConfigured: boolean;
  };
}

export function CheckoutClient({ deliveryFees }: CheckoutClientProps) {
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clear);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState<string>("ঢাকা");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<CreatedOrderSummary | null>(null);

  // Deterministic per-checkout idempotency key; regenerates only if cart contents signature changes.
  const cartSignature = useMemo(
    () => items.map((i) => `${i.variantId}:${i.qty}`).join("|"),
    [items]
  );
  const [idemState, setIdemState] = useState<{ sig: string; key: string }>(() => ({
    sig: cartSignature,
    key: crypto.randomUUID(),
  }));
  const idempotencyKey =
    idemState.sig === cartSignature ? idemState.key : (() => {
      const next = { sig: cartSignature, key: crypto.randomUUID() };
      setIdemState(next);
      return next.key;
    })();

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const currentFee = isDhakaDistrict(district) ? deliveryFees.dhaka : deliveryFees.outside;
  const estimatedTotal = currentFee !== null ? subtotal + currentFee : subtotal;
  const etaBn = isDhakaDistrict(district)
    ? STORE_INFO.deliveryEtaDhakaBn
    : STORE_INFO.deliveryEtaOutsideBn;

  useEffect(() => {
    if (items.length > 0 && !completedOrder) {
      const qty = items.reduce((s, i) => s + i.qty, 0);
      trackInitiateCheckout(estimatedTotal, qty);
    }
    // Track checkout start once per cart mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          district,
          address,
          idempotencyKey,
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });

      const data = (await res.json()) as { order?: CreatedOrderSummary; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error ?? "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
        return;
      }

      setCompletedOrder(data.order);
      trackPurchase(data.order.orderNo, data.order.total);
      clearCart();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  if (completedOrder) {
    const waLines = completedOrder.items
      .map((i) => `${i.nameSnapshot} | সাইজ ${i.sizeSnapshot} | ${i.qty}টি`)
      .join("\n");
    const waMessage = `নতুন অর্ডার #${completedOrder.orderNo} (SkayMax)\n${waLines}\nপেমেন্ট: ক্যাশ অন ডেলিভারি (COD)\nমোট: ${formatBdtBn(completedOrder.total)}\nনাম: ${completedOrder.customerName}\nমোবাইল: ${completedOrder.phone}\nঠিকানা: ${completedOrder.address}, ${completedOrder.district}`;
    const waHref = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(waMessage)}`;

    return (
      <MotionConfig reducedMotion="user">
        <div className="mx-auto max-w-[680px] rounded-2xl border-2 border-[var(--orange)] bg-[var(--peach-surface)] p-7 text-center shadow-md md:p-10">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#dff3e6] text-[#15803d]">
            <svg viewBox="0 0 32 32" className="h-9 w-9 fill-none stroke-current" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <motion.path
                d="M7 16.5 L13.5 23 L25 9.5"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
            </svg>
          </div>

          <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-widest text-[#b85a00] uppercase">
            Order Confirmed
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold md:text-3xl">
            ধন্যবাদ, {completedOrder.customerName}! আপনার অর্ডার গৃহীত হয়েছে।
          </h1>
          <p className="mt-2 text-lg font-semibold text-[#1c1714]">
            অর্ডার নম্বর:{" "}
            <span className="rounded bg-[#1c1714] px-2.5 py-0.5 font-[family-name:var(--font-head)] text-white">
              #{completedOrder.orderNo}
            </span>
          </p>

          <div className="mt-6 rounded-xl border border-[#e3d9cc] bg-white p-4 text-left text-sm">
            <ul className="grid list-none gap-2 border-b border-[#e3d9cc] pb-3 p-0">
              {completedOrder.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-3">
                  <span>
                    {item.nameSnapshot} · সাইজ {item.sizeSnapshot} × {toBnDigits(item.qty)}
                  </span>
                  <span className="font-bold">{formatBdtBn(item.unitPrice * item.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1">
              <div className="flex justify-between">
                <span>সাবটোটাল</span>
                <span>{formatBdtBn(completedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--peach-muted)]">
                <span>ডেলিভারি চার্জ ({completedOrder.district})</span>
                <span>
                  {completedOrder.deliveryFeeConfigured
                    ? formatBdtBn(completedOrder.deliveryFee)
                    : "কনফার্মেশনের সময় জানানো হবে"}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-[#1c1714]">
                <span>মোট প্রদেয় (COD)</span>
                <span>{formatBdtBn(completedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/track?orderNo=${completedOrder.orderNo}&phone=${encodeURIComponent(completedOrder.phone)}`}
              className="rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)]"
            >
              অর্ডার ট্র্যাক করুন →
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#25d366] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
            >
              WhatsApp-এ কপি পাঠান (ঐচ্ছিক)
            </a>
          </div>
        </div>
      </MotionConfig>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[600px] rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-10 text-center">
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          চেকআউটের জন্য কার্ট খালি
        </h1>
        <p className="mt-2 text-[var(--peach-muted)]">
          প্রথমে পছন্দের পাঞ্জাবি বা ইমিরাতি থোব কার্টে যোগ করুন।
        </p>
        <Link
          href="/products"
          className="mt-5 inline-block rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] px-7 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white"
        >
          সব পণ্য দেখুন
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[1fr_380px]">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs md:p-8"
      >
        <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-widest text-[#b85a00] uppercase">
          Guest Checkout · ১ মিনিটে অর্ডার
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold md:text-3xl">
          ডেলিভারি তথ্য দিন
        </h1>
        <p className="mt-1 text-sm text-[var(--peach-muted)]">
          কোনো অ্যাকাউন্ট বা পাসওয়ার্ডের প্রয়োজন নেই।
        </p>

        <div className="mt-6 grid gap-4">
          <label className="grid gap-1.5 text-sm font-semibold">
            আপনার নাম
            <input
              type="text"
              required
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="আপনার পূর্ণ নাম লিখুন"
              className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-3 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold">
              মোবাইল নম্বর
              <input
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-3 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold">
              জেলা
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-3 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
              >
                {BD_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="grid gap-1.5 text-sm font-semibold">
            পূর্ণ ঠিকানা
            <textarea
              rows={2}
              required
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="বাসা/রোড, এলাকা, থানা"
              className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-3 text-base font-normal text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
            />
          </label>

          <fieldset className="mt-2 grid gap-2 border-0 p-0">
            <legend className="mb-1.5 text-sm font-semibold">পেমেন্ট পদ্ধতি</legend>
            <div className="flex items-center gap-3.5 rounded-xl border-2 border-[var(--orange)] bg-white p-4">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked
                readOnly
                className="h-5 w-5 accent-[var(--orange)]"
              />
              <div>
                <strong className="block font-[family-name:var(--font-head)] text-base">
                  ক্যাশ অন ডেলিভারি (COD)
                </strong>
                <small className="block text-sm text-[var(--peach-muted)]">
                  পাঞ্জাবি হাতে পেয়ে টাকা দিন। আগে কোনো টাকা দিতে হবে না।
                </small>
              </div>
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#c62828]/40 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#b91c1c]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] py-4 font-[family-name:var(--font-head)] text-lg font-bold text-white transition-colors hover:bg-[var(--red)] disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? "অর্ডার প্রক্রিয়াধীন..." : "অর্ডার কনফার্ম করুন"}
          </button>
        </div>
      </form>

      {/* Order Summary Sidebar */}
      <aside className="h-fit rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs">
        <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
          অর্ডার সারাংশ
        </h2>
        <ul className="mt-4 grid list-none gap-3 border-b border-[#e3d9cc] pb-4 p-0">
          {items.map((item) => (
            <li key={item.variantId} className="flex items-center gap-3 text-sm">
              <Image
                src={item.imageUrl}
                alt={item.nameBn}
                width={48}
                height={64}
                className="h-16 w-12 flex-none rounded object-cover object-top"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.nameBn}</p>
                <p className="text-xs text-[var(--peach-muted)]">
                  সাইজ {item.size} × {toBnDigits(item.qty)}
                </p>
              </div>
              <span className="font-bold">{formatBdtBn(item.unitPrice * item.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>সাবটোটাল</span>
            <span className="font-semibold">{formatBdtBn(subtotal)}</span>
          </div>
          <div className="flex justify-between text-[var(--peach-muted)]">
            <span>ডেলিভারি চার্জ ({district})</span>
            <span>
              {currentFee !== null
                ? formatBdtBn(currentFee)
                : "কনফার্মেশনের সময় জানানো হবে"}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#e3d9cc] pt-2.5 text-base font-bold">
            <span>মোট (COD)</span>
            <span className="font-[family-name:var(--font-head)] text-xl">
              {formatBdtBn(estimatedTotal)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--peach-muted)]">
          আনুমানিক ডেলিভারি সময়: {etaBn} · ৩ দিনে সাইজ বদলের সুবিধা।
        </p>
      </aside>
    </div>
  );
}
