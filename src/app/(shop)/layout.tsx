import { Suspense } from "react";
import { connection } from "next/server";
import { BackToTopThread } from "@/components/shop/AtelierMotion";
import { FloatingSupport } from "@/components/shop/FloatingSupport";
import { MobileBottomNav } from "@/components/shop/MobileBottomNav";
import { ShopFooter } from "@/components/shop/ShopFooter";
import { ShopHeader } from "@/components/shop/ShopHeader";
import { SmoothScrollProvider } from "@/components/shop/SmoothScrollProvider";
import { getStorefrontCms } from "@/features/cms/queries";

async function ShopHeaderFromDb() {
  await connection();
  const cms = await getStorefrontCms();
  return <ShopHeader cms={cms} />;
}

async function ShopFooterAndSupportFromDb() {
  await connection();
  const cms = await getStorefrontCms();
  return (
    <>
      <ShopFooter cms={cms} />
      <FloatingSupport whatsappNumber={cms.whatsappNumber} />
    </>
  );
}

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmoothScrollProvider>
      <div className="skx-atelier-grain flex min-h-screen flex-col pb-[60px] md:pb-0">
        <Suspense fallback={<ShopHeader />}>
          <ShopHeaderFromDb />
        </Suspense>
        <div className="flex-1">{children}</div>
        <Suspense
          fallback={
            <>
              <ShopFooter />
              <FloatingSupport />
            </>
          }
        >
          <ShopFooterAndSupportFromDb />
        </Suspense>
        <BackToTopThread />
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
      </div>
    </SmoothScrollProvider>
  );
}
