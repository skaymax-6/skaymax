import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminCustomersClient } from "@/components/admin/AdminCustomersClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function AdminCustomersGate() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminCustomersClient />
    </AdminShell>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <AdminCustomersGate />
    </Suspense>
  );
}
