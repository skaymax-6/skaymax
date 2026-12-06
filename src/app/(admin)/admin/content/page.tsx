import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminCmsClient } from "@/components/admin/AdminCmsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function AdminContentGate() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminCmsClient isAdmin={actor.role === "admin"} />
    </AdminShell>
  );
}

export default function AdminContentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <AdminContentGate />
    </Suspense>
  );
}
