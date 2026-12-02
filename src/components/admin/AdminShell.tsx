"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Package, ShoppingCart, Store } from "lucide-react";
import { authClient } from "@/features/auth/client";
import type { AuthenticatedActor } from "@/features/auth/server";

interface AdminShellProps {
  actor: AuthenticatedActor;
  children: React.ReactNode;
}

export function AdminShell({ actor, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  const navItems = [
    { href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
    { href: "/admin/orders", label: "অর্ডার সমূহ", icon: ShoppingCart },
    { href: "/admin/products", label: "পণ্য ও স্টক", icon: Package },
  ];

  return (
    <div className="min-h-screen bg-[#f4f4f2] text-[#141414]">
      <header className="sticky top-0 z-30 border-b border-[#dcdcd8] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="flex items-center gap-2.5">
              <Image
                src="/images/logo/skaymax-light.webp"
                alt="SkayMax Admin"
                width={136}
                height={40}
                className="h-9 w-auto"
              />
              <span className="rounded bg-[#141414] px-2 py-0.5 font-[family-name:var(--font-head)] text-[11px] font-bold text-white uppercase">
                {actor.role}
              </span>
            </Link>

            <nav className="flex items-center gap-2">
              {navItems.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-[family-name:var(--font-head)] text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#141414] text-white"
                        : "text-[#4d4d4d] hover:bg-black/5 hover:text-[#141414]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-[#4d4d4d] sm:inline">
              {actor.name ?? actor.email ?? actor.phone}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcdcd8] px-3 py-1.5 font-medium hover:border-[var(--orange)]"
            >
              <Store className="h-4 w-4" />
              দোকান দেখুন
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dcdcd8] px-3 py-1.5 font-medium text-[#c4201c] hover:bg-[#fdecec]"
            >
              <LogOut className="h-4 w-4" />
              লগআউট
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 py-8">{children}</main>
    </div>
  );
}
