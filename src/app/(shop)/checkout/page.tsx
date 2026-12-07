import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutClient } from "@/components/shop/CheckoutClient";
import { getLiveDeliveryFeeConfig } from "@/features/cms/queries";

export const metadata: Metadata = {
  title: "চেকআউট (COD)",
  description: "SkayMax গেস্ট চেকআউট — কোনো অ্যাকাউন্ট ছাড়াই ১ মিনিটে ক্যাশ অন ডেলিভারি অর্ডার করুন।",
};

async function CheckoutServerContent() {
  await connection();
  const deliveryFees = await getLiveDeliveryFeeConfig();
  return <CheckoutClient deliveryFees={deliveryFees} />;
}

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[460px] animate-pulse bg-[#ece3d8]" />}>
        <CheckoutServerContent />
      </Suspense>
    </main>
  );
}
