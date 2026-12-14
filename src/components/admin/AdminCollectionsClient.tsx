"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  FolderPlus,
  Layers,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { ShopCollectionRecord } from "@/features/shop-collections/queries";

interface CatalogOption {
  id: string;
  nameBn: string;
  slug: string;
  cardImageUrl: string;
  categorySlug: string;
  price: number;
}

type EditableCollection = Omit<ShopCollectionRecord, "createdAt" | "updatedAt"> & {
  createdAt?: string;
  updatedAt?: string;
};

export function AdminCollectionsClient() {
  const searchParams = useSearchParams();
  const editQueryId = searchParams.get("edit");
  const [collections, setCollections] = useState<EditableCollection[]>([]);
  const [products, setProducts] = useState<CatalogOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<EditableCollection | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [productFilter, setProductFilter] = useState("");

  const load = useCallback(async () => {
    const [colRes, prodRes] = await Promise.all([
      fetch("/api/admin/collections"),
      fetch("/api/admin/products"),
    ]);
    const colJson = (await colRes.json()) as {
      collections?: EditableCollection[];
      error?: string;
    };
    const prodJson = (await prodRes.json()) as { items?: CatalogOption[]; error?: string };
    if (!colRes.ok) {
      setErr(colJson.error ?? "Failed to load collections.");
      return;
    }
    const list = colJson.collections ?? [];
    setCollections(list);
    setProducts(prodJson.items ?? []);
    return list;
  }, []);

  useEffect(() => {
    load()
      .then((list) => {
        if (!list) return;
        if (editQueryId) {
          const match = list.find((c) => c.id === editQueryId);
          if (match) setEditing({ ...match, productIds: match.productIds ?? [] });
        }
      })
      .catch(() => setErr("Network error."))
      .finally(() => setLoading(false));
  }, [load, editQueryId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          nameBn: newName.trim(),
          navLabel: newName.trim(),
          status: "published",
          showInNav: true,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        collection?: EditableCollection;
      };
      if (!res.ok) {
        setErr(data.error ?? "Create failed.");
        return;
      }
      setNewName("");
      await load();
      if (data.collection) {
        setEditing({
          ...data.collection,
          productIds: data.collection.productIds ?? [],
        });
      }
      setMsg("কালেকশন তৈরি হয়েছে। প্রোডাক্ট যোগ করে Save করুন — ন্যাভ ও সাইটে দেখাবে।");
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
      const res = await fetch(`/api/admin/collections/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          nameBn: editing.nameBn,
          descriptionBn: editing.descriptionBn,
          slug: editing.slug,
          status: editing.status,
          showInNav: editing.showInNav,
          navLabel: editing.navLabel,
          navOrder: editing.navOrder,
          heroImageUrl: editing.heroImageUrl,
          seoTitle: editing.seoTitle,
          seoDescription: editing.seoDescription,
          productIds: editing.productIds,
        }),
      });
      const data = (await res.json()) as { error?: string; collection?: EditableCollection };
      if (!res.ok) {
        setErr(data.error ?? "Save failed.");
        return;
      }
      await load();
      if (data.collection) setEditing({ ...data.collection, productIds: data.collection.productIds ?? [] });
      setMsg("সেভ হয়েছে। পাবলিশড থাকলে সাইট ও ন্যাভবার আপডেট হয়েছে।");
    } catch {
      setErr("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(collection: EditableCollection) {
    if (
      !window.confirm(
        `"${collection.name}" পুরো সাইট, ন্যাভবার ও অ্যাডমিন থেকে মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/collections/${collection.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setErr(data.error ?? "Delete failed.");
        return;
      }
      if (editing?.id === collection.id) setEditing(null);
      await load();
      setMsg(data.message ?? "Deleted.");
    } catch {
      setErr("Delete failed.");
    }
  }

  async function uploadHero(file: File) {
    setUploading(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setErr(data.error ?? "Upload failed.");
        return;
      }
      setEditing((prev) => (prev ? { ...prev, heroImageUrl: data.url! } : prev));
      setMsg("ইমেজ আপলোড হয়েছে — Save করুন।");
    } catch {
      setErr("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function toggleProduct(id: string) {
    setEditing((prev) => {
      if (!prev) return prev;
      const has = prev.productIds.includes(id);
      return {
        ...prev,
        productIds: has
          ? prev.productIds.filter((x) => x !== id)
          : [...prev.productIds, id],
      };
    });
  }

  const filteredProducts = products.filter((p) => {
    const q = productFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameBn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.categorySlug.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#e8dfd4] bg-white p-10 text-center text-sm text-[#6b6158]">
        কালেকশন লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            Merchandising Pages
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-head)] text-3xl font-bold text-[#141414]">
            Shop Collections
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6b6158]">
            New Arrivals / Panjabi-এর মতো নতুন পেজ বানান (যেমন Shirt, Eid Drop)। পাবলিশ করলে
            স্টোর ন্যাভ ও{" "}
            <code className="rounded bg-[#f4f1ec] px-1.5 py-0.5 text-xs">/c/your-slug</code>{" "}
            পেজে দেখাবে। চাইলে এক ক্লিকে পুরো সাইট থেকে ডিলিট।
          </p>
        </div>
      </header>

      {(err || msg) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            err
              ? "border-[#c62828]/30 bg-[#fff5f5] text-[#9f1d1d]"
              : "border-[#15803d]/25 bg-[#f0fdf4] text-[#14532d]"
          }`}
        >
          {err ?? msg}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e8dfd4] bg-white p-4 shadow-sm"
      >
        <label className="grid min-w-[240px] flex-1 gap-1 text-xs font-bold text-[#5b534e]">
          নতুন কালেকশনের নাম
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="যেমন: Premium Shirt / ঈদ কালেকশন"
            className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2.5 text-sm font-semibold text-[#141414]"
          />
        </label>
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-5 py-2.5 font-[family-name:var(--font-head)] text-sm font-bold text-white disabled:opacity-50"
        >
          <FolderPlus className="h-4 w-4 text-[var(--orange)]" />
          {creating ? "Creating..." : "Create Collection"}
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="space-y-2">
          {collections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dcd4ca] bg-[#faf7f3] p-8 text-center text-sm text-[#6b6158]">
              এখনো কোনো কাস্টম কালেকশন নেই। উপরে নাম দিয়ে তৈরি করুন।
            </div>
          ) : (
            collections.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setEditing({ ...c, productIds: c.productIds ?? [] })}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left transition-all ${
                  editing?.id === c.id
                    ? "border-[var(--orange)] bg-[#fff8f0] shadow-sm"
                    : "border-[#e8dfd4] bg-white hover:border-[#d0c4b4]"
                }`}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#161412] text-[var(--orange)]">
                  {c.heroImageUrl ? (
                    <Image
                      src={c.heroImageUrl}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Layers className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-[family-name:var(--font-head)] text-sm font-bold text-[#141414]">
                    {c.nameBn || c.name}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6b6158]">
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-bold ${
                        c.status === "published"
                          ? "bg-[#e9f9ef] text-[#14532d]"
                          : "bg-[#f4f1ec] text-[#6b6158]"
                      }`}
                    >
                      {c.status === "published" ? "Published" : "Draft"}
                    </span>
                    {c.showInNav && (
                      <span className="rounded-full bg-[#fff2e4] px-1.5 py-0.5 font-bold text-[#9c4c00]">
                        Nav
                      </span>
                    )}
                    <span>{c.productIds?.length ?? 0} products</span>
                  </span>
                </span>
              </button>
            ))
          )}
        </aside>

        {editing ? (
          <section className="space-y-5 rounded-2xl border border-[#e8dfd4] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece6de] pb-4">
              <div>
                <h2 className="font-[family-name:var(--font-head)] text-xl font-bold text-[#141414]">
                  {editing.nameBn || editing.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#6b6158]">
                  Public URL:{" "}
                  <Link
                    href={`/c/${editing.slug}`}
                    target="_blank"
                    className="font-semibold text-[var(--orange)] hover:underline"
                  >
                    /c/{editing.slug}
                  </Link>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/c/${editing.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd4ca] px-3 py-2 text-xs font-bold hover:border-[var(--orange)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Preview
                </Link>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5 text-[var(--orange)]" />
                  {saving ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(editing)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#c62828]/35 bg-[#fff5f5] px-3 py-2 text-xs font-bold text-[#c62828] hover:bg-[#c62828] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                Display name (EN)
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                বাংলা নাম
                <input
                  value={editing.nameBn}
                  onChange={(e) => setEditing({ ...editing, nameBn: e.target.value })}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                URL slug
                <input
                  value={editing.slug}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                    })
                  }
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 font-mono text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                Navbar label
                <input
                  value={editing.navLabel}
                  onChange={(e) => setEditing({ ...editing, navLabel: e.target.value })}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e] sm:col-span-2">
                Description (বাংলা)
                <textarea
                  value={editing.descriptionBn}
                  onChange={(e) =>
                    setEditing({ ...editing, descriptionBn: e.target.value })
                  }
                  rows={2}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                SEO title
                <input
                  value={editing.seoTitle}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e]">
                Nav order
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={editing.navOrder}
                  onChange={(e) =>
                    setEditing({ ...editing, navOrder: Number(e.target.value) || 0 })
                  }
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs font-bold text-[#5b534e] sm:col-span-2">
                SEO description
                <textarea
                  value={editing.seoDescription}
                  onChange={(e) =>
                    setEditing({ ...editing, seoDescription: e.target.value })
                  }
                  rows={2}
                  className="rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={editing.status === "published"}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.checked ? "published" : "draft",
                    })
                  }
                  className="h-4 w-4 accent-[var(--orange)]"
                />
                Published (লাইভ সাইটে দেখাবে)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={editing.showInNav}
                  onChange={(e) =>
                    setEditing({ ...editing, showInNav: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--orange)]"
                />
                Show in storefront navbar
              </label>
            </div>

            <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3">
              <p className="mb-2 text-xs font-bold text-[#5b534e]">Hero / cover image</p>
              <div className="flex flex-wrap items-center gap-3">
                {editing.heroImageUrl ? (
                  <div className="relative h-20 w-16 overflow-hidden rounded-lg border border-[#dcd4ca] bg-white">
                    <Image
                      src={editing.heroImageUrl}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover object-top"
                    />
                  </div>
                ) : null}
                <input
                  value={editing.heroImageUrl}
                  onChange={(e) =>
                    setEditing({ ...editing, heroImageUrl: e.target.value })
                  }
                  placeholder="Image URL or upload"
                  className="min-w-[200px] flex-1 rounded-xl border border-[#dcd4ca] bg-white px-3 py-2 font-mono text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-white px-3 py-2 text-xs font-bold hover:border-[var(--orange)]">
                  <Upload className="h-3.5 w-3.5 text-[var(--orange)]" />
                  {uploading ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (f) void uploadHero(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-[family-name:var(--font-head)] text-sm font-bold text-[#141414]">
                  Products on this page ({editing.productIds.length})
                </p>
                <input
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  placeholder="Search products..."
                  className="w-48 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="grid max-h-[380px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {filteredProducts.map((p) => {
                  const checked = editing.productIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p.id)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                        checked
                          ? "border-[var(--orange)] bg-[#fff8f0]"
                          : "border-[#ece6de] bg-[#faf7f3] hover:border-[#d0c4b4]"
                      }`}
                    >
                      <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-[#efe8de]">
                        <Image
                          src={p.cardImageUrl}
                          alt=""
                          fill
                          unoptimized
                          className="object-cover object-top"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-[#141414]">
                          {p.nameBn}
                        </span>
                        <span className="text-[10px] text-[#6b6158]">{p.categorySlug}</span>
                      </span>
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                          checked ? "bg-[var(--orange)] text-white" : "bg-white text-[#9e958d]"
                        }`}
                      >
                        {checked ? "✓" : <Plus className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#dcd4ca] bg-[#faf7f3] p-10 text-center">
            <Layers className="mb-3 h-10 w-10 text-[var(--orange)]" />
            <p className="font-[family-name:var(--font-head)] text-lg font-bold text-[#141414]">
              একটি কালেকশন সিলেক্ট করুন
            </p>
            <p className="mt-1 max-w-sm text-sm text-[#6b6158]">
              বাম পাশ থেকে এডিট করুন, অথবা উপরে নতুন কালেকশন তৈরি করুন।
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
