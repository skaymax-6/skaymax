import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";
import { AdminProductsClient, type ProductViewMode } from "./AdminProductsClient";
import { AdminShell } from "./AdminShell";

interface AdminSectionGateProps {
  section: ProductViewMode;
}

async function GateInner({ section }: AdminSectionGateProps) {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminProductsClient section={section} />
    </AdminShell>
  );
}

export function AdminSectionGate({ section }: AdminSectionGateProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <GateInner section={section} />
    </Suspense>
  );
}
