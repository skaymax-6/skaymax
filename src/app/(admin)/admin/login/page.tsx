import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getServerAuthSession, hasAdminOrStaffRole } from "@/features/auth/server";

async function LoginGate() {
  const actor = await getServerAuthSession();
  if (actor && hasAdminOrStaffRole(actor.role)) {
    redirect("/admin");
  }
  return <AdminLoginClient />;
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f4f2]" />}>
      <LoginGate />
    </Suspense>
  );
}
