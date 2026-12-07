import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminDeliveryClient } from "@/components/admin/AdminDeliveryClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function AdminDeliveryGate() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminDeliveryClient isAdmin={actor.role === "admin"} />
    </AdminShell>
  );
}

export default function AdminDeliveryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <AdminDeliveryGate />
    </Suspense>
  );
}
