"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="আপনার কার্ট">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-full max-w-[430px] flex-col bg-[var(--peach-bg)] text-[var(--peach-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="h-5 w-5 text-[var(--orange)]" />
                  <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                    আপনার কার্ট ({toBnDigits(count)})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="বন্ধ করুন"
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-black/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {items.length === 0 ? (
                  <div className="mt-14 text-center">
                    <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-[var(--orange)]/12 text-[var(--orange)]">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                    <p className="text-base font-medium text-[var(--peach-muted)]">আপনার কার্ট এখন খালি।</p>
                    <Link
                      href="/products"
                      onClick={onClose}
                      className="mt-5 inline-block border-b-4 border-[var(--orange)] bg-[#161412] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white"
                    >
                      পাঞ্জাবি ও থোব দেখুন
                    </Link>
                  </div>
                ) : (
                  <ul className="grid list-none gap-3 p-0">
                    <AnimatePresence initial={false}>
                      {items.map((item) => (
                        <motion.li
                          key={item.variantId}
                          layout
                          initial={{ opacity: 0, x: 18 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 24, height: 0, marginBottom: 0 }}
                          transition={{ duration: 0.22, ease: "easeOut" }}
                          className="flex gap-3.5 overflow-hidden border border-[var(--peach-line)] bg-[var(--peach-surface)] p-3"
                        >
                          <Image
                            src={item.imageUrl}
                            alt={item.nameBn}
                            width={68}
                            height={90}
                            className="aspect-[3/4] w-[68px] flex-none object-cover object-top"
                          />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={onClose}
                              className="block truncate font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] hover:text-[var(--orange)]"
                            >
                              {item.nameBn}
                            </Link>
                            <p className="mt-0.5 text-xs text-[var(--peach-muted)]">
                              সাইজ {item.size} · {formatBdtBn(item.unitPrice)}
                            </p>

                            <div className="mt-3 flex items-center justify-between">
                              <div className="inline-flex items-center border border-[var(--peach-line)] bg-[var(--peach-bg)]">
                                <button
                                  type="button"
                                  aria-label="পরিমাণ কমান"
                                  onClick={() => updateQty(item.variantId, item.qty - 1)}
                                  className="grid h-7 w-7 cursor-pointer place-items-center hover:bg-black/10"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="px-2.5 text-sm font-bold">
                                  {toBnDigits(item.qty)}
                                </span>
                                <button
                                  type="button"
                                  aria-label="পরিমাণ বাড়ান"
                                  onClick={() => updateQty(item.variantId, item.qty + 1)}
                                  className="grid h-7 w-7 cursor-pointer place-items-center hover:bg-black/10"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="font-[family-name:var(--font-head)] text-sm font-bold">
                                  {formatBdtBn(item.unitPrice * item.qty)}
                                </span>
                                <button
                                  type="button"
                                  aria-label="মুছুন"
                                  onClick={() => removeItem(item.variantId)}
                                  className="cursor-pointer p-1 text-[#c4201c] hover:opacity-75"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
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
                <div className="border-t border-[var(--peach-line)] bg-[var(--peach-surface)] p-5">
                  <div className="mb-2 flex items-center justify-between text-base font-bold">
                    <span>সাবটোটাল</span>
                    <span className="font-[family-name:var(--font-head)] text-xl text-[var(--orange)]">
                      {formatBdtBn(subtotal)}
                    </span>
                  </div>
                  <p className="mb-4 text-xs text-[var(--peach-muted)]">
                    একই অর্ডারে একাধিক পোশাক একসাথে ডেলিভারি পাবেন · ক্যাশ অন ডেলিভারি (COD)
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href="/cart"
                      onClick={onClose}
                      className="border border-[var(--peach-ink)] py-3 text-center font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
                    >
                      কার্ট দেখুন
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={onClose}
                      className="flex items-center justify-center gap-1.5 border-b-4 border-[var(--orange)] bg-[#161412] py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
                    >
                      <span>চেকআউট</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
