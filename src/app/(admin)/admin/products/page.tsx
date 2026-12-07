import { redirect } from "next/navigation";
import { AdminSectionGate } from "@/components/admin/AdminSectionGate";

const LEGACY_VIEW_REDIRECTS: Record<string, string> = {
  "new-arrival": "/admin/new-arrivals",
  panjabi: "/admin/panjabi",
  "emirati-thobe": "/admin/emirati-thobe",
  hero: "/admin/hero-featured",
  oos: "/admin/low-stock",
};

export default async function AdminProductsPage({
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
