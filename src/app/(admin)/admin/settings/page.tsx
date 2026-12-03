import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { AdminShell } from "@/components/admin/AdminShell";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function AdminSettingsGate() {
  const actor = await getServerAuthSession();
  if (!actor || !hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return (
    <AdminShell actor={actor}>
      <AdminSettingsClient
        twoFactorEnabled={actor.twoFactorEnabled}
        isAdmin={actor.role === "admin"}
      />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f2ee]" />}>
      <AdminSettingsGate />
    </Suspense>
  );
}
