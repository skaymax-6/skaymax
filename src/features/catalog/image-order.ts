export function uniqueUrlsPreserveOrder(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of urls) {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function orderedGalleryUrlsFromRows(
  imgs: { url: string; position: number }[]
): string[] {
  const sorted = [...imgs].sort((a, b) => a.position - b.position);
  return uniqueUrlsPreserveOrder(sorted.map((i) => i.url));
}

export type ProductImageKind = "card" | "full" | "gallery";

export function kindForProductImageUrl(
  url: string,
  cardUrl: string,
  fullUrl: string
): ProductImageKind {
  if (url === cardUrl) return "card";
  if (url === fullUrl) return "full";
  return "gallery";
}

export function buildProductImageRows(
  productId: string,
  order: string[],
  cardUrl: string,
  fullUrl: string,
  nameBn: string
): {
  productId: string;
  url: string;
  altBn: string;
  kind: ProductImageKind;
  position: number;
}[] {
  const urls = uniqueUrlsPreserveOrder(order);
  return urls.map((url, position) => {
    const kind = kindForProductImageUrl(url, cardUrl, fullUrl);
    const altBn =
      kind === "card"
        ? nameBn
        : kind === "full"
          ? `${nameBn} বিস্তারিত`
          : `${nameBn} গ্যালারি ${position + 1}`;
    return { productId, url, altBn, kind, position };
  });
}