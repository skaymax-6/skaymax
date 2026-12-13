import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { LandingPageView } from "@/components/shop/LandingPageView";
import { getProductsByIds } from "@/features/catalog/queries";
import { getStorefrontCms } from "@/features/cms/queries";
import { getLandingPageBySlug } from "@/features/landing-pages/queries";
import { getSiteUrl } from "@/app/sitemap";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  try {
    const page = await getLandingPageBySlug(slug);
    if (!page) return { title: "Landing" };
    const title = page.seoTitle || page.content.headline || page.name;
    const description = page.seoDescription || page.content.subheadline;
    return {
      title: { absolute: title },
      description,
      openGraph: {
        title,
        description,
        url: `${getSiteUrl()}/lp/${page.slug}`,
        images: page.content.heroImageUrl ? [{ url: page.content.heroImageUrl }] : undefined,
      },
    };
  } catch {
    return { title: "Landing" };
  }
}

function LandingPageSkeleton() {
  return (
    <div
      aria-hidden
      className="mx-auto min-h-[70vh] w-full max-w-6xl animate-pulse bg-[#ece3d8]"
    />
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

  const [products, cms] = await Promise.all([
    getProductsByIds(page.productIds),
    getStorefrontCms(),
  ]);

  return <LandingPageView page={page} products={products} cms={cms} />;
}

export default function PublicLandingPage(props: PageProps) {
  return (
    <Suspense fallback={<LandingPageSkeleton />}>
      <LandingPageContent params={props.params} />
    </Suspense>
  );
}