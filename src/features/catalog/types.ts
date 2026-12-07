import type { ProductSize } from "@/lib/config/business";

export interface CatalogVariantDto {
  id: string;
  size: ProductSize;
  sku: string;
  stock: number;
}

export interface CatalogProductDto {
  id: string;
  referenceKey: string | null;
  slug: string;
  categorySlug: string;
  categoryNameBn: string;
  nameBn: string;
  descriptionBn: string | null;
  price: number;
  colorTags: string[];
  cardImageUrl: string;
  fullImageUrl: string;
  galleryImages?: string[];
  variants: CatalogVariantDto[];
  inStock: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  showInHero?: boolean;
}
