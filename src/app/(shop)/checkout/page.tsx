import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutClient } from "@/components/shop/CheckoutClient";
import { getDeliveryFeeConfig } from "@/lib/config/business";

export const metadata: Metadata = {
  title: "চেকআউট (COD)",
  description: "SkayMax গেস্ট চেকআউট — কোনো অ্যাকাউন্ট ছাড়াই ১ মিনিটে ক্যাশ অন ডেলিভারি অর্ডার করুন।",
};

async function CheckoutServerContent() {
  await connection();
  const deliveryFees = getDeliveryFeeConfig();
  return <CheckoutClient deliveryFees={deliveryFees} />;
}

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-[1120px] px-[4vw] py-10">
      <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-[#f0e5d8]" />}>
        <CheckoutServerContent />
      </Suspense>
    </main>
  );
}
