"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Copy,
  ExternalLink,
  LayoutTemplate,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import type { LandingPageRecord } from "@/features/landing-pages/queries";
import {
  defaultLandingContent,
  LANDING_TEMPLATE_META,
  LANDING_TEMPLATES,
  slugifyLandingName,
  type LandingPageContent,
  type LandingProductOffer,
  type LandingTemplate,
} from "@/features/landing-pages/schema";
import { formatBdtEn } from "@/lib/money";

interface CatalogOption {
  id: string;
  nameBn: string;
  slug: string;
  cardImageUrl: string;
  fullImageUrl?: string;
  categorySlug: string;
  price: number;
  descriptionBn?: string | null;
  isLandingOnly?: boolean;
}

export function AdminLandingPagesClient() {
  const [pages, setPages] = useState<LandingPageRecord[]>([]);
  const [products, setProducts] = useState<CatalogOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newTemplate, setNewTemplate] = useState<LandingTemplate>("spotlight");
  const [createProductIds, setCreateProductIds] = useState<string[]>([]);
  const [createSearch, setCreateSearch] = useState("");
  const [createPickId, setCreatePickId] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LandingPageRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [addProductId, setAddProductId] = useState("");
  const [lpOnlyName, setLpOnlyName] = useState("");
  const [lpOnlyPrice, setLpOnlyPrice] = useState("");
  const [lpOnlyImage, setLpOnlyImage] = useState("");
  const [lpOnlyCategory, setLpOnlyCategory] = useState<"panjabi" | "emirati-thobe">("panjabi");
  const [lpOnlyStock, setLpOnlyStock] = useState("20");
  const [creatingLpProduct, setCreatingLpProduct] = useState(false);

  const load = useCallback(async () => {
    const [lpRes, prodRes] = await Promise.all([
      fetch("/api/admin/landing-pages"),
      fetch("/api/admin/products"),
    ]);
    const lpJson = (await lpRes.json()) as { pages?: LandingPageRecord[]; error?: string };
    const prodJson = (await prodRes.json()) as { items?: CatalogOption[]; error?: string };
    if (!lpRes.ok) {
      setErr(lpJson.error ?? "Failed to load landing pages.");
      return;
    }
    setPages(lpJson.pages ?? []);
    setProducts(prodJson.items ?? []);
  }, []);

  useEffect(() => {
    load()
      .catch(() => setErr("Network error."))
      .finally(() => setLoading(false));
  }, [load]);

  function addCreateProduct(id: string) {
    if (!id || createProductIds.includes(id)) return;
    const product = products.find((p) => p.id === id);
    setCreateProductIds((prev) => [...prev, id]);
    if (product && !newName.trim()) {
      setNewName(`${product.nameBn} Ad Landing`);
    }
    setCreatePickId("");
    setCreateSearch("");
  }

  function removeCreateProduct(id: string) {
    setCreateProductIds((prev) => prev.filter((x) => x !== id));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setErr(null);
    setMsg(null);

    const selected = createProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is CatalogOption => Boolean(p));
    const hero = selected[0];
    const name = (newName.trim() || hero?.nameBn || "").trim();
    if (name.length < 2) {
      setErr("পেজের নাম দিন অথবা কমপক্ষে একটি পণ্য অ্যাড করুন।");
      setCreating(false);
      return;
    }

    const template: LandingTemplate =
      selected.length > 1 ? "collection" : hero ? "spotlight" : newTemplate;

    const contentPatch: Partial<LandingPageContent> = {};
    if (hero) {
      contentPatch.headline = hero.nameBn;
      contentPatch.subheadline =
        hero.descriptionBn ||
        "হাতে পেয়ে পেমেন্ট · সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।";
      contentPatch.heroImageUrl = hero.fullImageUrl || hero.cardImageUrl;
      contentPatch.secondaryImageUrl = hero.cardImageUrl;
      contentPatch.primaryCtaHref = "#order";
      contentPatch.primaryCtaLabel = "এখনই অর্ডার করুন";
      contentPatch.priceLabel = "";
      contentPatch.compareAtLabel = "";
      contentPatch.productOffers = selected.map((p) => ({
        productId: p.id,
        price: p.price,
      }));
      contentPatch.whatsappText = `আসসালামু আলাইকুম, আমি SkayMax অ্যাড থেকে "${hero.nameBn}" অর্ডার করতে চাই।`;
      contentPatch.showStickyBar = true;
      contentPatch.showVideo = true;
      contentPatch.showProducts = selected.length > 0;
    }

    try {
      const res = await fetch("/api/admin/landing-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          template,
          status: "published",
          productIds: selected.map((p) => p.id),
          seoTitle: `${name} | SkayMax`,
          seoDescription: contentPatch.subheadline || undefined,
          content: {
            ...defaultLandingContent(name, template),
            ...contentPatch,
          },
        }),
      });
      const data = (await res.json()) as { error?: string; page?: LandingPageRecord };
      if (!res.ok) {
        setErr(data.error ?? "Create failed.");
        return;
      }
      setNewName("");
      setCreateProductIds([]);
      setCreatePickId("");
      setCreateSearch("");
      await load();
      if (data.page) {
        const refreshed = await fetch("/api/admin/landing-pages");
        const json = (await refreshed.json()) as { pages?: LandingPageRecord[] };
        const match = json.pages?.find((p) => p.id === data.page?.id);
        if (match) setEditing(match);
      }
      setMsg(
        selected.length > 0
          ? `ল্যান্ডিং তৈরি (${selected.length} পণ্য): /lp/${data.page?.slug ?? ""} — নিচে LP price সেট করে Save করুন।`
          : "Landing page created. Customize, add products & video, then Save."
      );
    } catch {
      setErr("Create failed.");
    } finally {
      setCreating(false);
    }
  }

  async function handleSave() {
    if (!editing || saving) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/landing-pages/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          slug: editing.slug,
          template: editing.template,
          status: editing.status,
          seoTitle: editing.seoTitle,
          seoDescription: editing.seoDescription,
          productIds: editing.productIds,
          content: editing.content,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Save failed.");
        return;
      }
      await load();
      setMsg(`Saved · Live ads URL: /lp/${editing.slug}`);
    } catch {
      setErr("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(page: LandingPageRecord) {
    if (!window.confirm(`Delete landing page "${page.name}"?`)) return;
    setErr(null);
    try {
      const res = await fetch(`/api/admin/landing-pages/${page.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setErr(data.error ?? "Delete failed.");
        return;
      }
      if (editing?.id === page.id) setEditing(null);
      await load();
      setMsg("Landing page deleted from site.");
    } catch {
      setErr("Delete failed.");
    }
  }

  async function uploadMedia(
    file: File,
    field: "heroImageUrl" | "secondaryImageUrl" | "videoUrl"
  ) {
    if (!editing) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setErr(data.error ?? "Upload failed.");
      return;
    }
    setEditing({
      ...editing,
      content: { ...editing.content, [field]: data.url },
    });
    setMsg(field === "videoUrl" ? "Video uploaded. Click Save." : "Image uploaded. Click Save.");
  }

  function patchContent(patch: Partial<LandingPageContent>) {
    if (!editing) return;
    setEditing({ ...editing, content: { ...editing.content, ...patch } });
  }

  function addProductToLanding(
    id: string,
    opts?: { product?: CatalogOption; editingOverride?: LandingPageRecord }
  ) {
    const base = opts?.editingOverride ?? editing;
    if (!base || !id || base.productIds.includes(id)) return;
    const product = opts?.product ?? products.find((p) => p.id === id);
    if (!product) return;
    const nextIds = [...base.productIds, id];
    const offers = [...(base.content.productOffers ?? [])];
    if (!offers.some((o) => o.productId === id)) {
      offers.push({ productId: id, price: product.price });
    }
    const isFirst = base.productIds.length === 0;
    setEditing({
      ...base,
      productIds: nextIds,
      content: {
        ...base.content,
        productOffers: offers,
        ...(isFirst
          ? {
              headline: product.nameBn,
              heroImageUrl: product.fullImageUrl || product.cardImageUrl,
              secondaryImageUrl: product.cardImageUrl,
              primaryCtaHref: "#order",
            }
          : {}),
      },
    });
    setAddProductId("");
    setProductSearch("");
  }

  async function uploadLpOnlyImage(file: File) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setErr(data.error ?? "Image upload failed.");
      return;
    }
    setLpOnlyImage(data.url);
    setMsg("LP-only product image uploaded.");
  }

  async function createLandingOnlyProduct() {
    if (!editing || creatingLpProduct) return;
    const name = lpOnlyName.trim();
    const price = Math.round(Number(lpOnlyPrice));
    const stock = Math.max(0, Math.round(Number(lpOnlyStock) || 0));
    if (name.length < 2) {
      setErr("LP-only পণ্যের নাম দিন।");
      return;
    }
    if (!Number.isFinite(price) || price < 1) {
      setErr("সঠিক দাম দিন।");
      return;
    }
    if (!lpOnlyImage) {
      setErr("একটি ছবি আপলোড করুন।");
      return;
    }

    setCreatingLpProduct(true);
    setErr(null);
    setMsg(null);
    const slugBase = slugifyLandingName(name).replace(/^lp-/, "ad-");
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          categorySlug: lpOnlyCategory,
          nameBn: name,
          descriptionBn: "অ্যাড ল্যান্ডিং অফার · মেইন শপে দেখা যাবে না।",
          price,
          cardImageUrl: lpOnlyImage,
          fullImageUrl: lpOnlyImage,
          galleryImages: [lpOnlyImage],
          isLandingOnly: true,
          isActive: true,
          isNewArrival: false,
          isFeatured: false,
          showInHero: false,
          stockBySize: { M: stock, L: stock, XL: stock, XXL: stock },
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: { id: string; slug: string; nameBn: string; price: number };
      };
      if (!res.ok || !data.product) {
        setErr(data.error ?? "LP-only পণ্য তৈরি হয়নি।");
        return;
      }

      const option: CatalogOption = {
        id: data.product.id,
        nameBn: data.product.nameBn,
        slug: data.product.slug,
        cardImageUrl: lpOnlyImage,
        fullImageUrl: lpOnlyImage,
        categorySlug: lpOnlyCategory,
        price: data.product.price,
        descriptionBn: "অ্যাড ল্যান্ডিং অফার",
        isLandingOnly: true,
      };

      const nextIds = [...editing.productIds, option.id];
      const offers = [...(editing.content.productOffers ?? [])];
      if (!offers.some((o) => o.productId === option.id)) {
        offers.push({ productId: option.id, price: option.price });
      }
      const isFirst = editing.productIds.length === 0;
      const nextContent = {
        ...editing.content,
        productOffers: offers,
        ...(isFirst
          ? {
              headline: option.nameBn,
              heroImageUrl: option.fullImageUrl || option.cardImageUrl,
              secondaryImageUrl: option.cardImageUrl,
              primaryCtaHref: "#order",
            }
          : {}),
      };

      // Persist immediately so LP-only product is live on this landing
      const saveRes = await fetch(`/api/admin/landing-pages/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          slug: editing.slug,
          template: editing.template,
          status: editing.status,
          seoTitle: editing.seoTitle,
          seoDescription: editing.seoDescription,
          productIds: nextIds,
          content: nextContent,
        }),
      });
      if (!saveRes.ok) {
        const saveData = (await saveRes.json()) as { error?: string };
        setErr(saveData.error ?? "পণ্য তৈরি হয়েছে কিন্তু ল্যান্ডিংয়ে সেভ হয়নি — Save চাপুন।");
        setEditing({
          ...editing,
          productIds: nextIds,
          content: nextContent,
        });
        return;
      }

      await load();
      setEditing({
        ...editing,
        productIds: nextIds,
        content: nextContent,
      });
      setLpOnlyName("");
      setLpOnlyPrice("");
      setLpOnlyImage("");
      setLpOnlyStock("20");
      setMsg(
        `LP-only পণ্য তৈরি + সেভ: ${data.product.nameBn} (মেইন সাইটে দেখাবে না)`
      );
    } catch {
      setErr("LP-only পণ্য তৈরি ব্যর্থ।");
    } finally {
      setCreatingLpProduct(false);
    }
  }

  function removeProductFromLanding(id: string) {
    if (!editing) return;
    setEditing({
      ...editing,
      productIds: editing.productIds.filter((x) => x !== id),
      content: {
        ...editing.content,
        productOffers: (editing.content.productOffers ?? []).filter(
          (o) => o.productId !== id
        ),
      },
    });
  }

  function patchProductOffer(
    productId: string,
    patch: { price?: number; compareAtPrice?: number | null }
  ) {
    if (!editing) return;
    const offers = [...(editing.content.productOffers ?? [])];
    const idx = offers.findIndex((o) => o.productId === productId);
    const base: LandingProductOffer =
      idx >= 0 ? { ...offers[idx], productId } : { productId };
    const next: LandingProductOffer = { ...base };
    if (typeof patch.price === "number") next.price = patch.price;
    if (patch.compareAtPrice === null) delete next.compareAtPrice;
    else if (typeof patch.compareAtPrice === "number") next.compareAtPrice = patch.compareAtPrice;
    if (idx >= 0) offers[idx] = next;
    else offers.push(next);
    setEditing({
      ...editing,
      content: {
        ...editing.content,
        productOffers: offers,
        ...(editing.productIds[0] === productId
          ? { priceLabel: "", compareAtLabel: "" }
          : {}),
      },
    });
  }

  function copyUrl(slug: string) {
    void navigator.clipboard.writeText(`${window.location.origin}/lp/${slug}`);
    setMsg(`Copied ads link: ${window.location.origin}/lp/${slug}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
          Performance Ads Studio
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold sm:text-3xl">
          Premium Landing Pages
        </h1>
        <p className="mt-1.5 max-w-[68ch] text-sm text-[#5b534e]">
          প্রতিটি পণ্যের জন্য আলাদা প্রিমিয়াম ল্যান্ডিং — আলাদা লিংক, Order + WhatsApp বাটন, ভিডিও,
          sticky CTA। Meta / Google অ্যাডে এই URL দিয়ে বুস্ট চালান। সাইটের হেডার/ফুটার ছাড়া
          সম্পূর্ণ আলাদা কনভার্সন পেজ।
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {err}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-2xl border border-[#dcd4ca] bg-white p-4 shadow-sm"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9c4c00]">
            <Sparkles className="h-3.5 w-3.5" /> দ্রুত তৈরি — নিজের মতো পণ্য অ্যাড করে ল্যান্ডিং
          </p>
          <p className="mt-1 text-[11px] text-[#5b534e]">
            এখান থেকে যেকোনো ক্যাটালগ প্রোডাক্ট সার্চ করে এক বা একাধিক অ্যাড করুন — পরে LP price আলাদা সেট
            করতে পারবেন।
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-xs font-bold">
            সার্চ
            <input
              value={createSearch}
              onChange={(e) => setCreateSearch(e.target.value)}
              placeholder="পণ্যের নাম লিখুন..."
              className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 text-sm"
            />
          </label>
          <label className="min-w-0 flex-[1.4] text-xs font-bold">
            Product যোগ করুন
            <select
              value={createPickId}
              onChange={(e) => setCreatePickId(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 text-sm font-semibold"
            >
              <option value="">— সিলেক্ট করুন —</option>
              {products
                .filter((p) => !createProductIds.includes(p.id))
                .filter((p) => {
                  const q = createSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    p.nameBn.toLowerCase().includes(q) ||
                    p.slug.toLowerCase().includes(q) ||
                    p.categorySlug.toLowerCase().includes(q)
                  );
                })
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameBn} · {formatBdtEn(p.price)}
                  </option>
                ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!createPickId}
            onClick={() => addCreateProduct(createPickId)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-4 text-xs font-bold disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--orange)]" /> Add product
          </button>
        </div>

        {createProductIds.length > 0 && (
          <div className="flex flex-wrap gap-2 rounded-xl border border-dashed border-[#dcd4ca] bg-[#faf7f3] p-3">
            {createProductIds.map((id, index) => {
              const p = products.find((x) => x.id === id);
              if (!p) return null;
              return (
                <span
                  key={id}
                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#dcd4ca] bg-white py-1 pr-1.5 pl-1 text-xs font-bold"
                >
                  <span className="relative h-7 w-6 shrink-0 overflow-hidden rounded-md bg-[#efe8de]">
                    {p.cardImageUrl ? (
                      <Image
                        src={p.cardImageUrl}
                        alt=""
                        fill
                        className="object-cover object-top"
                      />
                    ) : null}
                  </span>
                  <span className="max-w-[140px] truncate sm:max-w-[200px]">
                    {index === 0 ? "Hero · " : ""}
                    {p.nameBn}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.nameBn}`}
                    onClick={() => removeCreateProduct(id)}
                    className="grid h-6 w-6 place-items-center rounded-full text-[#c4201c] hover:bg-[#fdecec]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-xs font-bold">
            Page name
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="যেমন: Black Panjabi Meta Ad"
              className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm font-semibold"
              minLength={2}
            />
          </label>
          <label className="text-xs font-bold sm:w-52">
            Template
            <select
              value={
                createProductIds.length > 1
                  ? "collection"
                  : createProductIds.length === 1
                    ? "spotlight"
                    : newTemplate
              }
              onChange={(e) => setNewTemplate(e.target.value as LandingTemplate)}
              className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              disabled={createProductIds.length > 0}
            >
              {LANDING_TEMPLATES.map((t) => (
                <option key={t} value={t}>
                  {LANDING_TEMPLATE_META[t].label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 text-sm font-bold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-[var(--orange)]" />
            {creating ? "Creating..." : "Create Landing"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white" />
      ) : (
        <div className="grid gap-3">
          {pages.map((p) => (
            <article
              key={p.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#efe8de]">
                  {p.content.heroImageUrl ? (
                    <Image
                      src={p.content.heroImageUrl}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover object-top"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-[family-name:var(--font-head)] font-bold">
                      {p.name}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        p.status === "published"
                          ? "bg-[#e9f9ef] text-[#15803d]"
                          : "bg-[#fff5eb] text-[#9c4c00]"
                      }`}
                    >
                      {p.status}
                    </span>
                    <span className="text-[11px] text-[#6b645e]">
                      {LANDING_TEMPLATE_META[p.template].label}
                    </span>
                    {p.content.videoUrl ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#141414] px-2 py-0.5 text-[10px] font-bold text-[var(--orange)]">
                        <Video className="h-3 w-3" /> Video
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-[#6b645e]">/lp/{p.slug}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/lp/${p.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dcd4ca] px-3 py-1.5 text-xs font-bold"
                >
                  Preview <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => copyUrl(p.slug)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dcd4ca] px-3 py-1.5 text-xs font-bold"
                >
                  <Copy className="h-3 w-3" /> Copy Ad URL
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#141414] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <LayoutTemplate className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-3 py-1.5 text-xs font-bold text-[#c4201c]"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </article>
          ))}
          {pages.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#6b645e]">
              এখনো কোনো ল্যান্ডিং নেই। উপরে সার্চ করে নিজের মতো পণ্য Add করে Create চাপুন।
            </p>
          )}
        </div>
      )}

      {editing && (
        <div className="space-y-5 rounded-2xl border border-[#dcd4ca] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                Edit · {editing.name}
              </h2>
              <p className="text-xs text-[#6b645e]">
                Ads URL:{" "}
                <span className="font-mono font-semibold text-[#141414]">
                  /lp/{editing.slug}
                </span>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 text-xs font-bold"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5 text-[var(--orange)]" />
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Internal name">
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="URL slug (/lp/…)">
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 font-mono text-sm"
              />
            </Field>
            <Field label="Template">
              <select
                value={editing.template}
                onChange={(e) =>
                  setEditing({ ...editing, template: e.target.value as LandingTemplate })
                }
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              >
                {LANDING_TEMPLATES.map((t) => (
                  <option key={t} value={t}>
                    {LANDING_TEMPLATE_META[t].label} — {LANDING_TEMPLATE_META[t].blurb}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as "draft" | "published",
                  })
                }
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              >
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (live for ads)</option>
              </select>
            </Field>
            <Field label="SEO title (Google / Meta title · max ~60 chars)">
              <input
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                maxLength={80}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="SEO description (snippet · max ~155 chars)">
              <input
                value={editing.seoDescription}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                maxLength={180}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <div className="sm:col-span-2 rounded-xl border border-[#ece6de] bg-[#faf7f3] px-3 py-2.5 text-[11px] leading-relaxed text-[#5b534e]">
              <p className="font-bold text-[#141414]">Super SEO (auto)</p>
              <p className="mt-1">
                Canonical:{" "}
                <span className="font-mono text-[#141414]">
                  {typeof window !== "undefined"
                    ? `${window.location.origin}/lp/${editing.slug}`
                    : `/lp/${editing.slug}`}
                </span>
              </p>
              <p className="mt-0.5">
                Sitemap · robots · Open Graph · Twitter · JSON-LD (Product/FAQ) ·{" "}
                <span className="font-mono">/llms.txt</span> — published হলেই লাইভ।
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kicker">
              <input
                value={editing.content.kicker}
                onChange={(e) => patchContent({ kicker: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Badge">
              <input
                value={editing.content.badge}
                onChange={(e) => patchContent({ badge: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Headline">
              <input
                value={editing.content.headline}
                onChange={(e) => patchContent({ headline: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Hero price text (optional)">
              <input
                value={editing.content.priceLabel ?? ""}
                onChange={(e) => patchContent({ priceLabel: e.target.value })}
                placeholder="খালি = নিচের LP product price"
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Hero compare/MRP text (optional)">
              <input
                value={editing.content.compareAtLabel ?? ""}
                onChange={(e) => patchContent({ compareAtLabel: e.target.value })}
                placeholder="যেমন ৳3,500"
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Subheadline">
                <textarea
                  value={editing.content.subheadline}
                  onChange={(e) => patchContent({ subheadline: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-[#dcd4ca] px-3 py-2 text-sm"
                />
              </Field>
            </div>
            <Field label="Order button label">
              <input
                value={editing.content.primaryCtaLabel}
                onChange={(e) => patchContent({ primaryCtaLabel: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Order button link (এই পেজে রাখতে #order)">
              <input
                value={editing.content.primaryCtaHref}
                onChange={(e) => patchContent({ primaryCtaHref: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="WhatsApp button label">
              <input
                value={editing.content.secondaryCtaLabel}
                onChange={(e) => patchContent({ secondaryCtaLabel: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="WhatsApp prefill text">
              <input
                value={editing.content.whatsappText}
                onChange={(e) => patchContent({ whatsappText: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="Offer label (optional)">
              <input
                value={editing.content.offerLabel ?? ""}
                onChange={(e) => patchContent({ offerLabel: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
          </div>

          <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-4">
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#141414]">
              <Video className="h-3.5 w-3.5 text-[var(--orange)]" /> Video (YouTube / Vimeo / MP4)
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                value={editing.content.videoUrl ?? ""}
                onChange={(e) => patchContent({ videoUrl: e.target.value })}
                placeholder="https://youtube.com/watch?v=... or upload mp4"
                className="min-w-[220px] flex-1 rounded-lg border border-[#dcd4ca] bg-white px-3 py-2 font-mono text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-white px-3 py-2 text-xs font-bold">
                <Upload className="h-3.5 w-3.5" />
                Upload MP4
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = "";
                    if (file) void uploadMedia(file, "videoUrl");
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageSlot
              label="Hero image"
              url={editing.content.heroImageUrl}
              onFile={(f) => uploadMedia(f, "heroImageUrl")}
            />
            <ImageSlot
              label="Second image"
              url={editing.content.secondaryImageUrl}
              onFile={(f) => uploadMedia(f, "secondaryImageUrl")}
            />
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            {(
              [
                ["showStickyBar", "Sticky Order + WhatsApp bar"],
                ["showProducts", "Show products"],
                ["showWhatsapp", "WhatsApp band"],
                ["showVideo", "Show video"],
                ["showFaq", "FAQ"],
                ["showTrust", "Trust cards"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(editing.content[key])}
                  onChange={(e) => patchContent({ [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>

          <div className="space-y-3 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-4">
            <div>
              <p className="text-xs font-bold text-[#141414]">
                Products + LP-only price (শপ প্রাইস আলাদা থাকে)
              </p>
              <p className="mt-0.5 text-[11px] text-[#5b534e]">
                মেইন সাইটে নেই এমন নতুন পণ্য নিচে তৈরি করতে পারবেন (LP-only) — শুধু অ্যাড ল্যান্ডিংয়ে
                থাকবে। শপ প্রোডাক্টও সার্চ করে যোগ করা যাবে; LP দাম আলাদা।
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-dashed border-[var(--orange)]/40 bg-white p-3">
              <p className="text-xs font-bold text-[#9c4c00]">
                নতুন পণ্য (মেইন সাইটে দেখাবে না · শুধু এই ল্যান্ডিং)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-[10px] font-bold text-[#5b534e]">
                  নাম
                  <input
                    value={lpOnlyName}
                    onChange={(e) => setLpOnlyName(e.target.value)}
                    placeholder="যেমন: Black Panjabi Ad Special"
                    className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm"
                  />
                </label>
                <label className="text-[10px] font-bold text-[#5b534e]">
                  দাম (৳)
                  <input
                    type="number"
                    min={1}
                    value={lpOnlyPrice}
                    onChange={(e) => setLpOnlyPrice(e.target.value)}
                    placeholder="2450"
                    className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm font-bold"
                  />
                </label>
                <label className="text-[10px] font-bold text-[#5b534e]">
                  ক্যাটাগরি
                  <select
                    value={lpOnlyCategory}
                    onChange={(e) =>
                      setLpOnlyCategory(e.target.value as "panjabi" | "emirati-thobe")
                    }
                    className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm"
                  >
                    <option value="panjabi">পাঞ্জাবি</option>
                    <option value="emirati-thobe">ইমিরাতি থোব</option>
                  </select>
                </label>
                <label className="text-[10px] font-bold text-[#5b534e]">
                  প্রতি সাইজে স্টক
                  <input
                    type="number"
                    min={0}
                    value={lpOnlyStock}
                    onChange={(e) => setLpOnlyStock(e.target.value)}
                    className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] px-3 py-2 text-xs font-bold">
                  <Upload className="h-3.5 w-3.5" />
                  {lpOnlyImage ? "ছবি চেঞ্জ" : "ছবি আপলোড *"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (file) void uploadLpOnlyImage(file);
                    }}
                  />
                </label>
                {lpOnlyImage ? (
                  <span className="relative h-10 w-8 overflow-hidden rounded border border-[#dcd4ca]">
                    <Image src={lpOnlyImage} alt="" fill className="object-cover object-top" />
                  </span>
                ) : null}
                <button
                  type="button"
                  disabled={creatingLpProduct}
                  onClick={() => void createLandingOnlyProduct()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-3 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--orange)]" />
                  {creatingLpProduct ? "Creating..." : "Create LP-only product"}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1 text-xs font-bold">
                Search & add product
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="নাম দিয়ে সার্চ..."
                  className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] bg-white px-3 text-sm"
                />
              </label>
              <label className="min-w-0 flex-[1.4] text-xs font-bold">
                Product
                <select
                  value={addProductId}
                  onChange={(e) => setAddProductId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] bg-white px-3 text-sm"
                >
                  <option value="">— সিলেক্ট করুন —</option>
                  {products
                    .filter((p) => !editing.productIds.includes(p.id))
                    .filter((p) => {
                      const q = productSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.nameBn.toLowerCase().includes(q) ||
                        p.slug.toLowerCase().includes(q) ||
                        p.categorySlug.toLowerCase().includes(q)
                      );
                    })
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.isLandingOnly ? "[LP-only] " : ""}
                        {p.nameBn} · {formatBdtEn(p.price)}
                      </option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                disabled={!addProductId}
                onClick={() => addProductToLanding(addProductId)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 text-xs font-bold text-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--orange)]" /> Add product
              </button>
            </div>

            {editing.productIds.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#dcd4ca] bg-white px-3 py-6 text-center text-xs text-[#5b534e]">
                এখনো কোনো প্রোডাক্ট নেই — উপরে থেকে অ্যাড করুন।
              </p>
            ) : (
              <div className="space-y-2">
                {editing.productIds.map((id, index) => {
                  const p = products.find((x) => x.id === id);
                  if (!p) return null;
                  const offer = (editing.content.productOffers ?? []).find(
                    (o) => o.productId === id
                  );
                  return (
                    <div
                      key={id}
                      className="grid gap-3 rounded-xl border border-[#dcd4ca] bg-white p-3 sm:grid-cols-[64px_1fr_auto]"
                    >
                      <span className="relative mx-auto block h-16 w-12 overflow-hidden rounded-lg bg-[#efe8de] sm:mx-0">
                        {p.cardImageUrl ? (
                          <Image
                            src={p.cardImageUrl}
                            alt=""
                            fill
                            className="object-cover object-top"
                          />
                        ) : null}
                      </span>
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold">{p.nameBn}</p>
                          {index === 0 ? (
                            <span className="rounded-full bg-[var(--orange)]/15 px-2 py-0.5 text-[10px] font-bold text-[#9c4c00]">
                              Hero
                            </span>
                          ) : null}
                          <span className="text-[11px] text-[#5b534e]">
                            {p.isLandingOnly ? "LP-only base" : "Shop"}: {formatBdtEn(p.price)}
                          </span>
                          {p.isLandingOnly ? (
                            <span className="rounded-full bg-[#141414] px-2 py-0.5 text-[10px] font-bold text-[var(--orange)]">
                              মেইন সাইটে নেই
                            </span>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[10px] font-bold text-[#5b534e]">
                            LP price (অ্যাড দাম)
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={offer?.price ?? p.price}
                              onChange={(e) => {
                                const n = Number(e.target.value);
                                patchProductOffer(id, {
                                  price: Number.isFinite(n) && n > 0 ? Math.round(n) : p.price,
                                });
                              }}
                              className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm font-bold"
                            />
                          </label>
                          <label className="text-[10px] font-bold text-[#5b534e]">
                            Compare / আগের দাম (optional)
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={offer?.compareAtPrice ?? ""}
                              placeholder="strikethrough"
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                if (!raw) {
                                  patchProductOffer(id, { compareAtPrice: null });
                                  return;
                                }
                                const n = Number(raw);
                                patchProductOffer(id, {
                                  compareAtPrice:
                                    Number.isFinite(n) && n > 0 ? Math.round(n) : undefined,
                                });
                              }}
                              className="mt-0.5 h-9 w-full rounded-lg border border-[#dcd4ca] px-2 text-sm"
                            />
                          </label>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeProductFromLanding(id)}
                        className="inline-flex h-9 items-center justify-center gap-1 self-start rounded-lg border border-[#f3c4c2] px-3 text-[11px] font-bold text-[#c4201c]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold">FAQ (optional)</p>
            {(editing.content.faq ?? []).map((item, idx) => (
              <div key={`${item.q}-${idx}`} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input
                  value={item.q}
                  placeholder="Question"
                  onChange={(e) => {
                    const faq = [...editing.content.faq];
                    faq[idx] = { ...item, q: e.target.value };
                    patchContent({ faq });
                  }}
                  className="h-9 rounded-lg border border-[#dcd4ca] px-2 text-sm"
                />
                <input
                  value={item.a}
                  placeholder="Answer"
                  onChange={(e) => {
                    const faq = [...editing.content.faq];
                    faq[idx] = { ...item, a: e.target.value };
                    patchContent({ faq });
                  }}
                  className="h-9 rounded-lg border border-[#dcd4ca] px-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchContent({ faq: editing.content.faq.filter((_, i) => i !== idx) })
                  }
                  className="text-xs font-bold text-[#c4201c]"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                patchContent({
                  faq: [...(editing.content.faq ?? []), { q: "", a: "" }],
                })
              }
              className="text-xs font-bold text-[#9c4c00]"
            >
              + Add FAQ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-bold">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function ImageSlot({
  label,
  url,
  onFile,
}: {
  label: string;
  url: string;
  onFile: (file: File) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold">{label}</p>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#ece6de] bg-[#faf7f3]">
        {url ? <Image src={url} alt="" fill className="object-contain" /> : null}
      </div>
      <label className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] px-3 py-1.5 text-xs font-bold">
        <Upload className="h-3.5 w-3.5" />
        Upload
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
          }}
        />
      </label>
    </div>
  );
}
