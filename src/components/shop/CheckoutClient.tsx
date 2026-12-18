"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { trackInitiateCheckout, trackPurchase } from "@/lib/analytics/events";
import { launchOrderCelebrationConfetti } from "@/lib/confetti";
import {
  BD_DISTRICTS,
  isDhakaDistrict,
  STORE_INFO,
} from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { safeUuidV4 } from "@/lib/utils";
import { useCartStore } from "@/features/cart/store";
import type { CreatedOrderSummary } from "@/server/services/orders";
import { CheckoutSteps } from "./CheckoutSteps";

interface CheckoutClientProps {
  deliveryFees: {
    dhaka: number | null;
    outside: number | null;
    isConfigured: boolean;
    etaDhakaBn?: string;
    etaOutsideBn?: string;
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

  const cartSignature = useMemo(
    () => items.map((i) => `${i.variantId}:${i.qty}`).join("|"),
    [items]
  );
  const idemRef = useRef<{ sig: string; key: string } | null>(null);

  function getOrCreateIdempotencyKey(): string {
    if (idemRef.current && idemRef.current.sig === cartSignature) {
      return idemRef.current.key;
    }
    const nextKey = safeUuidV4();
    idemRef.current = { sig: cartSignature, key: nextKey };
    return nextKey;
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
  const currentFee = isDhakaDistrict(district) ? deliveryFees.dhaka : deliveryFees.outside;
  const estimatedTotal = currentFee !== null ? subtotal + currentFee : subtotal;
  const etaBn = isDhakaDistrict(district)
    ? (deliveryFees.etaDhakaBn ?? STORE_INFO.deliveryEtaDhakaBn)
    : (deliveryFees.etaOutsideBn ?? STORE_INFO.deliveryEtaOutsideBn);

  useEffect(() => {
    if (items.length > 0 && !completedOrder) {
      trackInitiateCheckout(estimatedTotal, totalQty);
    }
    // Track checkout start once per mount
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
          idempotencyKey: getOrCreateIdempotencyKey(),
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });

      const data = (await res.json()) as { order?: CreatedOrderSummary; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error ?? "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
        return;
      }

      setCompletedOrder(data.order);
      if (!data.order.replayed) {
        trackPurchase(
          data.order.orderNo,
          data.order.total,
          data.order.items.map((item) => item.variantId)
        );
      }
      clearCart();
      void launchOrderCelebrationConfetti();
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
        <CheckoutSteps current={3} />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[680px] border-t-4 border-[var(--orange)] bg-[var(--peach-surface)] p-7 shadow-xl md:p-11"
        >
          <div className="text-center">
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#161412] text-[#25d366] ring-4 ring-[#25d366]/20">
              <svg
                viewBox="0 0 32 32"
                className="h-8 w-8 fill-none stroke-current"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <motion.path
                  d="M7 16.5 L13.5 23 L25 9.5"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
              </svg>
            </div>

            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              Order Confirmed
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--peach-ink)] md:text-3xl">
              ধন্যবাদ, {completedOrder.customerName}! আপনার অর্ডার গৃহীত হয়েছে।
            </h1>
            <p className="mt-3 text-sm text-[var(--peach-muted)]">
              অর্ডার নম্বর:{" "}
              <span className="ml-1 inline-block bg-[#161412] px-3 py-0.5 font-[family-name:var(--font-head)] text-base font-extrabold text-[var(--orange)]">
                #{completedOrder.orderNo}
              </span>
            </p>
          </div>

          <div className="mt-8 border border-[var(--peach-line)] bg-[var(--peach-bg)] p-5 text-sm">
            <div className="mb-3 flex flex-wrap justify-between gap-2 border-b border-[var(--peach-line)] pb-3 text-xs text-[var(--peach-muted)]">
              <span>মোবাইল: <strong className="text-[var(--peach-ink)]">{completedOrder.phone}</strong></span>
              <span>জেলা: <strong className="text-[var(--peach-ink)]">{completedOrder.district}</strong></span>
            </div>

            <ul className="grid list-none gap-2.5 border-b border-[var(--peach-line)] pb-4 p-0">
              {completedOrder.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-3">
                  <span className="text-[var(--peach-ink)]">
                    {item.nameSnapshot} · সাইজ {item.sizeSnapshot} × {toBnDigits(item.qty)}
                  </span>
                  <span className="font-bold text-[var(--peach-ink)]">
                    {formatBdtBn(item.unitPrice * item.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between text-[var(--peach-muted)]">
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
              <div className="flex justify-between border-t border-[var(--peach-line)] pt-2.5 text-base font-extrabold text-[var(--peach-ink)]">
                <span>মোট প্রদেয় (COD)</span>
                <span className="text-[var(--orange)]">{formatBdtBn(completedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href={`/track?orderNo=${completedOrder.orderNo}&phone=${encodeURIComponent(completedOrder.phone)}`}
              className="inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
            >
              অর্ডার ট্র্যাক করুন →
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25d366] px-6 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
            >
              WhatsApp-এ কপি পাঠান
            </a>
          </div>
        </motion.div>
      </MotionConfig>
    );
  }

  if (items.length === 0) {
    return (
      <>
        <CheckoutSteps current={2} />
        <div className="mx-auto max-w-[540px] border border-[var(--peach-line)] bg-[var(--peach-surface)] px-6 py-14 text-center">
          <ShoppingBag className="mx-auto mb-3 h-9 w-9 text-[var(--orange)]" />
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--peach-ink)]">
            চেকআউটের জন্য কার্ট খালি
          </h1>
          <p className="mt-2 text-sm text-[var(--peach-muted)]">
            প্রথমে পছন্দের পাঞ্জাবি বা ইমিরাতি থোব কার্টে যোগ করুন।
          </p>
          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)]"
          >
            সব পণ্য দেখুন <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <CheckoutSteps current={2} />

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_400px]">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-8"
        >
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              Express Guest Checkout · ১ মিনিটে অর্ডার
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
              ডেলিভারি তথ্য দিন
            </h1>
            <p className="mt-1 text-sm text-[var(--peach-muted)]">
              কোনো অ্যাকাউন্ট বা পাসওয়ার্ড ছাড়াই সরাসরি অর্ডার কনফার্ম করুন।
            </p>
          </div>

          {/* Section 1: Contact */}
          <div className="space-y-4 border-t border-[var(--peach-line)] pt-6">
            <h2 className="font-[family-name:var(--font-head)] text-sm font-bold tracking-wide text-[var(--peach-ink)] uppercase">
              <span className="mr-2 text-[var(--orange)]">০১</span> আপনার পরিচয় ও মোবাইল
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-semibold text-[var(--peach-ink)]">
                আপনার নাম
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  className="h-12 border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 text-base font-normal text-[var(--peach-ink)] transition-colors focus-visible:border-[var(--orange)] focus-visible:outline-none"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold text-[var(--peach-ink)]">
                মোবাইল নম্বর
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="h-12 border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 text-base font-normal text-[var(--peach-ink)] transition-colors focus-visible:border-[var(--orange)] focus-visible:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Section 2: Delivery Address */}
          <div className="space-y-4 border-t border-[var(--peach-line)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[family-name:var(--font-head)] text-sm font-bold tracking-wide text-[var(--peach-ink)] uppercase">
                <span className="mr-2 text-[var(--orange)]">০২</span> ডেলিভারি ঠিকানা
              </h2>
              <span className="inline-flex items-center gap-1.5 bg-[var(--orange)]/15 px-3 py-1 text-xs font-bold text-[#9c4c00]">
                <Truck className="h-3.5 w-3.5" />
                {district}: {etaBn}-এ ডেলিভারি
              </span>
            </div>

            <label className="grid gap-1.5 text-sm font-semibold text-[var(--peach-ink)]">
              জেলা
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="h-12 border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 text-base font-normal text-[var(--peach-ink)] transition-colors focus-visible:border-[var(--orange)] focus-visible:outline-none"
              >
                {BD_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-sm font-semibold text-[var(--peach-ink)]">
              পূর্ণ ঠিকানা
              <textarea
                rows={2}
                required
                minLength={5}
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="বাসা/রোড নম্বর, এলাকা, থানা লিখুন"
                className="border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 py-3 text-base font-normal text-[var(--peach-ink)] transition-colors focus-visible:border-[var(--orange)] focus-visible:outline-none"
              />
            </label>
          </div>

          {/* Section 3: Payment */}
          <fieldset className="space-y-3 border-t border-[var(--peach-line)] pt-6">
            <legend className="font-[family-name:var(--font-head)] text-sm font-bold tracking-wide text-[var(--peach-ink)] uppercase">
              <span className="mr-2 text-[var(--orange)]">০৩</span> পেমেন্ট পদ্ধতি
            </legend>
            <div className="flex items-center gap-4 border-2 border-[var(--orange)] bg-[var(--peach-surface)] p-4">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked
                readOnly
                aria-label="ক্যাশ অন ডেলিভারি (COD)"
                className="h-5 w-5 accent-[var(--orange)]"
              />
              <div>
                <strong className="block font-[family-name:var(--font-head)] text-base text-[var(--peach-ink)]">
                  ক্যাশ অন ডেলিভারি (COD)
                </strong>
                <small className="block text-sm text-[var(--peach-muted)]">
                  পাঞ্জাবি হাতে পেয়ে মূল্য পরিশোধ করুন — আগে কোনো টাকা দিতে হবে না।
                </small>
              </div>
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="border-l-4 border-[#c62828] bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#b91c1c]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="group flex w-full cursor-pointer items-center justify-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] py-4 font-[family-name:var(--font-head)] text-base font-bold text-white transition-colors hover:bg-[var(--red)] disabled:cursor-wait disabled:opacity-70"
          >
            <span>{submitting ? "অর্ডার প্রক্রিয়াধীন..." : "অর্ডার কনফার্ম করুন"}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            )}
          </button>
        </motion.form>

        {/* Obsidian Sticky Atelier Order Summary */}
        <aside className="border-t-4 border-[var(--orange)] bg-[#171311] p-6 text-white shadow-xl lg:sticky lg:top-28 md:p-7">
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
            Order Review · {toBnDigits(totalQty)}টি
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-xl font-bold">
            অর্ডার সারাংশ
          </h2>

          <ul className="mt-5 grid list-none gap-3.5 border-y border-white/15 py-4 p-0">
            {items.map((item) => (
              <li key={item.variantId} className="flex items-center gap-3 text-sm">
                <div className="relative h-16 w-12 flex-none overflow-hidden bg-[#241f1b]">
                  <Image
                    src={item.imageUrl}
                    alt={item.nameBn}
                    width={48}
                    height={64}
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center bg-[var(--orange)] px-1 font-[family-name:var(--font-head)] text-[10px] font-extrabold text-[#141414]">
                    {toBnDigits(item.qty)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">{item.nameBn}</p>
                  <p className="text-xs text-[#b8b0a7]">সাইজ {item.size}</p>
                </div>
                <span className="font-[family-name:var(--font-head)] font-bold text-[#ffd8b0]">
                  {formatBdtBn(item.unitPrice * item.qty)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#cfc8c3]">
              <span>সাবটোটাল</span>
              <span className="font-semibold text-white">{formatBdtBn(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#cfc8c3]">
              <span>ডেলিভারি চার্জ ({district})</span>
              <span className="text-xs text-[#ffd8b0]">
                {currentFee !== null
                  ? formatBdtBn(currentFee)
                  : "কনফার্মেশনের সময় জানানো হবে"}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-white/15 pt-3 text-base font-bold">
              <span>মোট প্রদেয় (COD)</span>
              <span className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)]">
                {formatBdtBn(estimatedTotal)}
              </span>
            </div>
          </div>

          <ul className="mt-6 grid list-none gap-2.5 border-t border-white/15 pt-5 p-0 text-xs text-[#c7bfb7]">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--orange)]" />
              পণ্য হাতে পেয়ে চেক করে টাকা পরিশোধ করুন
            </li>
            <li className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 shrink-0 text-[var(--orange)]" />
              {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনে সাইজ বদলের সুবিধা
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--orange)]" />
              {STORE_INFO.addressBn}
            </li>
            <li className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 shrink-0 text-[var(--orange)]" />
              হটলাইন: {STORE_INFO.phoneDisplay}
            </li>
          </ul>
        </aside>
      </div>
    </MotionConfig>
  );
}
