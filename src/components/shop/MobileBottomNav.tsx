"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Grid2X2, Home, PackageSearch, ShoppingBag, User } from "lucide-react";
import { useCartStore } from "@/features/cart/store";
import { toBnDigits } from "@/lib/money";
import { CartDrawer } from "./CartDrawer";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
  const [cartOpen, setCartOpen] = useState(false);

  const tabs = [
    {
      href: "/",
      label: "হোম",
      icon: Home,
      active: pathname === "/",
    },
    {
      href: "/products",
      label: "কালেকশন",
      icon: Grid2X2,
      active: pathname.startsWith("/products"),
    },
    {
      href: "/track",
      label: "ট্র্যাক",
      icon: PackageSearch,
      active: pathname.startsWith("/track"),
    },
    {
      href: "/account",
      label: "অ্যাকাউন্ট",
      icon: User,
      active: pathname.startsWith("/account"),
    },
  ] as const;

  return (
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="মোবাইল ন্যাভিগেশন"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--peach-line)] bg-[var(--peach-surface)]/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-lg md:hidden"
      >
        <div className="grid h-[62px] grid-cols-5 items-center">
          {tabs.slice(0, 2).map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none font-semibold transition-colors active:scale-95 ${
                  tab.active ? "text-[var(--orange)]" : "text-[var(--peach-muted)]"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center">
                  <Icon className="h-5 w-5" />
                </span>
                <span>{tab.label}</span>
                {tab.active && (
                  <motion.span
                    layoutId="skx-mob-dot"
                    className="absolute top-0 h-[2.5px] w-8 bg-[var(--orange)]"
                  />
                )}
              </Link>
            );
          })}

          {/* Center Bag / Cart Drawer Trigger */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="মোবাইল কার্ট"
            className="relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 text-[11px] leading-none font-semibold text-[var(--peach-ink)] active:scale-95"
          >
            <span className="relative grid h-7 w-7 place-items-center rounded-full bg-[#161412] text-white shadow-sm">
              <ShoppingBag className="h-3.5 w-3.5 text-[var(--orange)]" />
              {totalQty > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] rounded-full bg-[var(--red)] px-1 text-center font-[family-name:var(--font-head)] text-[9.5px] leading-[16px] font-bold text-white">
                  {toBnDigits(totalQty)}
                </span>
              )}
            </span>
            <span>ব্যাগ</span>
          </button>

          {tabs.slice(2).map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none font-semibold transition-colors active:scale-95 ${
                  tab.active ? "text-[var(--orange)]" : "text-[var(--peach-muted)]"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center">
                  <Icon className="h-5 w-5" />
                </span>
                <span>{tab.label}</span>
                {tab.active && (
                  <motion.span
                    layoutId="skx-mob-dot"
                    className="absolute top-0 h-[2.5px] w-8 bg-[var(--orange)]"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </MotionConfig>
  );
}
