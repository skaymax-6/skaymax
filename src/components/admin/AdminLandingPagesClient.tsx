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
  Trash2,
  Upload,
} from "lucide-react";
import type { LandingPageRecord } from "@/features/landing-pages/queries";
import {
  LANDING_TEMPLATE_META,
  LANDING_TEMPLATES,
  type LandingPageContent,
  type LandingTemplate,
} from "@/features/landing-pages/schema";

interface CatalogOption {
  id: string;
  nameBn: string;
  slug: string;
  cardImageUrl: string;
  categorySlug: string;
}

export function AdminLandingPagesClient() {
  const [pages, setPages] = useState<LandingPageRecord[]>([]);
  const [products, setProducts] = useState<CatalogOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newTemplate, setNewTemplate] = useState<LandingTemplate>("editorial");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LandingPageRecord | null>(null);
  const [saving, setSaving] = useState(false);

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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/landing-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), template: newTemplate }),
      });
      const data = (await res.json()) as { error?: string; page?: { id: string } };
      if (!res.ok) {
        setErr(data.error ?? "Create failed.");
        return;
      }
      setNewName("");
      await load();
      const created = (await (await fetch("/api/admin/landing-pages")).json()) as {
        pages?: LandingPageRecord[];
      };
      const match = created.pages?.find((p) => p.id === data.page?.id);
      if (match) setEditing(match);
      setMsg("Landing page created. Customize and publish.");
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
      setMsg(`Saved. Live URL: /lp/${editing.slug}`);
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
      setMsg("Landing page deleted.");
    } catch {
      setErr("Delete failed.");
    }
  }

  async function uploadHero(file: File, field: "heroImageUrl" | "secondaryImageUrl") {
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
    setMsg("Image uploaded. Click Save.");
  }

  function patchContent(patch: Partial<LandingPageContent>) {
    if (!editing) return;
    setEditing({ ...editing, content: { ...editing.content, ...patch } });
  }

  function toggleProduct(id: string) {
    if (!editing) return;
    const has = editing.productIds.includes(id);
    setEditing({
      ...editing,
      productIds: has ? editing.productIds.filter((x) => x !== id) : [...editing.productIds, id],
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
          Performance Marketing
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold">
          Unlimited Landing Pages
        </h1>
        <p className="mt-1 max-w-[62ch] text-sm text-[#5b534e]">
          যে নাম দেবেন সেই নামেই পেজ তৈরি হবে। Ads, Boost, WhatsApp ক্যাম্পেইন — প্রতিটির জন্য আলাদা URL,
          টেমপ্লেট, ছবি, পণ্য ও CTA অ্যাডমিন থেকে সেট করুন।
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
        className="flex flex-col gap-3 rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-end"
      >
        <label className="min-w-0 flex-1 text-xs font-bold">
          New page name
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="যেমন: Eid Black Panjabi / কালো পাঞ্জাবি অফার"
            className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm font-semibold"
            required
            minLength={2}
          />
        </label>
        <label className="text-xs font-bold sm:w-56">
          Template
          <select
            value={newTemplate}
            onChange={(e) => setNewTemplate(e.target.value as LandingTemplate)}
            className="mt-1 h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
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
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#141414] px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create
        </button>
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
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-[family-name:var(--font-head)] font-bold">{p.name}</h2>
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
                </div>
                <p className="mt-0.5 font-mono text-xs text-[#6b645e]">/lp/{p.slug}</p>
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
                  onClick={() => {
                    void navigator.clipboard.writeText(`${window.location.origin}/lp/${p.slug}`);
                    setMsg("URL copied.");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dcd4ca] px-3 py-1.5 text-xs font-bold"
                >
                  <Copy className="h-3 w-3" /> Copy URL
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
              এখনো কোনো ল্যান্ডিং পেজ নেই। উপরে নাম দিয়ে Create চাপুন।
            </p>
          )}
        </div>
      )}

      {editing && (
        <div className="space-y-5 rounded-2xl border border-[#dcd4ca] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">Edit · {editing.name}</h2>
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141414] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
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
                <option value="published">Published (live)</option>
              </select>
            </Field>
            <Field label="SEO title">
              <input
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
            <Field label="SEO description">
              <input
                value={editing.seoDescription}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                className="h-10 w-full rounded-lg border border-[#dcd4ca] px-3 text-sm"
              />
            </Field>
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
            <Field label="Primary CTA label">
              <input
                value={editing.content.primaryCtaLabel}
                onChange={(e) => patchContent({ primaryCtaLabel: e.target.value })}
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
            <Field label="Primary CTA link">
              <input
                value={editing.content.primaryCtaHref}
                onChange={(e) => patchContent({ primaryCtaHref: e.target.value })}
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageSlot
              label="Hero image"
              url={editing.content.heroImageUrl}
              onFile={(f) => uploadHero(f, "heroImageUrl")}
            />
            <ImageSlot
              label="Second image"
              url={editing.content.secondaryImageUrl}
              onFile={(f) => uploadHero(f, "secondaryImageUrl")}
            />
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            {(
              [
                ["showProducts", "Show products"],
                ["showWhatsapp", "WhatsApp band"],
                ["showFaq", "FAQ"],
                ["showTrust", "Trust cards"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editing.content[key]}
                  onChange={(e) => patchContent({ [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>

          <div>
            <p className="mb-2 text-xs font-bold">Products on this landing page</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
              {products.map((p) => {
                const on = editing.productIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProduct(p.id)}
                    className={`overflow-hidden rounded-lg border text-left ${
                      on ? "border-[var(--orange)] ring-2 ring-[var(--orange)]" : "border-[#ece6de]"
                    }`}
                  >
                    <span className="relative block aspect-[3/4] bg-[#efe8de]">
                      {p.cardImageUrl && (
                        <Image src={p.cardImageUrl} alt="" fill className="object-cover object-top" />
                      )}
                    </span>
                    <span className="block truncate px-1.5 py-1 text-[10px] font-bold">{p.nameBn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold">FAQ (optional)</p>
            {editing.content.faq.map((item, idx) => (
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
                  faq: [...editing.content.faq, { q: "", a: "" }],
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
