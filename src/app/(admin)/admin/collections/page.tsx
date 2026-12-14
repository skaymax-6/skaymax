import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminCollectionsClient } from "@/components/admin/AdminCollectionsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function Gate() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminCollectionsClient />
    </AdminShell>
  );
}

export default function AdminCollectionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <Gate />
    </Suspense>
  );
}
