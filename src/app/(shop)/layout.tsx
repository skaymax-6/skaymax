import { FloatingSupport } from "@/components/shop/FloatingSupport";
import { ShopFooter } from "@/components/shop/ShopFooter";
import { ShopHeader } from "@/components/shop/ShopHeader";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <ShopHeader />
      <div className="flex-1">{children}</div>
      <ShopFooter />
      <FloatingSupport />
    </div>
  );
}
