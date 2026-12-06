"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { StorefrontCmsConfig } from "@/features/cms/schema";

interface AdminCmsClientProps {
  isAdmin: boolean;
}

export function AdminCmsClient({ isAdmin }: AdminCmsClientProps) {
  const [cms, setCms] = useState<StorefrontCmsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/cms")
      .then(async (res) => {
        const json = (await res.json()) as { cms?: StorefrontCmsConfig; error?: string };
        if (!active) return;
        if (!res.ok || !json.cms) {
          setErr(json.error ?? "ওয়েবসাইট কনটেন্ট লোড করা যায়নি।");
          return;
        }
        setCms(json.cms);
      })
      .catch(() => {
        if (active) setErr("নেটওয়ার্ক সমস্যা।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!cms || saving) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cms),
      });
      const json = (await res.json()) as {
        cms?: StorefrontCmsConfig;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setErr(json.error ?? "সংরক্ষণ করা যায়নি।");
        return;
      }
      if (json.cms) setCms(json.cms);
      setMsg(json.message ?? "ডাটাবেজে সংরক্ষিত হয়েছে!");
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !cms) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" />;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            ওয়েবসাইট কনটেন্ট ম্যানেজমেন্ট (Database CMS)
          </h1>
          <p className="text-sm text-[#5b534e]">
            About Us, Brand Pillars, Hero, Hanger Rack, FAQ, ফোন ও ঠিকানা — সবকিছু এখান থেকেই সরাসরি পরিবর্তন করুন (ডাটাবেজে সেভ হয়)।
          </p>
        </div>

        {isAdmin && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-5 py-2.5 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4 text-[var(--orange)]" />
            {saving ? "সেভ হচ্ছে..." : "সব পরিবর্তন সেভ করুন"}
          </button>
        )}
      </div>

      {msg && (
        <div role="status" className="rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="rounded-xl border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {err}
        </div>
      )}

      {/* 1. Brand, Contact & Header */}
      <section className="space-y-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
        <h2 className="border-b border-[#ece6de] pb-2 font-[family-name:var(--font-head)] text-lg font-bold">
          ১. ব্র্যান্ড, যোগাযোগ ও ডেলিভারি তথ্য
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold">
            ব্র্যান্ড নাম
            <input
              required
              value={cms.brandName}
              onChange={(e) => setCms({ ...cms, brandName: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হটলাইন নম্বর (ডিসপ্লে)
            <input
              required
              value={cms.phoneDisplay}
              onChange={(e) => setCms({ ...cms, phoneDisplay: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            WhatsApp নম্বর (880 সহ)
            <input
              required
              value={cms.whatsappNumber}
              onChange={(e) => setCms({ ...cms, whatsappNumber: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            ঠিকানা (বাংলা)
            <input
              required
              value={cms.addressBn}
              onChange={(e) => setCms({ ...cms, addressBn: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            ঠিকানা (ইংরেজি - ফুটার)
            <input
              required
              value={cms.addressEn}
              onChange={(e) => setCms({ ...cms, addressEn: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            টপ অ্যানাউন্সমেন্ট বার
            <input
              required
              value={cms.topAnnouncementText}
              onChange={(e) => setCms({ ...cms, topAnnouncementText: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            ঢাকায় ডেলিভারি সময়
            <input
              required
              value={cms.deliveryEtaDhakaBn}
              onChange={(e) => setCms({ ...cms, deliveryEtaDhakaBn: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            ঢাকার বাইরে ডেলিভারি সময়
            <input
              required
              value={cms.deliveryEtaOutsideBn}
              onChange={(e) => setCms({ ...cms, deliveryEtaOutsideBn: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            সাইজ বদলের সময়সীমা (দিন)
            <input
              type="number"
              min={1}
              max={60}
              required
              value={cms.sizeExchangeDays}
              onChange={(e) => setCms({ ...cms, sizeExchangeDays: Number(e.target.value) || 3 })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
        </div>
      </section>

      {/* 2. About Us & Brand Pillars */}
      <section className="space-y-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
        <h2 className="border-b border-[#ece6de] pb-2 font-[family-name:var(--font-head)] text-lg font-bold">
          ২. আমাদের সম্পর্কে (About Us) ও ব্র্যান্ড পিলারসমূহ
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold">
            কিকার (ইংরেজি/ট্যাগ)
            <input
              required
              value={cms.aboutKicker}
              onChange={(e) => setCms({ ...cms, aboutKicker: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হিরো শিরোনাম (হাইলাইট অংশ)
            <input
              required
              value={cms.aboutHeroHeadlineAccent}
              onChange={(e) => setCms({ ...cms, aboutHeroHeadlineAccent: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হিরো শিরোনাম (শুরুর অংশ)
            <input
              required
              value={cms.aboutHeroHeadlineLead}
              onChange={(e) => setCms({ ...cms, aboutHeroHeadlineLead: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হিরো শিরোনাম (শেষ অংশ)
            <input
              value={cms.aboutHeroHeadlineTail}
              onChange={(e) => setCms({ ...cms, aboutHeroHeadlineTail: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
        </div>

        <label className="grid gap-1 text-xs font-semibold">
          About Hero বিবরণ
          <textarea
            rows={2}
            required
            value={cms.aboutHeroBody}
            onChange={(e) => setCms({ ...cms, aboutHeroBody: e.target.value })}
            className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold">
            স্টোরি শিরোনাম
            <input
              required
              value={cms.aboutStoryTitle}
              onChange={(e) => setCms({ ...cms, aboutStoryTitle: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            পিলার সেকশন শিরোনাম
            <input
              required
              value={cms.aboutPillarsTitle}
              onChange={(e) => setCms({ ...cms, aboutPillarsTitle: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            স্টোরি অনুচ্ছেদ ১
            <textarea
              rows={3}
              required
              value={cms.aboutStoryParagraph1}
              onChange={(e) => setCms({ ...cms, aboutStoryParagraph1: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            স্টোরি অনুচ্ছেদ ২
            <textarea
              rows={3}
              required
              value={cms.aboutStoryParagraph2}
              onChange={(e) => setCms({ ...cms, aboutStoryParagraph2: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
        </div>

        {/* Dynamic Brand Pillars List */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#5b534e] uppercase">
              ব্র্যান্ড পিলারসমূহ ({cms.brandPillars.length})
            </h3>
            {cms.brandPillars.length < 8 && (
              <button
                type="button"
                onClick={() =>
                  setCms({
                    ...cms,
                    brandPillars: [
                      ...cms.brandPillars,
                      { num: `০${cms.brandPillars.length + 1}`, title: "", body: "" },
                    ],
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
              >
                <Plus className="h-3.5 w-3.5" /> পিলার যোগ
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {cms.brandPillars.map((p, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    required
                    value={p.num}
                    onChange={(e) => {
                      const next = [...cms.brandPillars];
                      next[idx] = { ...next[idx], num: e.target.value };
                      setCms({ ...cms, brandPillars: next });
                    }}
                    className="w-16 rounded border border-[#dcd4ca] bg-white px-2 py-1 text-xs font-bold"
                  />
                  <input
                    required
                    value={p.title}
                    onChange={(e) => {
                      const next = [...cms.brandPillars];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setCms({ ...cms, brandPillars: next });
                    }}
                    placeholder="শিরোনাম"
                    className="flex-1 rounded border border-[#dcd4ca] bg-white px-2.5 py-1 text-xs font-bold"
                  />
                  {cms.brandPillars.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = cms.brandPillars.filter((_, i) => i !== idx);
                        setCms({ ...cms, brandPillars: next });
                      }}
                      className="cursor-pointer p-1 text-[#c4201c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  required
                  value={p.body}
                  onChange={(e) => {
                    const next = [...cms.brandPillars];
                    next[idx] = { ...next[idx], body: e.target.value };
                    setCms({ ...cms, brandPillars: next });
                  }}
                  placeholder="বিস্তারিত..."
                  className="w-full rounded border border-[#dcd4ca] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Hero Banner & Hanger Rack Copy */}
      <section className="space-y-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
        <h2 className="border-b border-[#ece6de] pb-2 font-[family-name:var(--font-head)] text-lg font-bold">
          ৩. হোমপেজ হিরো, হ্যাঙ্গার রেইল ও ফুটার
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs font-semibold">
            হিরো শিরোনাম লাইন ১
            <input
              required
              value={cms.heroHeadlineLine1}
              onChange={(e) => setCms({ ...cms, heroHeadlineLine1: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হিরো শিরোনাম লাইন ২
            <input
              required
              value={cms.heroHeadlineLine2}
              onChange={(e) => setCms({ ...cms, heroHeadlineLine2: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হিরো বাটন লেখা
            <input
              required
              value={cms.heroPrimaryCtaLabel}
              onChange={(e) => setCms({ ...cms, heroPrimaryCtaLabel: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            হ্যাঙ্গার সেকশন শিরোনাম
            <input
              required
              value={cms.hangerTitle}
              onChange={(e) => setCms({ ...cms, hangerTitle: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold sm:col-span-2">
            হিরো সাব-টাইটেল
            <input
              required
              value={cms.heroSubcopy}
              onChange={(e) => setCms({ ...cms, heroSubcopy: e.target.value })}
              className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
            />
          </label>
        </div>

        <label className="grid gap-1 text-xs font-semibold">
          স্ক্রলিং মার্কি লাইন (প্রতি লাইনে একটি)
          <textarea
            rows={4}
            value={cms.marqueeItems.join("\n")}
            onChange={(e) =>
              setCms({
                ...cms,
                marqueeItems: e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
          />
        </label>

        <label className="grid gap-1 text-xs font-semibold">
          ফুটার বর্ণনা
          <textarea
            rows={2}
            required
            value={cms.footerDescription}
            onChange={(e) => setCms({ ...cms, footerDescription: e.target.value })}
            className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-sm font-normal"
          />
        </label>
      </section>

      {/* 4. FAQ Accordion */}
      <section className="space-y-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#ece6de] pb-2">
          <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
            ৪. সচরাচর জিজ্ঞাসা (FAQ)
          </h2>
          {cms.faqItems.length < 12 && (
            <button
              type="button"
              onClick={() =>
                setCms({
                  ...cms,
                  faqItems: [...cms.faqItems, { q: "", a: "" }],
                })
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
            >
              <Plus className="h-3.5 w-3.5" /> FAQ যোগ
            </button>
          )}
        </div>

        <div className="space-y-3">
          {cms.faqItems.map((item, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5"
            >
              <div className="flex items-center gap-2">
                <input
                  required
                  value={item.q}
                  onChange={(e) => {
                    const next = [...cms.faqItems];
                    next[idx] = { ...next[idx], q: e.target.value };
                    setCms({ ...cms, faqItems: next });
                  }}
                  placeholder="প্রশ্ন..."
                  className="flex-1 rounded border border-[#dcd4ca] bg-white px-3 py-1.5 text-sm font-semibold"
                />
                {cms.faqItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCms({
                        ...cms,
                        faqItems: cms.faqItems.filter((_, i) => i !== idx),
                      })
                    }
                    className="cursor-pointer p-1 text-[#c4201c]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                required
                value={item.a}
                onChange={(e) => {
                  const next = [...cms.faqItems];
                  next[idx] = { ...next[idx], a: e.target.value };
                  setCms({ ...cms, faqItems: next });
                }}
                placeholder="উত্তর..."
                className="w-full rounded border border-[#dcd4ca] bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      {isAdmin && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4 text-[var(--orange)]" />
            {saving ? "সেভ হচ্ছে..." : "সব পরিবর্তন সেভ করুন"}
          </button>
        </div>
      )}
    </form>
  );
}
