import { Suspense } from "react";
import { FloatingSupport } from "@/components/shop/FloatingSupport";
import { MobileBottomNav } from "@/components/shop/MobileBottomNav";
import { ShopFooter } from "@/components/shop/ShopFooter";
import { ShopHeader } from "@/components/shop/ShopHeader";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col pb-[60px] md:pb-0">
      <ShopHeader />
      <div className="flex-1">{children}</div>
      <ShopFooter />
      <FloatingSupport />
      <Suspense fallback={null}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
