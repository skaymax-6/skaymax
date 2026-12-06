"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  X,
} from "lucide-react";
import { authClient } from "@/features/auth/client";
import type { AuthenticatedActor } from "@/features/auth/server";

interface AdminShellProps {
  actor: AuthenticatedActor;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { href: "/admin/orders", label: "অর্ডার সমূহ", icon: ShoppingCart },
  { href: "/admin/products", label: "পণ্য ও স্টক", icon: Package },
  { href: "/admin/customers", label: "ক্রেতা ও ওয়েটলিস্ট", icon: Users },
  { href: "/admin/content", label: "ওয়েবসাইট কনটেন্ট", icon: FileText },
  { href: "/admin/settings", label: "সাইট ও নিরাপত্তা", icon: Settings },
] as const;

export function AdminShell({ actor, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/admin");
    router.refresh();
  }

  const activeNav =
    NAV_ITEMS.find((item) =>
      item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  const renderSidebarBody = (isCompact: boolean, onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#161412] text-[#f5f2ed]">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link
          href="/admin"
          onClick={onNavigate}
          className={`flex min-w-0 items-center gap-2.5 ${isCompact ? "mx-auto" : ""}`}
        >
          {isCompact ? (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--orange)] font-[family-name:var(--font-head)] text-base font-black text-[#141414]">
              S
            </span>
          ) : (
            <>
              <Image
                src="/images/logo/skaymax-dark.webp"
                alt="SkayMax Admin"
                width={132}
                height={38}
                className="h-8 w-auto"
              />
              <span className="rounded bg-[var(--orange)] px-2 py-0.5 font-[family-name:var(--font-head)] text-[10px] font-black tracking-wider text-[#141414] uppercase">
                {actor.role}
              </span>
            </>
          )}
        </Link>

        {/* Close on Mobile Drawer */}
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="মেনু বন্ধ করুন"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-[#cfc8c3] hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Main Nav Links */}
      <nav aria-label="অ্যাডমিন নেভিগেশন" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
        {!isCompact && (
          <p className="mb-2 px-3 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#9e958d] uppercase">
            কন্ট্রোল মেনু
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={isCompact ? item.label : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 font-[family-name:var(--font-head)] text-sm font-semibold transition-all ${
                isCompact ? "justify-center" : ""
              } ${
                active
                  ? "bg-[var(--orange)] text-[#141414] shadow-sm"
                  : "text-[#cfc8c3] hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  active ? "text-[#141414]" : "text-[var(--orange)] group-hover:text-white"
                }`}
              />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}

        {/* Storefront Shortcuts */}
        <div className="mt-6 border-t border-white/10 pt-5">
          {!isCompact && (
            <p className="mb-2 px-3 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#9e958d] uppercase">
              ওয়েবসাইট শর্টকাট
            </p>
          )}
          <Link
            href="/"
            target="_blank"
            title={isCompact ? "দোকান প্রিভিউ" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
              isCompact ? "justify-center" : "justify-between"
            }`}
          >
            <span className="flex items-center gap-3">
              <Store className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
              {!isCompact && <span>লাইভ স্টোর দেখুন</span>}
            </span>
            {!isCompact && <ExternalLink className="h-3.5 w-3.5 text-[#9e958d]" />}
          </Link>
          <Link
            href="/products"
            target="_blank"
            title={isCompact ? "পাবলিক ক্যাটালগ" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
              isCompact ? "justify-center" : "justify-between"
            }`}
          >
            <span className="flex items-center gap-3">
              <Package className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
              {!isCompact && <span>ক্যাটালগ পেজ</span>}
            </span>
            {!isCompact && <ExternalLink className="h-3.5 w-3.5 text-[#9e958d]" />}
          </Link>
        </div>
      </nav>

      {/* Bottom Actor Profile & Logout */}
      <div className="border-t border-white/10 p-3">
        {!isCompact && (
          <div className="mb-2.5 rounded-xl bg-white/6 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate font-[family-name:var(--font-head)] text-xs font-bold text-white">
                {actor.name ?? actor.email ?? actor.phone}
              </p>
              {actor.twoFactorEnabled && (
                <span
                  title="2FA Active"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#15803d]/25 px-2 py-0.5 text-[10px] font-bold text-[#86efac]"
                >
                  <ShieldCheck className="h-3 w-3" />
                  2FA
                </span>
              )}
            </div>
            {actor.email && (
              <p className="mt-0.5 truncate text-[11px] text-[#a69d95]">{actor.email}</p>
            )}
          </div>
        )}

        <div className={`flex items-center gap-2 ${isCompact ? "flex-col" : ""}`}>
          <button
            type="button"
            onClick={handleSignOut}
            title="লগআউট"
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f87171]/30 bg-[#f87171]/10 px-3 py-2 text-xs font-bold text-[#fca5a5] transition-colors hover:bg-[#c4201c] hover:text-white ${
              isCompact ? "w-full" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>লগআউট</span>}
          </button>

          {!onNavigate && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
              title={collapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
              className="hidden h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/15 bg-white/5 text-[#cfc8c3] transition-colors hover:bg-white/15 hover:text-white lg:grid"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f4f2ee] text-[#141414]">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-white/10 transition-[width] duration-200 lg:block ${
          collapsed ? "w-[80px]" : "w-[264px]"
        }`}
      >
        {renderSidebarBody(collapsed)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] shadow-2xl">
            {renderSidebarBody(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex min-h-screen flex-col transition-[padding-left] duration-200 ${
          collapsed ? "lg:pl-[80px]" : "lg:pl-[264px]"
        }`}
      >
        {/* Top Utility Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e2dcd4] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="অ্যাডমিন মেনু খুলুন"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#dcd4ca] bg-[#faf7f3] text-[#141414] hover:border-[var(--orange)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.18em] text-[#9c4c00] uppercase">
                SkayMax Command Center
              </p>
              <p className="truncate font-[family-name:var(--font-head)] text-sm font-bold text-[#141414] sm:text-base">
                {activeNav.label}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/admin/orders"
              className="hidden rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)] sm:inline-flex"
            >
              অর্ডার দেখুন
            </Link>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#161412] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--orange)] hover:text-[#141414]"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">দোকান</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
