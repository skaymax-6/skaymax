"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Loader2, ShoppingBag } from "lucide-react";
import { BD_DISTRICTS, isDhakaDistrict, type ProductSize } from "@/lib/config/business";
import { trackPurchase } from "@/lib/analytics/events";
import { formatBdtBn } from "@/lib/money";
import { safeUuidV4 } from "@/lib/utils";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { LandingPageRecord } from "@/features/landing-pages/queries";
import { resolveLandingOfferPrice } from "@/features/landing-pages/schema";
import type { CreatedOrderSummary } from "@/server/services/orders";

export interface LandingDeliveryFees {
  dhaka: number;
  outside: number;
  isConfigured: boolean;
  etaDhakaBn: string;
  etaOutsideBn: string;
}

interface LandingOrderFormProps {
  page: LandingPageRecord;
  products: CatalogProductDto[];
  deliveryFees: LandingDeliveryFees;
  initialProductId?: string;
  compact?: boolean;
}

export function LandingOrderForm({
  page,
  products,
  deliveryFees,
  initialProductId,
  compact = false,
}: LandingOrderFormProps) {
  const firstId = initialProductId || products[0]?.id || "";
  const [productId, setProductId] = useState(firstId);
  const [size, setSize] = useState<ProductSize | "">("");
  const [qty, setQty] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("ঢাকা");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<CreatedOrderSummary | null>(null);
  const idemRef = useRef<string | null>(null);

  const product = products.find((p) => p.id === productId) ?? products[0];
  const offer = product
    ? resolveLandingOfferPrice(product.id, product.price, page.content.productOffers)
    : null;

  const deliveryFee = isDhakaDistrict(district)
    ? deliveryFees.dhaka
    : deliveryFees.outside;

  const unitPrice = offer?.price ?? 0;
  const subtotal = unitPrice * qty;
  const total = subtotal + (deliveryFees.isConfigured ? deliveryFee : 0);
  const sizeOptions = useMemo(() => product?.variants ?? [], [product]);

  const fieldClass = compact
    ? "mt-1 h-10 w-full rounded-lg border border-[var(--peach-line)] bg-white px-3 text-sm outline-none focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20"
    : "mt-1.5 h-12 w-full rounded-xl border border-[var(--peach-line)] bg-white px-3.5 text-[15px] outline-none focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || !product) return;
    setError(null);

    const variant = sizeOptions.find((v) => v.size === size && v.stock > 0);
    if (!variant) {
      setError("সাইজ সিলেক্ট করুন।");
      return;
    }

    setSubmitting(true);
    if (!idemRef.current) idemRef.current = safeUuidV4();

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          district,
          address,
          idempotencyKey: idemRef.current,
          orderChannel: "landing",
          landingSlug: page.slug,
          items: [{ variantId: variant.id, qty }],
        }),
      });
      const data = (await res.json()) as {
        order?: CreatedOrderSummary;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error ?? "অর্ডার হয়নি। আবার চেষ্টা করুন।");
        idemRef.current = safeUuidV4();
        return;
      }
      if (!data.order.replayed) {
        trackPurchase(
          data.order.orderNo,
          data.order.total,
          data.order.items.map((item) => item.variantId)
        );
      }
      setDone(data.order);
    } catch {
      setError("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
      idemRef.current = safeUuidV4();
    } finally {
      setSubmitting(false);
    }
  }

  if (products.length === 0) {
    return (
      <p
        id="order"
        className="rounded-2xl border border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-6 text-center text-sm text-[var(--peach-muted)]"
      >
        পণ্য নেই — WhatsApp ব্যবহার করুন।
      </p>
    );
  }

  if (done) {
    return (
      <div
        id="order"
        className="rounded-2xl border border-[#15803d]/20 bg-[#e9f9ef] px-5 py-7 text-center sm:px-8"
      >
        <Check className="mx-auto h-9 w-9 text-[#15803d]" />
        <h3 className="mt-3 font-[family-name:var(--font-head)] text-xl font-bold text-[#14532d]">
          অর্ডার হয়েছে
        </h3>
        <p className="mt-1.5 text-base text-[#166534]">
          #{done.orderNo} · {formatBdtBn(done.total)}
        </p>
      </div>
    );
  }

  return (
    <form
      id="order"
      onSubmit={handleSubmit}
      className={`scroll-mt-24 border border-[var(--peach-line)] bg-[var(--peach-surface)] shadow-[0_18px_48px_-32px_rgba(28,23,20,0.4)] ${
        compact
          ? "space-y-2.5 rounded-xl p-3.5 sm:p-4"
          : "space-y-4 rounded-2xl p-4 sm:space-y-5 sm:p-6 lg:p-7"
      }`}
    >
      <div className="flex items-end justify-between gap-3">
        <h2
          className={`font-[family-name:var(--font-head)] font-bold ${
            compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"
          }`}
        >
          অর্ডার করুন
        </h2>
        <p
          className={`font-[family-name:var(--font-head)] font-bold text-[var(--orange)] ${
            compact ? "text-sm" : "text-lg sm:text-xl"
          }`}
        >
          {formatBdtBn(total)}
          <span className="ml-1 text-[11px] font-semibold text-[var(--peach-muted)]">COD</span>
        </p>
      </div>

      {products.length > 1 ? (
        <label className="block text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          পণ্য
          <select
            value={product?.id ?? ""}
            onChange={(e) => {
              setProductId(e.target.value);
              setSize("");
            }}
            className={fieldClass}
          >
            {products.map((p) => {
              const o = resolveLandingOfferPrice(p.id, p.price, page.content.productOffers);
              return (
                <option key={p.id} value={p.id}>
                  {p.nameBn} · {formatBdtBn(o.price)}
                </option>
              );
            })}
          </select>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">সাইজ</span>
        <div className="flex flex-wrap gap-2">
          {sizeOptions.map((v) => (
            <button
              key={v.id}
              type="button"
              disabled={v.stock <= 0}
              onClick={() => setSize(v.size)}
              className={`${
                compact ? "h-9 min-w-[2.6rem] rounded-lg px-2.5 text-xs" : "h-11 min-w-[3.25rem] rounded-xl px-3.5 text-sm"
              } border font-bold transition-colors ${
                size === v.size
                  ? "border-[var(--orange)] bg-[var(--orange)] text-white"
                  : v.stock > 0
                    ? "border-[var(--peach-line)] bg-white hover:border-[var(--orange)]"
                    : "cursor-not-allowed border-[var(--peach-line)] text-[var(--peach-muted)]/35 line-through"
              }`}
            >
              {v.size}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          Qty
          <input
            type="number"
            min={1}
            max={10}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
            className={
              compact
                ? "h-9 w-14 rounded-lg border border-[var(--peach-line)] bg-white px-2 text-center text-sm font-semibold"
                : "h-11 w-16 rounded-xl border border-[var(--peach-line)] bg-white px-2 text-center text-base font-semibold"
            }
          />
        </label>
      </div>

      <div className={`grid grid-cols-2 ${compact ? "gap-2" : "gap-3"}`}>
        <label className="block text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          নাম
          <input
            required
            minLength={2}
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className={fieldClass}
            placeholder="নাম"
            autoComplete="name"
          />
        </label>
        <label className="block text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          মোবাইল
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={fieldClass}
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            autoComplete="tel"
          />
        </label>
      </div>

      <div className={`grid grid-cols-1 ${compact ? "gap-2 sm:grid-cols-[7.5rem_1fr]" : "gap-3 sm:grid-cols-[9rem_1fr]"}`}>
        <label className="block text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          জেলা
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className={fieldClass}
          >
            {BD_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-bold text-[var(--peach-muted)] sm:text-[13px]">
          ঠিকানা
          <input
            required
            minLength={5}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={fieldClass}
            placeholder="বাসা / রোড / এলাকা"
            autoComplete="street-address"
          />
        </label>
      </div>

      <p className={`text-[var(--peach-muted)] ${compact ? "text-[11px]" : "text-sm"}`}>
        পণ্য {formatBdtBn(subtotal)}
        {deliveryFees.isConfigured ? ` + ডেলিভারি ${formatBdtBn(deliveryFee)}` : ""}
      </p>

      {error ? (
        <p className="rounded-xl border border-[#c4201c]/20 bg-[#fdecec] px-3 py-2 text-sm font-semibold text-[#c4201c]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className={`inline-flex w-full items-center justify-center gap-2 border-b-4 border-[var(--orange)] bg-[#141414] font-[family-name:var(--font-head)] font-bold text-white disabled:opacity-60 ${
          compact
            ? "h-11 rounded-xl text-sm"
            : "min-h-[54px] rounded-2xl text-base"
        }`}
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin text-[var(--orange)]" />
        ) : (
          <ShoppingBag className="h-4 w-4 text-[var(--orange)]" />
        )}
        {submitting ? "পাঠানো হচ্ছে..." : "কনফার্ম অর্ডার"}
      </button>
    </form>
  );
}
