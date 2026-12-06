"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from "motion/react";
import { Phone, Search, ShoppingBag, User } from "lucide-react";
import { STORE_INFO } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { StorefrontCmsConfig } from "@/features/cms/schema";
import { CartDrawer } from "./CartDrawer";
import { ThemeToggle } from "./ThemeToggle";

interface ShopHeaderProps {
  cms?: StorefrontCmsConfig;
}

function ShopDesktopNavLinks({ activePathname }: { activePathname: string | null }) {
  const links = [
    { href: "/#collection", label: "Collection", active: activePathname === "/" },
    {
      href: "/new-arrivals",
      label: "New Arrivals",
      active: Boolean(activePathname?.startsWith("/new-arrivals")),
      dot: true,
    },
    { href: "/products?category=panjabi", label: "All Panjabi", active: activePathname === "/products" },
    { href: "/products?category=emirati-thobe", label: "Emirati Thobe", active: false },
    {
      href: "/about",
      label: "About Us",
      active: Boolean(activePathname?.startsWith("/about")),
    },
    {
      href: "/contact",
      label: "Contact",
      active: Boolean(activePathname?.startsWith("/contact")),
    },
  ];

  return (
    <nav
      aria-label="Main menu"
      className="mx-auto hidden max-w-[1280px] items-center justify-center gap-9 border-t border-[var(--peach-line)] px-4 py-3 whitespace-nowrap sm:px-6 md:flex lg:px-8"
    >
      {links.map((navItem) => (
        <Link
          key={navItem.href}
          href={navItem.href}
          className={`group relative inline-flex items-center gap-1.5 py-1 font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.14em] uppercase transition-colors ${
            navItem.active
              ? "text-[var(--orange)]"
              : "text-[var(--peach-ink)] hover:text-[var(--orange)]"
          }`}
        >
          <span>{navItem.label}</span>
          {navItem.dot && (
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" aria-hidden="true" />
          )}
          {navItem.active ? (
            <motion.span
              layoutId="skx-nav-underline"
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              className="absolute right-0 -bottom-0.5 left-0 h-[2px] bg-[var(--orange)]"
            />
          ) : (
            <span className="absolute right-0 -bottom-0.5 left-0 h-[2px] origin-left scale-x-0 bg-[var(--orange)] transition-transform duration-300 ease-out group-hover:scale-x-100" />
          )}
        </Link>
      ))}
    </nav>
  );
}

function ShopDesktopNavWithPathname() {
  const pathname = usePathname();
  return <ShopDesktopNavLinks activePathname={pathname} />;
}

export function ShopHeader({ cms }: ShopHeaderProps) {
  const topAnnouncementText = cms?.topAnnouncementText ?? "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি";
  const sizeExchangeDays = cms?.sizeExchangeDays ?? STORE_INFO.sizeExchangeDays;
  const phoneDisplay = cms?.phoneDisplay ?? STORE_INFO.phoneDisplay;
  const whatsappNumber = cms?.whatsappNumber ?? STORE_INFO.whatsappNumber;
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const lastAddedAt = useCartStore((s) => s.lastAddedAt);

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CatalogProductDto[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [accOpen, setAccOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (accRef.current && !accRef.current.contains(e.target as Node)) {
        setAccOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setAccOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ limit: "8" });
        if (query.trim()) params.set("q", query.trim());
        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { items?: CatalogProductDto[] };
          setResults(data.items ?? []);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setSearching(false);
      }
    }, 150);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, searchOpen]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchOpen(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--peach-line)] bg-[var(--peach-surface)]/95 text-[var(--peach-ink)] backdrop-blur-md">
      {/* Top Promo Announcement Bar */}
      <div className="bg-[#161616] py-1.5 text-center text-xs font-medium text-[#f2f2f0]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" aria-hidden="true" />
            {topAnnouncementText}
          </span>
          <span className="hidden text-white/35 sm:inline">|</span>
          <span className="hidden sm:inline">{toBnDigits(sizeExchangeDays)} দিনে সহজ সাইজ বদল</span>
          <span className="hidden text-white/35 md:inline">|</span>
          <Link href="/track" className="font-semibold text-[var(--orange)] hover:underline">
            অর্ডার ট্র্যাক করুন →
          </Link>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1280px] grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 px-4 pt-2.5 pb-3 sm:px-6 md:grid-cols-[auto_minmax(260px,1fr)_auto] md:gap-8 md:py-3 lg:px-8">
        <Link href="/" aria-label="SkayMax home" className="order-1 justify-self-start">
          <Image
            src="/images/logo/skaymax-light.webp"
            alt="SkayMax"
            width={202}
            height={60}
            priority
            className="h-[46px] w-auto md:h-[56px] [html[data-theme='dark']_&]:hidden"
          />
          <Image
            src="/images/logo/skaymax-dark.webp"
            alt="SkayMax"
            width={202}
            height={60}
            priority
            className="hidden h-[46px] w-auto md:h-[56px] [html[data-theme='dark']_&]:block"
          />
        </Link>

        <div ref={searchRef} className="relative order-3 col-span-2 w-full md:order-2 md:col-span-1 md:max-w-[480px] md:justify-self-center">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="খুঁজুন (যেমন: গ্রে, কালো, thobe, green)"
              aria-label="পাঞ্জাবি ও থোব খুঁজুন"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-[#e3d9cc] bg-[#faf7f3] pr-12 pl-4 text-[15px] text-[#1c1714] placeholder:font-medium placeholder:text-[#6b6b6b] focus-visible:outline-2 focus-visible:outline-[var(--orange)] md:h-12"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute top-1 right-1 grid h-9 w-9 place-items-center rounded-md text-[#1c1714] transition-colors hover:bg-black/5 md:top-1.5 md:right-1.5"
            >
              <Search className="h-5 w-5" />
            </button>
          </form>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="absolute top-[calc(100%+8px)] left-0 z-50 max-h-[62vh] w-full overflow-auto rounded-xl border border-[#cfc6bf] bg-[#f7f3ef] p-1.5 text-[#1c1917] shadow-xl"
              >
                {searching && results.length === 0 ? (
                  <p className="p-3 text-sm text-[#5b534e]">খোঁজা হচ্ছে...</p>
                ) : results.length === 0 ? (
                  <p className="p-3 text-sm text-[#5b534e]">
                    কিছু পাওয়া যায়নি। অন্য নাম বা রং লিখে দেখুন।
                  </p>
                ) : (
                  results.map((item) => (
                    <Link
                      key={item.id}
                      href={`/products/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-[#e8e1db]"
                    >
                      <Image
                        src={item.cardImageUrl}
                        alt={item.nameBn}
                        width={44}
                        height={58}
                        className="h-[58px] w-[44px] flex-none rounded object-cover object-top"
                      />
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate font-[family-name:var(--font-head)] text-[15px] text-[#1c1917]">
                          {item.nameBn}
                        </strong>
                        <small className="block truncate text-[13px] text-[#5b534e]">
                          {formatBdtBn(item.price)} · {item.descriptionBn}
                        </small>
                      </span>
                    </Link>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="order-2 flex items-center gap-2 justify-self-end sm:gap-3.5 md:order-3 md:gap-5">
          <ThemeToggle />
          <a
            href={`tel:+${whatsappNumber}`}
            className="flex items-center gap-2 text-[var(--peach-ink)] transition-opacity hover:opacity-80"
          >
            <span className="grid h-9 w-9 place-items-center text-[#b8651b]">
              <Phone className="h-[22px] w-[22px]" />
            </span>
            <span className="hidden leading-tight sm:grid">
              <b className="font-[family-name:var(--font-head)] text-[15px] font-bold">
                {phoneDisplay}
              </b>
              <small className="hidden text-xs font-medium text-[#b8651b] lg:block">
                Hotline
              </small>
            </span>
          </a>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Cart"
            className="relative flex cursor-pointer items-center gap-2 text-left text-[var(--peach-ink)] transition-opacity hover:opacity-80"
          >
            <span
              key={lastAddedAt}
              className={`relative grid h-9 w-9 place-items-center text-[#b8651b] ${
                lastAddedAt > 0 ? "skx-cart-bump" : ""
              }`}
            >
              <ShoppingBag className="h-[22px] w-[22px]" />
              <span className="absolute -top-0.5 -right-1 min-w-[19px] rounded-full bg-[var(--red)] px-1 text-center font-[family-name:var(--font-head)] text-[11px] leading-[19px] font-bold text-white">
                {totalQty}
              </span>
            </span>
            <span className="hidden leading-tight sm:grid">
              <b className="font-[family-name:var(--font-head)] text-[15px] font-bold">
                CART
              </b>
              <small className="hidden text-xs font-medium text-[#b8651b] lg:block">
                {totalQty > 0 ? `${totalQty} টি পণ্য` : "View your cart"}
              </small>
            </span>
          </button>

          <div ref={accRef} className="relative">
            <button
              type="button"
              onClick={() => setAccOpen((v) => !v)}
              aria-expanded={accOpen}
              aria-haspopup="true"
              className="flex cursor-pointer items-center gap-2 text-left text-[var(--peach-ink)] transition-opacity hover:opacity-80"
            >
              <span className="grid h-9 w-9 place-items-center text-[#b8651b]">
                <User className="h-[22px] w-[22px]" />
              </span>
              <span className="hidden leading-tight sm:grid">
                <b className="font-[family-name:var(--font-head)] text-[15px] font-bold">
                  ACCOUNT
                </b>
                <small className="hidden text-xs font-medium text-[#b8651b] lg:block">
                  Track &amp; Support
                </small>
              </span>
            </button>

            <AnimatePresence>
              {accOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="absolute top-[calc(100%+10px)] right-0 z-50 min-w-[210px] rounded-xl border border-[#cfc6bf] bg-[#f7f3ef] p-1.5 text-[#1c1917] shadow-xl"
                >
                  <Link
                    href="/products"
                    onClick={() => setAccOpen(false)}
                    className="block rounded-md px-3.5 py-2.5 text-[15px] hover:bg-[#e8e1db]"
                  >
                    সব পাঞ্জাবি ও থোব
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setAccOpen(false)}
                    className="block rounded-md px-3.5 py-2.5 text-[15px] hover:bg-[#e8e1db]"
                  >
                    My Account
                  </Link>
                  <Link
                    href="/track"
                    onClick={() => setAccOpen(false)}
                    className="block rounded-md px-3.5 py-2.5 text-[15px] hover:bg-[#e8e1db]"
                  >
                    Track Order (অর্ডার ট্র্যাক)
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setAccOpen(false)}
                    className="block rounded-md px-3.5 py-2.5 text-[15px] hover:bg-[#e8e1db]"
                  >
                    চেকআউট
                  </Link>
                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setAccOpen(false)}
                    className="block rounded-md px-3.5 py-2.5 text-[15px] hover:bg-[#e8e1db]"
                  >
                    WhatsApp Support
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <Suspense fallback={<ShopDesktopNavLinks activePathname={null} />}>
        <ShopDesktopNavWithPathname />
      </Suspense>
      <MotionConfig reducedMotion="user">
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, originX: 0 }}
          className="h-[2.5px] w-full bg-gradient-to-r from-[var(--orange)] via-[#ffb258] to-[var(--red)]"
        />
      </MotionConfig>
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
}
