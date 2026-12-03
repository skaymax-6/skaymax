import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderTrackClient } from "@/components/shop/OrderTrackClient";

export const metadata: Metadata = {
  title: "অর্ডার ট্র্যাক করুন",
  description: "আপনার SkayMax অর্ডারের বর্তমান অবস্থা অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে যাচাই করুন।",
};

interface TrackPageProps {
  searchParams: Promise<{ orderNo?: string; phone?: string }>;
}

async function TrackContent({ searchParams }: TrackPageProps) {
  const sp = await searchParams;
  return (
    <OrderTrackClient
      initialOrderNo={sp.orderNo ?? ""}
      initialPhone={sp.phone ?? ""}
    />
  );
}

export default function TrackPage(props: TrackPageProps) {
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-[320px] max-w-[740px] animate-pulse rounded-2xl bg-[#f0e5d8]" />}>
        <TrackContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
