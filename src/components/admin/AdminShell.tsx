"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  FileText,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Truck,
  Users,
  X,
} from "lucide-react";
import { authClient } from "@/features/auth/client";
import type { AuthenticatedActor } from "@/features/auth/server";

interface AdminShellProps {
  actor: AuthenticatedActor;
  children: React.ReactNode;
}

interface NavEntry {
  href: string;
  label: string;
  matchPath: string;
  icon: React.ComponentType<{ className?: string }>;
}

const OVERVIEW_NAV: NavEntry[] = [
  { href: "/admin", label: "Dashboard", matchPath: "/admin", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", matchPath: "/admin/orders", icon: ShoppingCart },
  { href: "/admin/customers", label: "Customers & Alerts", matchPath: "/admin/customers", icon: Users },
];

const CATALOG_NAV: NavEntry[] = [
  { href: "/admin/products", label: "All Products", matchPath: "/admin/products", icon: Package },
  { href: "/admin/collections", label: "Shop Collections", matchPath: "/admin/collections", icon: FolderKanban },
  { href: "/admin/new-arrivals", label: "New Arrivals", matchPath: "/admin/new-arrivals", icon: Sparkles },
  { href: "/admin/panjabi", label: "Signature Panjabi", matchPath: "/admin/panjabi", icon: Layers },
  { href: "/admin/emirati-thobe", label: "Emirati Thobe", matchPath: "/admin/emirati-thobe", icon: Crown },
  { href: "/admin/hero-featured", label: "Hero & Featured", matchPath: "/admin/hero-featured", icon: Star },
  { href: "/admin/low-stock", label: "Low Stock / OOS", matchPath: "/admin/low-stock", icon: AlertTriangle },
];

const SYSTEM_NAV: NavEntry[] = [
  { href: "/admin/landing-pages", label: "Landing Pages", matchPath: "/admin/landing-pages", icon: LayoutTemplate },
  { href: "/admin/delivery", label: "Delivery Charges", matchPath: "/admin/delivery", icon: Truck },
  { href: "/admin/content", label: "Website Content (CMS)", matchPath: "/admin/content", icon: FileText },
  { href: "/admin/settings", label: "Settings & R2 CDN", matchPath: "/admin/settings", icon: Settings },
];

const ALL_NAV_ENTRIES = [...OVERVIEW_NAV, ...CATALOG_NAV, ...SYSTEM_NAV];

function isNavEntryActive(entry: NavEntry, pathname: string): boolean {
  if (entry.matchPath === "/admin") {
    return pathname === "/admin";
  }
  return pathname.startsWith(entry.matchPath);
}

function SidebarNavGroups({
  isCompact,
  onNavigate,
  pathname,
  customCollections,
}: {
  isCompact: boolean;
  onNavigate?: () => void;
  pathname: string;
  customCollections: { id: string; name: string; slug: string; status: string }[];
}) {
  const renderGroup = (heading: string, items: NavEntry[]) => (
    <div className="space-y-1">
      {!isCompact && (
        <p className="mb-1.5 px-3 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#9e958d] uppercase">
          {heading}
        </p>
      )}
      {items.map((item) => {
        const active = isNavEntryActive(item, pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCompact ? item.label : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2 font-[family-name:var(--font-head)] text-[13px] font-semibold transition-all ${
              isCompact ? "justify-center" : ""
            } ${
              active
                ? "bg-gradient-to-r from-[var(--orange)] to-[#f59338] text-[#141414] shadow-[0_6px_16px_rgba(232,114,26,0.28)]"
                : "text-[#cfc8c3] hover:bg-white/8 hover:text-white"
            }`}
          >
            <Icon
              className={`h-[17px] w-[17px] shrink-0 ${
                active ? "text-[#141414]" : "text-[var(--orange)] group-hover:text-white"
              }`}
            />
            {!isCompact && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </div>
  );

  return (
    <nav aria-label="Admin Navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {renderGroup("Command Center", OVERVIEW_NAV)}
      {renderGroup("Catalog & Placements", CATALOG_NAV)}

      {customCollections.length > 0 && (
        <div className="space-y-1">
          {!isCompact && (
            <p className="mb-1.5 px-3 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#9e958d] uppercase">
              Your Collections
            </p>
          )}
          {customCollections.map((c) => {
            const href = `/admin/collections?edit=${c.id}`;
            const active = pathname.startsWith("/admin/collections");
            return (
              <Link
                key={c.id}
                href={href}
                onClick={onNavigate}
                title={isCompact ? c.name : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2 font-[family-name:var(--font-head)] text-[13px] font-semibold transition-all ${
                  isCompact ? "justify-center" : ""
                } ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-[#cfc8c3] hover:bg-white/8 hover:text-white"
                }`}
              >
                <Layers
                  className={`h-[17px] w-[17px] shrink-0 ${
                    c.status === "published" ? "text-[var(--orange)]" : "text-[#9e958d]"
                  }`}
                />
                {!isCompact && (
                  <span className="truncate">
                    {c.name}
                    {c.status !== "published" ? (
                      <span className="ml-1 text-[10px] text-[#9e958d]">draft</span>
                    ) : null}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {renderGroup("Storefront & System", SYSTEM_NAV)}

      {/* Storefront Quick Links */}
      <div className="border-t border-white/10 pt-4">
        {!isCompact && (
          <p className="mb-1.5 px-3 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[#9e958d] uppercase">
            Live Storefront
          </p>
        )}
        <Link
          href="/"
          target="_blank"
          title={isCompact ? "Live Storefront" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          <span className="flex items-center gap-3">
            <Store className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
            {!isCompact && <span>Storefront Home</span>}
          </span>
          {!isCompact && <ExternalLink className="h-3.5 w-3.5 text-[#9e958d]" />}
        </Link>
        <Link
          href="/products"
          target="_blank"
          title={isCompact ? "Public Catalog" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          <span className="flex items-center gap-3">
            <Package className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
            {!isCompact && <span>Public Catalog</span>}
          </span>
          {!isCompact && <ExternalLink className="h-3.5 w-3.5 text-[#9e958d]" />}
        </Link>
        <Link
          href="/new-arrivals"
          target="_blank"
          title={isCompact ? "New Arrivals Page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          <span className="flex items-center gap-3">
            <Sparkles className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
            {!isCompact && <span>New Arrivals Page</span>}
          </span>
          {!isCompact && <ExternalLink className="h-3.5 w-3.5 text-[#9e958d]" />}
        </Link>
        {customCollections
          .filter((c) => c.status === "published")
          .slice(0, 6)
          .map((c) => (
            <Link
              key={`live-${c.id}`}
              href={`/c/${c.slug}`}
              target="_blank"
              title={isCompact ? c.name : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#cfc8c3] transition-colors hover:bg-white/8 hover:text-white ${
                isCompact ? "justify-center" : "justify-between"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Layers className="h-4 w-4 shrink-0 text-[#b8b0a7]" />
                {!isCompact && <span className="truncate">{c.name}</span>}
              </span>
              {!isCompact && <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9e958d]" />}
            </Link>
          ))}
      </div>
    </nav>
  );
}

export function AdminShell({ actor, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customCollections, setCustomCollections] = useState<
    { id: string; name: string; slug: string; status: string }[]
  >([]);
  const activeEntry =
    ALL_NAV_ENTRIES.find((item) => isNavEntryActive(item, pathname)) ?? OVERVIEW_NAV[0];

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/collections")
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          collections?: { id: string; name: string; nameBn?: string; slug: string; status: string }[];
        };
        if (!alive) return;
        setCustomCollections(
          (data.collections ?? []).map((c) => ({
            id: c.id,
            name: c.nameBn || c.name,
            slug: c.slug,
            status: c.status,
          }))
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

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
            aria-label="Close navigation menu"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-[#cfc8c3] hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <SidebarNavGroups
        isCompact={isCompact}
        onNavigate={onNavigate}
        pathname={pathname}
        customCollections={customCollections}
      />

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
            title="Sign Out"
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#f87171]/30 bg-[#f87171]/10 px-3 py-2 text-xs font-bold text-[#fca5a5] transition-colors hover:bg-[#c4201c] hover:text-white ${
              isCompact ? "w-full" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>

          {!onNavigate && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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
          collapsed ? "w-[80px]" : "w-[268px]"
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
            className="fixed inset-0 bg-black/55"
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw] shadow-2xl">
            {renderSidebarBody(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex min-h-screen flex-col transition-[padding-left] duration-200 ${
          collapsed ? "lg:pl-[80px]" : "lg:pl-[268px]"
        }`}
      >
        {/* Top Utility Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e2dcd4] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#dcd4ca] bg-[#faf7f3] text-[#141414] hover:border-[var(--orange)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.18em] text-[#9c4c00] uppercase">
                SkayMax Admin Portal
              </p>
              <p className="truncate font-[family-name:var(--font-head)] text-sm font-bold text-[#141414] sm:text-base">
                {activeEntry.label}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <Link
              href="/admin/delivery"
              className="hidden rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)] xl:inline-flex"
            >
              Delivery Fees
            </Link>
            <Link
              href="/admin/new-arrivals"
              className="hidden rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)] md:inline-flex"
            >
              New Arrivals
            </Link>
            <Link
              href="/admin/orders"
              className="hidden rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-[#141414] transition-colors hover:border-[var(--orange)] sm:inline-flex"
            >
              Orders
            </Link>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#161412] px-3 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--orange)] hover:text-[#141414]"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Store</span>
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
