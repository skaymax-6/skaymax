"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ArrowRight, Minus, Plus, RefreshCw, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import { CheckoutSteps } from "@/components/shop/CheckoutSteps";
import { STORE_INFO } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <CheckoutSteps current={1} />

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              Your Shopping Bag
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
              আপনার কার্ট ({toBnDigits(count)}টি)
            </h1>
          </div>
          {items.length > 0 && (
            <Link
              href="/products"
              className="font-[family-name:var(--font-head)] text-xs font-bold text-[var(--peach-ink)] underline underline-offset-4 hover:text-[var(--orange)]"
            >
              + আরও পাঞ্জাবি বা থোব যোগ করুন
            </Link>
          )}
        </div>

        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-[var(--peach-line)] bg-[var(--peach-surface)] px-6 py-16 text-center"
          >
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[var(--orange)]/12 text-[#b85a00]">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h2 className="font-[family-name:var(--font-head)] text-xl font-bold text-[var(--peach-ink)]">
              আপনার ব্যাগ এখন খালি
            </h2>
            <p className="mx-auto mt-2 max-w-[42ch] text-sm text-[var(--peach-muted)]">
              কলার-কনট্রাস্ট প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব কালেকশন থেকে পছন্দের পোশাক বেছে নিন।
            </p>
            <Link
              href="/products"
              className="mt-6 inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-8 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
            >
              কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1fr_380px]">
            <div>
              <ul className="divide-y divide-[var(--peach-line)] border-y border-[var(--peach-line)] p-0">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={item.variantId}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24, height: 0 }}
                      transition={{ duration: 0.24, ease: "easeOut" }}
                      className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <Link
                          href={`/products/${item.slug}`}
                          className="block w-20 shrink-0 overflow-hidden bg-[#f5efe6] ring-1 ring-[var(--peach-line)] sm:w-24"
                        >
                          <Image
                            src={item.imageUrl}
                            alt={item.nameBn}
                            width={96}
                            height={128}
                            className="aspect-[3/4] w-full object-cover object-top transition-transform duration-300 hover:scale-105"
                          />
                        </Link>

                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.slug}`}
                            className="block font-[family-name:var(--font-head)] text-base font-bold text-[var(--peach-ink)] transition-colors hover:text-[var(--orange)]"
                          >
                            {item.nameBn}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--peach-muted)]">
                            <span className="border border-[var(--peach-line)] bg-[var(--peach-surface)] px-2 py-0.5 font-[family-name:var(--font-head)] font-bold text-[var(--peach-ink)]">
                              সাইজ {item.size}
                            </span>
                            <span>প্রতি পিস {formatBdtBn(item.unitPrice)}</span>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-4">
                            <div className="inline-flex items-center border border-[var(--peach-line)] bg-[var(--peach-surface)]">
                              <button
                                type="button"
                                aria-label="পরিমাণ কমান"
                                onClick={() => updateQty(item.variantId, item.qty - 1)}
                                className="grid h-8 w-8 cursor-pointer place-items-center text-[var(--peach-ink)] hover:bg-black/5"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-8 text-center font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                                {toBnDigits(item.qty)}
                              </span>
                              <button
                                type="button"
                                aria-label="পরিমাণ বাড়ান"
                                onClick={() => updateQty(item.variantId, item.qty + 1)}
                                className="grid h-8 w-8 cursor-pointer place-items-center text-[var(--peach-ink)] hover:bg-black/5"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.variantId)}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#c4201c] hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              বাদ দিন
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--peach-line)] pt-3 sm:block sm:border-0 sm:pt-0 sm:text-right">
                        <span className="text-xs text-[var(--peach-muted)] sm:hidden">মোট</span>
                        <span className="font-[family-name:var(--font-head)] text-lg font-extrabold text-[var(--peach-ink)]">
                          {formatBdtBn(item.unitPrice * item.qty)}
                        </span>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>

            {/* Obsidian Sticky Order Summary */}
            <aside className="border-t-4 border-[var(--orange)] bg-[#171311] p-6 text-white shadow-xl lg:sticky lg:top-28 md:p-7">
              <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
                Order Summary
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-head)] text-xl font-bold">
                অর্ডার সারাংশ
              </h2>

              <div className="mt-5 space-y-3 border-y border-white/15 py-4 text-sm">
                <div className="flex justify-between text-[#cfc8c3]">
                  <span>পণ্য ({toBnDigits(count)}টি)</span>
                  <span className="font-semibold text-white">{formatBdtBn(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#cfc8c3]">
                  <span>ডেলিভারি চার্জ</span>
                  <span className="text-xs text-[#ffd8b0]">পরবর্তী ধাপে হিসাব হবে</span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#d9d2cd]">সাবটোটাল (COD)</span>
                <span className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)]">
                  {formatBdtBn(subtotal)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="group mt-6 flex w-full items-center justify-center gap-2 bg-[var(--orange)] py-4 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#141414] transition-colors hover:bg-white"
              >
                <span>চেকআউটে এগিয়ে যান</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <ul className="mt-6 grid list-none gap-2.5 border-t border-white/15 pt-5 p-0 text-xs text-[#c7bfb7]">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--orange)]" />
                  কোনো অগ্রিম টাকা নয় — পণ্য হাতে পেয়ে পেমেন্ট
                </li>
                <li className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-[var(--orange)]" />
                  ঢাকায় {STORE_INFO.deliveryEtaDhakaBn} · সারা দেশে {STORE_INFO.deliveryEtaOutsideBn}
                </li>
                <li className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 shrink-0 text-[var(--orange)]" />
                  {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনে সহজ সাইজ পরিবর্তনের সুবিধা
                </li>
              </ul>
            </aside>
          </div>
        )}
      </main>
    </MotionConfig>
  );
}
