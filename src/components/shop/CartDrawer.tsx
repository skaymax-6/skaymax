"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return isDesktop;
}

export function CartDrawer() {
  const open = useCartStore((s) => s.isDrawerOpen);
  const onClose = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const isDesktop = useIsDesktop();

  const [mounted, setMounted] = useState(false);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const panelMotion = isDesktop
    ? {
        initial: { x: "100%" },
        animate: { x: 0 },
        exit: { x: "100%" },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
      };

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-[80]"
            role="dialog"
            aria-modal="true"
            aria-label="আপনার কার্ট"
          >
            <motion.button
              type="button"
              aria-label="কার্ট বন্ধ করুন"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 cursor-pointer bg-[#14110e]/55 backdrop-blur-[2px]"
            />

            <motion.aside
              {...panelMotion}
              transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-0 z-10 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-[1.35rem] bg-[var(--peach-bg)] text-[var(--peach-ink)] shadow-[0_-20px_50px_-24px_rgba(20,14,10,0.5)] md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-full md:max-w-[420px] md:rounded-none md:shadow-[-24px_0_48px_-28px_rgba(20,14,10,0.45)]"
            >
              {/* Mobile drag handle */}
              <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden">
                <span className="h-1.5 w-11 rounded-full bg-[#d4c7b8]" aria-hidden />
              </div>

              <div className="flex shrink-0 items-center justify-between border-b border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#161412] text-[var(--orange)]">
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.16em] text-[#b85a00] uppercase">
                      Shopping Bag
                    </p>
                    <h2 className="truncate font-[family-name:var(--font-head)] text-lg font-bold leading-tight">
                      আপনার কার্ট
                      <span className="ml-1.5 text-[var(--peach-muted)]">
                        ({toBnDigits(count)})
                      </span>
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="বন্ধ করুন"
                  className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-white/80 transition-colors hover:border-[var(--orange)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
                {items.length === 0 ? (
                  <div className="flex min-h-[240px] flex-col items-center justify-center px-4 text-center">
                    <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-[var(--orange)]/12 text-[#b85a00]">
                      <ShoppingBag className="h-7 w-7" />
                    </div>
                    <h3 className="font-[family-name:var(--font-head)] text-xl font-bold">
                      কার্ট এখন খালি
                    </h3>
                    <p className="mt-2 max-w-[32ch] text-sm leading-relaxed text-[var(--peach-muted)]">
                      প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব থেকে পছন্দ করে ব্যাগে যোগ করুন।
                    </p>
                    <Link
                      href="/products"
                      onClick={onClose}
                      className="mt-6 inline-flex items-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
                    >
                      কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <ul className="grid list-none gap-3 p-0">
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.li
                          key={item.variantId}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8, height: 0, marginBottom: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="overflow-hidden rounded-2xl border border-[var(--peach-line)] bg-[var(--peach-surface)] p-3 shadow-[0_8px_24px_-18px_rgba(80,50,20,0.35)]"
                        >
                          <div className="flex gap-3.5">
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={onClose}
                              className="relative h-[92px] w-[70px] shrink-0 overflow-hidden rounded-xl bg-[#efe8de] ring-1 ring-[var(--peach-line)]"
                            >
                              <Image
                                src={item.imageUrl}
                                alt={item.nameBn}
                                fill
                                sizes="70px"
                                className="object-cover object-top"
                              />
                            </Link>

                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <Link
                                    href={`/products/${item.slug}`}
                                    onClick={onClose}
                                    className="block truncate font-[family-name:var(--font-head)] text-[15px] font-bold leading-snug text-[var(--peach-ink)] hover:text-[var(--orange)]"
                                  >
                                    {item.nameBn}
                                  </Link>
                                  <p className="mt-1 text-[12px] text-[var(--peach-muted)]">
                                    সাইজ{" "}
                                    <span className="font-semibold text-[var(--peach-ink)]">
                                      {item.size}
                                    </span>
                                    <span className="mx-1.5 text-[var(--peach-line)]">·</span>
                                    {formatBdtBn(item.unitPrice)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  aria-label="মুছুন"
                                  onClick={() => removeItem(item.variantId)}
                                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-[#c4201c] transition-colors hover:bg-[#c4201c]/10"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                                <div className="inline-flex items-center overflow-hidden rounded-full border border-[var(--peach-line)] bg-[var(--peach-bg)]">
                                  <button
                                    type="button"
                                    aria-label="পরিমাণ কমান"
                                    onClick={() => updateQty(item.variantId, item.qty - 1)}
                                    className="grid h-8 w-8 cursor-pointer place-items-center transition-colors hover:bg-black/8"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-[1.75rem] text-center text-sm font-bold tabular-nums">
                                    {toBnDigits(item.qty)}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label="পরিমাণ বাড়ান"
                                    onClick={() => updateQty(item.variantId, item.qty + 1)}
                                    className="grid h-8 w-8 cursor-pointer place-items-center transition-colors hover:bg-black/8"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <span className="font-[family-name:var(--font-head)] text-[15px] font-bold tabular-nums">
                                  {formatBdtBn(item.unitPrice * item.qty)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </div>

              {items.length > 0 && (
                <div className="shrink-0 border-t border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--peach-muted)]">
                      সাবটোটাল
                    </span>
                    <span className="font-[family-name:var(--font-head)] text-2xl font-bold tabular-nums text-[var(--orange)]">
                      {formatBdtBn(subtotal)}
                    </span>
                  </div>
                  <p className="mb-3 text-[12px] leading-relaxed text-[#6b6158]">
                    একই অর্ডারে একাধিক পোশাক একসাথে পাবেন · ক্যাশ অন ডেলিভারি (COD)
                  </p>

                  <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[var(--peach-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 text-[#b85a00]" />
                      সারা দেশে ডেলিভারি
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#15803d]" />
                      নিরাপদ COD
                    </span>
                  </div>

                  <div className="grid gap-2.5">
                    <Link
                      href="/checkout"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-white transition-colors hover:bg-[var(--red)]"
                    >
                      চেকআউট করুন
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/cart"
                      onClick={onClose}
                      className="rounded-xl border border-[var(--peach-ink)]/25 bg-white/80 py-3 text-center font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)] hover:text-[var(--orange)]"
                    >
                      কার্ট পেজ দেখুন
                    </Link>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body
  );
}
