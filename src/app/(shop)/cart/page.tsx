"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <main className="mx-auto max-w-[1040px] px-[4vw] py-10">
      <h1 className="font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold">
        আপনার কার্ট ({toBnDigits(count)}টি)
      </h1>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-10 text-center">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[#b85a00]" />
          <p className="text-lg text-[var(--peach-muted)]">কার্টে এখনো কোনো পণ্য নেই।</p>
          <Link
            href="/products"
            className="mt-5 inline-block rounded-md border-b-4 border-[var(--orange)] bg-[#1c1714] px-7 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)]"
          >
            কালেকশন দেখুন
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-[1fr_340px]">
          <ul className="grid list-none gap-3.5 p-0">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="flex items-center gap-4 rounded-xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-4 shadow-xs"
              >
                <Image
                  src={item.imageUrl}
                  alt={item.nameBn}
                  width={76}
                  height={100}
                  className="h-[100px] w-[76px] flex-none rounded-md object-cover object-top"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.slug}`}
                    className="block truncate font-[family-name:var(--font-head)] text-base font-bold hover:text-[var(--orange)]"
                  >
                    {item.nameBn}
                  </Link>
                  <p className="mt-0.5 text-sm text-[var(--peach-muted)]">
                    সাইজ {item.size} · প্রতি পিস {formatBdtBn(item.unitPrice)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <div className="inline-flex items-center rounded-md border border-[#e3d9cc] bg-white">
                      <button
                        type="button"
                        aria-label="পরিমাণ কমান"
                        onClick={() => updateQty(item.variantId, item.qty - 1)}
                        className="grid h-8 w-8 cursor-pointer place-items-center hover:bg-black/5"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="px-3 text-sm font-bold">{toBnDigits(item.qty)}</span>
                      <button
                        type="button"
                        aria-label="পরিমাণ বাড়ান"
                        onClick={() => updateQty(item.variantId, item.qty + 1)}
                        className="grid h-8 w-8 cursor-pointer place-items-center hover:bg-black/5"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-[#c4201c] hover:underline"
                    >
                      <Trash2 className="h-4 w-4" />
                      মুছুন
                    </button>
                  </div>
                </div>
                <div className="font-[family-name:var(--font-head)] text-lg font-bold">
                  {formatBdtBn(item.unitPrice * item.qty)}
                </div>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs">
            <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">অর্ডার সারাংশ</h2>
            <div className="mt-4 flex justify-between border-b border-[#e3d9cc] pb-3 text-base">
              <span>সাবটোটাল ({toBnDigits(count)}টি)</span>
              <span className="font-[family-name:var(--font-head)] font-bold">
                {formatBdtBn(subtotal)}
              </span>
            </div>
            <p className="mt-3 text-sm text-[var(--peach-muted)]">
              ডেলিভারি চার্জ ও পূর্ণ ঠিকানা পরবর্তী ধাপে যোগ হবে। কোনো অগ্রিম টাকা লাগবে না।
            </p>
            <Link
              href="/checkout"
              className="mt-5 block rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] py-3.5 text-center font-[family-name:var(--font-head)] text-base font-bold text-white transition-colors hover:bg-[var(--red)]"
            >
              চেকআউট সম্পন্ন করুন →
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
