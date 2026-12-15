import { cache } from "react";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { categories, db, productImages, products, variants } from "@/server/db";
import { getRedis, REDIS_KEYS, REDIS_TTL_SECONDS } from "@/server/redis";
import { orderedGalleryUrlsFromRows } from "./image-order";
import type { CatalogProductDto, CatalogVariantDto } from "./types";

export interface CatalogFilterOptions {
  category?: string;
  size?: ProductSize;
  color?: string;
  q?: string;
  newArrivalOnly?: boolean;
  sort?: "default" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

interface CachedProductMeta {
  id: string;
  referenceKey: string | null;
  slug: string;
  categorySlug: string;
  categoryNameBn: string;
  nameBn: string;
  descriptionBn: string | null;
  colorTags: string[];
  searchKeywords: string;
  cardImageUrl: string;
  fullImageUrl: string;
  galleryImages?: string[];
}

const SIZE_ORDER = new Map<string, number>(PRODUCT_SIZES.map((s, idx) => [s, idx]));

const BANGLISH_SYNONYMS: Record<string, string[]> = {
  kalo: ["কালো", "ব্ল্যাক", "black"],
  kala: ["কালো", "ব্ল্যাক", "black"],
  sada: ["সাদা", "white"],
  shada: ["সাদা", "white"],
  panjabi: ["পাঞ্জাবি", "panjabi"],
  panjabe: ["পাঞ্জাবি", "panjabi"],
  punjabi: ["পাঞ্জাবি", "panjabi"],
  thobe: ["থোব", "ইমিরাতি থোব", "thobe"],
  thob: ["থোব", "ইমিরাতি থোব", "thobe"],
  jubba: ["থোব", "ইমিরাতি থোব", "thobe"],
  jubbah: ["থোব", "ইমিরাতি থোব", "thobe"],
  emirati: ["ইমিরাতি", "emirati"],
  nevi: ["নেভি", "navy", "ব্লু"],
  nil: ["ব্লু", "blue", "নেভি"],
  blu: ["ব্লু", "blue"],
  sabuj: ["গ্রিন", "green"],
  sobuj: ["গ্রিন", "green"],
  dhusar: ["গ্রে", "grey", "gray"],
  gre: ["গ্রে", "grey", "gray"],
  beguni: ["প্লাম", "plum"],
};

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

function tokenMatchesHaystack(token: string, haystack: string, haystackWords: string[]): boolean {
  if (haystack.includes(token)) return true;

  const synonyms = BANGLISH_SYNONYMS[token];
  if (synonyms && synonyms.some((syn) => haystack.includes(syn))) {
    return true;
  }

  if (token.length >= 4 && /^[a-z0-9-]+$/.test(token)) {
    return haystackWords.some((w) => w.length >= 4 && editDistanceAtMostOne(token, w));
  }

  return false;
}

function sortVariants(list: CatalogVariantDto[]): CatalogVariantDto[] {
  return [...list].sort((a, b) => (SIZE_ORDER.get(a.size) ?? 99) - (SIZE_ORDER.get(b.size) ?? 99));
}

export function matchesProductFilters(
  product: CatalogProductDto & { searchKeywords?: string },
  filters: Pick<CatalogFilterOptions, "category" | "size" | "color" | "q">
): boolean {
  if (filters.category && filters.category !== "all" && product.categorySlug !== filters.category) {
    return false;
  }

  if (filters.color && filters.color !== "সব") {
    const colorLower = filters.color.toLowerCase();
    const hasTag = product.colorTags.some((tag) => tag.toLowerCase() === colorLower);
    if (!hasTag) return false;
  }

  if (filters.size) {
    const variant = product.variants.find((v) => v.size === filters.size);
    if (!variant || variant.stock <= 0) return false;
  }

  if (filters.q && filters.q.trim() !== "") {
    const query = filters.q.trim().toLowerCase();
    const haystack = [
      product.nameBn,
      product.descriptionBn ?? "",
      product.categoryNameBn,
      product.slug,
      product.referenceKey ?? "",
      product.colorTags.join(" "),
      product.searchKeywords ?? "",
    ]
      .join(" ")
      .toLowerCase();

    if (haystack.includes(query)) return true;

    const tokens = query.split(/\s+/).filter(Boolean);
    const haystackWords = haystack.split(/[\s+/·,-]+/).filter(Boolean);
    if (!tokens.every((token) => tokenMatchesHaystack(token, haystack, haystackWords))) {
      return false;
    }
  }

  return true;
}

export function sortCatalogProducts<T extends { price: number; referenceKey: string | null }>(
  items: T[],
  sort: CatalogFilterOptions["sort"] = "default"
): T[] {
  const copy = [...items];
  if (sort === "price_asc") {
    return copy.sort((a, b) => a.price - b.price || compareRefKeys(a.referenceKey, b.referenceKey));
  }
  if (sort === "price_desc") {
    return copy.sort((a, b) => b.price - a.price || compareRefKeys(a.referenceKey, b.referenceKey));
  }
  return copy.sort((a, b) => compareRefKeys(a.referenceKey, b.referenceKey));
}

function compareRefKeys(a: string | null, b: string | null): number {
  const order = ["n1", "n2", "n3", "n4", "n5", "n6", "t1", "t2", "t3", "t4", "t5"];
  const ia = a ? order.indexOf(a) : -1;
  const ib = b ? order.indexOf(b) : -1;
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return (a ?? "").localeCompare(b ?? "");
}

function withFastRedisTimeout<T>(promise: Promise<T>, ms = 350): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), ms);
    }),
  ]);
}

async function readProductMetaCache(slug: string): Promise<CachedProductMeta | null> {
  try {
    const redis = getRedis();
    const raw = await withFastRedisTimeout(redis.get(REDIS_KEYS.product(slug)), 350);
    if (!raw) return null;
    return JSON.parse(raw) as CachedProductMeta;
  } catch {
    return null;
  }
}

async function writeProductMetaCache(slug: string, meta: CachedProductMeta): Promise<void> {
  try {
    const redis = getRedis();
    await withFastRedisTimeout(
      redis.set(
        REDIS_KEYS.product(slug),
        JSON.stringify(meta),
        "EX",
        REDIS_TTL_SECONDS.productCache
      ),
      350
    );
  } catch {
    // Redis cache is optional; database remains source of truth.
  }
}

export async function invalidateProductCache(slug?: string): Promise<void> {
  catalogMemoryCache = null;
  try {
    const redis = getRedis();
    if (slug) {
      await withFastRedisTimeout(redis.del(REDIS_KEYS.product(slug)), 350);
    }
    await withFastRedisTimeout(redis.del(REDIS_KEYS.catalogHydrated()), 350);
    const keys = await withFastRedisTimeout(
      redis.keys(`${REDIS_KEYS.productListPrefix()}*`),
      350
    );
    if (keys && keys.length > 0) {
      await withFastRedisTimeout(redis.del(...keys), 350);
    }
  } catch {
    // Ignore cache invalidation error if Redis is unavailable.
  }
}

type HydratedCatalogEntry = CatalogProductDto & { searchKeywords: string };
let catalogMemoryCache: HydratedCatalogEntry[] | null = null;

async function loadHydratedCatalogListUncached(): Promise<HydratedCatalogEntry[]> {
  if (catalogMemoryCache) {
    return catalogMemoryCache;
  }

  try {
    const redis = getRedis();
    const raw = await withFastRedisTimeout(redis.get(REDIS_KEYS.catalogHydrated()), 200);
    if (raw) {
      const parsed = JSON.parse(raw) as HydratedCatalogEntry[];
      if (Array.isArray(parsed)) {
        catalogMemoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Redis is optional; database remains source of truth.
  }

  const rows = await db
    .select({
      id: products.id,
      referenceKey: products.referenceKey,
      slug: products.slug,
      categorySlug: categories.slug,
      categoryNameBn: categories.nameBn,
      nameBn: products.nameBn,
      descriptionBn: products.descriptionBn,
      price: products.price,
      colorTags: products.colorTags,
      searchKeywords: products.searchKeywords,
      isNewArrival: products.isNewArrival,
      isFeatured: products.isFeatured,
      showInHero: products.showInHero,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isActive, true), eq(products.isLandingOnly, false)))
    .orderBy(asc(products.createdAt));

  if (rows.length === 0) {
    catalogMemoryCache = [];
    return [];
  }

  const productIds = rows.map((r) => r.id);
  const [imageRows, variantRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position)),
    db
      .select()
      .from(variants)
      .where(inArray(variants.productId, productIds))
      .orderBy(asc(variants.size)),
  ]);

  const imagesByProduct = new Map<string, typeof imageRows>();
  for (const img of imageRows) {
    const arr = imagesByProduct.get(img.productId) ?? [];
    arr.push(img);
    imagesByProduct.set(img.productId, arr);
  }

  const variantsByProduct = new Map<string, CatalogVariantDto[]>();
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? [];
    arr.push({
      id: v.id,
      size: v.size as ProductSize,
      sku: v.sku,
      stock: v.stock,
    });
    variantsByProduct.set(v.productId, arr);
  }

  const hydrated: HydratedCatalogEntry[] = rows.map((row) => {
    const imgs = imagesByProduct.get(row.id) ?? [];
    const cardImg = imgs.find((i) => i.kind === "card") ?? imgs[0];
    const fullImg = imgs.find((i) => i.kind === "full") ?? imgs[0];
    const galleryImages = orderedGalleryUrlsFromRows(
      imgs.map((i) => ({ url: i.url, position: i.position }))
    );
    const prodVariants = sortVariants(variantsByProduct.get(row.id) ?? []);
    const inStock = prodVariants.some((v) => v.stock > 0);

    return {
      id: row.id,
      referenceKey: row.referenceKey,
      slug: row.slug,
      categorySlug: row.categorySlug,
      categoryNameBn: row.categoryNameBn,
      nameBn: row.nameBn,
      descriptionBn: row.descriptionBn,
      price: row.price,
      colorTags: row.colorTags,
      searchKeywords: row.searchKeywords,
      cardImageUrl: cardImg?.url ?? "/images/products/n1-card.webp",
      fullImageUrl: fullImg?.url ?? "/images/products/n1-full.webp",
      galleryImages,
      variants: prodVariants,
      inStock,
      isNewArrival: row.isNewArrival,
      isFeatured: row.isFeatured,
      showInHero: row.showInHero,
    };
  });

  catalogMemoryCache = hydrated;
  try {
    const redis = getRedis();
    void withFastRedisTimeout(
      redis.set(
        REDIS_KEYS.catalogHydrated(),
        JSON.stringify(hydrated),
        "EX",
        REDIS_TTL_SECONDS.catalogHydrated
      ),
      250
    ).catch(() => {});
  } catch {
    // Ignore Redis write failures.
  }
  return hydrated;
}

const loadHydratedCatalogList = cache(loadHydratedCatalogListUncached);

export async function getAllActiveProducts(
  filters: CatalogFilterOptions = {}
): Promise<{ items: CatalogProductDto[]; total: number }> {
  const hydrated = await loadHydratedCatalogList();
  if (hydrated.length === 0) {
    return { items: [], total: 0 };
  }

  const filtered = hydrated
    .filter((item) => (!filters.newArrivalOnly || item.isNewArrival))
    .filter((item) => matchesProductFilters(item, filters));
  const sorted = sortCatalogProducts(filtered, filters.sort ?? "default");

  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(50, Math.max(1, filters.limit ?? 50));
  const start = (page - 1) * limit;

  const paginated: CatalogProductDto[] = sorted.slice(start, start + limit).map((item) => {
    const { searchKeywords: _kw, ...dto } = item;
    void _kw;
    return dto;
  });

  return {
    items: paginated,
    total: sorted.length,
  };
}

export async function getProductBySlug(
  slug: string
): Promise<{ product: CatalogProductDto; related: CatalogProductDto[] } | null> {
  // Always read live price and variant stock from PostgreSQL (never from Redis cache).
  const [row] = await db
    .select({
      id: products.id,
      referenceKey: products.referenceKey,
      slug: products.slug,
      categorySlug: categories.slug,
      categoryNameBn: categories.nameBn,
      nameBn: products.nameBn,
      descriptionBn: products.descriptionBn,
      price: products.price,
      colorTags: products.colorTags,
      searchKeywords: products.searchKeywords,
      isNewArrival: products.isNewArrival,
      isFeatured: products.isFeatured,
      showInHero: products.showInHero,
      isActive: products.isActive,
      isLandingOnly: products.isLandingOnly,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.slug, slug))
    .limit(1);

  if (!row || !row.isActive || row.isLandingOnly) {
    return null;
  }

  let cachedMeta = await readProductMetaCache(slug);
  if (!cachedMeta) {
    const imgs = await db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, row.id))
      .orderBy(asc(productImages.position));
    const cardImg = imgs.find((i) => i.kind === "card") ?? imgs[0];
    const fullImg = imgs.find((i) => i.kind === "full") ?? imgs[0];
    const galleryImages = orderedGalleryUrlsFromRows(
      imgs.map((i) => ({ url: i.url, position: i.position }))
    );

    cachedMeta = {
      id: row.id,
      referenceKey: row.referenceKey,
      slug: row.slug,
      categorySlug: row.categorySlug,
      categoryNameBn: row.categoryNameBn,
      nameBn: row.nameBn,
      descriptionBn: row.descriptionBn,
      colorTags: row.colorTags,
      searchKeywords: row.searchKeywords,
      cardImageUrl: cardImg?.url ?? "/images/products/n1-card.webp",
      fullImageUrl: fullImg?.url ?? "/images/products/n1-full.webp",
      galleryImages,
    };
    await writeProductMetaCache(slug, cachedMeta);
  }

  const prodVariantRows = await db
    .select()
    .from(variants)
    .where(eq(variants.productId, row.id))
    .orderBy(desc(variants.stock));

  const prodVariants = sortVariants(
    prodVariantRows.map((v) => ({
      id: v.id,
      size: v.size as ProductSize,
      sku: v.sku,
      stock: v.stock,
    }))
  );

  const product: CatalogProductDto = {
    id: row.id,
    referenceKey: cachedMeta.referenceKey,
    slug: row.slug,
    categorySlug: cachedMeta.categorySlug,
    categoryNameBn: cachedMeta.categoryNameBn,
    nameBn: row.nameBn,
    descriptionBn: row.descriptionBn,
    price: row.price,
    colorTags: row.colorTags,
    cardImageUrl: cachedMeta.cardImageUrl,
    fullImageUrl: cachedMeta.fullImageUrl,
    galleryImages:
      cachedMeta.galleryImages && cachedMeta.galleryImages.length > 0
        ? cachedMeta.galleryImages
        : Array.from(new Set([cachedMeta.fullImageUrl, cachedMeta.cardImageUrl])),
    variants: prodVariants,
    inStock: prodVariants.some((v) => v.stock > 0),
    isNewArrival: row.isNewArrival,
    isFeatured: row.isFeatured,
    showInHero: row.showInHero,
  };

  const catalog = await loadHydratedCatalogList();
  const related = catalog
    .filter((p) => p.categorySlug === row.categorySlug && p.slug !== row.slug)
    .slice(0, 4);

  return { product, related };
}

export async function getProductsByIds(
  ids: string[],
  opts?: { includeLandingOnly?: boolean }
): Promise<CatalogProductDto[]> {
  if (ids.length === 0) return [];
  const unique = Array.from(new Set(ids));
  const includeLandingOnly = opts?.includeLandingOnly === true;

  const rows = await db
    .select({
      id: products.id,
      referenceKey: products.referenceKey,
      slug: products.slug,
      categorySlug: categories.slug,
      categoryNameBn: categories.nameBn,
      nameBn: products.nameBn,
      descriptionBn: products.descriptionBn,
      price: products.price,
      colorTags: products.colorTags,
      isNewArrival: products.isNewArrival,
      isFeatured: products.isFeatured,
      showInHero: products.showInHero,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        inArray(products.id, unique),
        eq(products.isActive, true),
        ...(includeLandingOnly ? [] : [eq(products.isLandingOnly, false)])
      )
    );

  if (rows.length === 0) return [];

  const productIds = rows.map((r) => r.id);
  const [imageRows, variantRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position)),
    db
      .select()
      .from(variants)
      .where(inArray(variants.productId, productIds))
      .orderBy(asc(variants.size)),
  ]);

  const imagesByProduct = new Map<string, typeof imageRows>();
  for (const img of imageRows) {
    const arr = imagesByProduct.get(img.productId) ?? [];
    arr.push(img);
    imagesByProduct.set(img.productId, arr);
  }

  const variantsByProduct = new Map<string, CatalogVariantDto[]>();
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? [];
    arr.push({
      id: v.id,
      size: v.size as ProductSize,
      sku: v.sku,
      stock: v.stock,
    });
    variantsByProduct.set(v.productId, arr);
  }

  const byId = new Map(
    rows.map((row) => {
      const imgs = imagesByProduct.get(row.id) ?? [];
      const cardImg = imgs.find((i) => i.kind === "card") ?? imgs[0];
      const fullImg = imgs.find((i) => i.kind === "full") ?? imgs[0];
      const galleryImages = orderedGalleryUrlsFromRows(
        imgs.map((i) => ({ url: i.url, position: i.position }))
      );
      const prodVariants = sortVariants(variantsByProduct.get(row.id) ?? []);
      const dto: CatalogProductDto = {
        id: row.id,
        referenceKey: row.referenceKey,
        slug: row.slug,
        categorySlug: row.categorySlug,
        categoryNameBn: row.categoryNameBn,
        nameBn: row.nameBn,
        descriptionBn: row.descriptionBn,
        price: row.price,
        colorTags: row.colorTags,
        cardImageUrl: cardImg?.url ?? "/images/products/n1-card.webp",
        fullImageUrl: fullImg?.url ?? cardImg?.url ?? "/images/products/n1-full.webp",
        galleryImages,
        variants: prodVariants,
        inStock: prodVariants.some((v) => v.stock > 0),
        isNewArrival: row.isNewArrival,
        isFeatured: row.isFeatured,
        showInHero: row.showInHero,
      };
      return [row.id, dto] as const;
    })
  );

  return unique.map((id) => byId.get(id)).filter((p): p is CatalogProductDto => Boolean(p));
}
