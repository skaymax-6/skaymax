import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminSectionGate } from "@/components/admin/AdminSectionGate";

const LEGACY_VIEW_REDIRECTS: Record<string, string> = {
  "new-arrival": "/admin/new-arrivals",
  panjabi: "/admin/panjabi",
  "emirati-thobe": "/admin/emirati-thobe",
  hero: "/admin/hero-featured",
  oos: "/admin/low-stock",
};

async function AdminProductsRedirect({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const sp = await searchParams;
  if (sp.view && LEGACY_VIEW_REDIRECTS[sp.view]) {
    redirect(LEGACY_VIEW_REDIRECTS[sp.view]);
  }
  return <AdminSectionGate section="all" />;
}

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <AdminProductsRedirect searchParams={searchParams} />
    </Suspense>
  );
}
