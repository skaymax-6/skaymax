import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { LandingPageView } from "@/components/shop/LandingPageView";
import { getProductsByIds } from "@/features/catalog/queries";
import { getLiveDeliveryFeeConfig, getStorefrontCms } from "@/features/cms/queries";
import { getLandingPageBySlug } from "@/features/landing-pages/queries";
import {
  buildLandingJsonLd,
  buildLandingMetadata,
} from "@/features/landing-pages/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  try {
    const page = await getLandingPageBySlug(slug);
    if (!page) {
      return {
        title: "Landing",
        robots: { index: false, follow: false },
      };
    }
    return buildLandingMetadata(page);
  } catch {
    return {
      title: "Landing",
      robots: { index: false, follow: false },
    };
  }
}

function LandingPageSkeleton() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--peach-bg)]">
      <div className="h-36 w-36 animate-pulse rounded-full bg-[var(--peach-line)]" />
    </div>
  );
}

async function LandingPageContent({ params }: PageProps) {
  await connection();
  const { slug } = await params;
  let page;
  try {
    page = await getLandingPageBySlug(slug);
  } catch {
    notFound();
  }
  if (!page) notFound();

  const [products, cms, deliveryFees] = await Promise.all([
    getProductsByIds(page.productIds, { includeLandingOnly: true }),
    getStorefrontCms(),
    getLiveDeliveryFeeConfig(),
  ]);

  const jsonLd = buildLandingJsonLd(page, products);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPageView
        page={page}
        products={products}
        cms={cms}
        deliveryFees={deliveryFees}
      />
    </>
  );
}

export default function PublicLandingPage(props: PageProps) {
  return (
    <Suspense fallback={<LandingPageSkeleton />}>
      <LandingPageContent params={props.params} />
    </Suspense>
  );
}
