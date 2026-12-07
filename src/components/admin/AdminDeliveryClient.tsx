"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, MapPin, Save, Truck } from "lucide-react";
import { CATALOG_PRICES_BDT } from "@/lib/config/business";
import { formatBdtEn } from "@/lib/money";

interface AdminDeliveryClientProps {
  isAdmin: boolean;
}

const FEE_PRESETS = [0, 60, 70, 80, 100, 120, 130, 150] as const;

export function AdminDeliveryClient({ isAdmin }: AdminDeliveryClientProps) {
  const [dhakaFee, setDhakaFee] = useState(120);
  const [outsideFee, setOutsideFee] = useState(120);
  const [etaDhaka, setEtaDhaka] = useState("১–২ দিন");
  const [etaOutside, setEtaOutside] = useState("৩–৪ দিন");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(async (res) => {
        const json = (await res.json()) as {
          deliveryFees?: { dhaka: number | null; outside: number | null };
          store?: { deliveryEtaDhakaBn?: string; deliveryEtaOutsideBn?: string };
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setErr(json.error ?? "Failed to load delivery charge configuration.");
          return;
        }
        setDhakaFee(json.deliveryFees?.dhaka ?? 120);
        setOutsideFee(json.deliveryFees?.outside ?? 120);
        if (json.store?.deliveryEtaDhakaBn) setEtaDhaka(json.store.deliveryEtaDhakaBn);
        if (json.store?.deliveryEtaOutsideBn) setEtaOutside(json.store.deliveryEtaOutsideBn);
      })
      .catch(() => {
        if (active) setErr("Network error while loading delivery settings.");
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
    if (!isAdmin || saving) return;
    setSaving(true);
    setMsg(null);
    setErr(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_delivery_fees",
          deliveryFeeDhaka: Math.max(0, Math.round(dhakaFee)),
          deliveryFeeOutside: Math.max(0, Math.round(outsideFee)),
          deliveryEtaDhakaBn: etaDhaka.trim(),
          deliveryEtaOutsideBn: etaOutside.trim(),
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErr(json.error ?? "Failed to update delivery charges.");
        return;
      }
      setMsg(
        json.message ??
          `Live delivery charges saved to PostgreSQL (Dhaka: ${formatBdtEn(dhakaFee)}, Outside: ${formatBdtEn(outsideFee)}).`
      );
    } catch {
      setErr("Network error while saving delivery charges.");
    } finally {
      setSaving(false);
    }
  }

  const samplePanjabi = CATALOG_PRICES_BDT.panjabi;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
          Shipping &amp; Logistics Control
        </p>
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          Delivery Charges Control
        </h1>
        <p className="text-sm text-[#5b534e]">
          Set Inside Dhaka &amp; Outside Dhaka COD delivery charges directly from here. Changes take effect immediately across Checkout, WhatsApp Direct Orders, and Order APIs (default: ৳120).
        </p>
      </div>

      {msg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div
          role="alert"
          className="rounded-xl border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]"
        >
          {err}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Inside Dhaka Card */}
            <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#ece6de] pb-3">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-5 w-5 text-[var(--orange)]" />
                  <div>
                    <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                      Inside Dhaka District
                    </h2>
                    <p className="text-xs text-[#5b534e]">
                      Applied automatically when customer selects &quot;ঢাকা&quot; or &quot;Dhaka&quot;.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#fff5eb] px-3 py-1 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#9c4c00]">
                  {dhakaFee === 0 ? "FREE" : formatBdtEn(dhakaFee)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  Delivery Fee (BDT ৳)
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    required
                    disabled={!isAdmin}
                    value={dhakaFee}
                    onChange={(e) => setDhakaFee(Math.max(0, Number(e.target.value)))}
                    className="h-11 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 font-[family-name:var(--font-head)] text-base font-bold"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-semibold">
                  Estimated Delivery Time (Storefront Bangla)
                  <input
                    type="text"
                    required
                    disabled={!isAdmin}
                    value={etaDhaka}
                    onChange={(e) => setEtaDhaka(e.target.value)}
                    className="h-11 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 text-sm font-normal"
                  />
                </label>
              </div>

              {isAdmin && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#5b534e]">Quick Presets:</span>
                  {FEE_PRESETS.map((preset) => (
                    <button
                      key={`dhaka-${preset}`}
                      type="button"
                      onClick={() => setDhakaFee(preset)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                        dhakaFee === preset
                          ? "border-[#161412] bg-[#161412] text-white"
                          : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414] hover:border-[var(--orange)]"
                      }`}
                    >
                      {preset === 0 ? "Free (৳0)" : formatBdtEn(preset)}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Outside Dhaka Card */}
            <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#ece6de] pb-3">
                <div className="flex items-center gap-2.5">
                  <Truck className="h-5 w-5 text-[var(--orange)]" />
                  <div>
                    <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                      Outside Dhaka (All Other Districts)
                    </h2>
                    <p className="text-xs text-[#5b534e]">
                      Applied across Habiganj, Sylhet, Chattogram, and all districts nationwide.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#fff5eb] px-3 py-1 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#9c4c00]">
                  {outsideFee === 0 ? "FREE" : formatBdtEn(outsideFee)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-semibold">
                  Delivery Fee (BDT ৳)
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    required
                    disabled={!isAdmin}
                    value={outsideFee}
                    onChange={(e) => setOutsideFee(Math.max(0, Number(e.target.value)))}
                    className="h-11 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 font-[family-name:var(--font-head)] text-base font-bold"
                  />
                </label>

                <label className="grid gap-1.5 text-sm font-semibold">
                  Estimated Delivery Time (Storefront Bangla)
                  <input
                    type="text"
                    required
                    disabled={!isAdmin}
                    value={etaOutside}
                    onChange={(e) => setEtaOutside(e.target.value)}
                    className="h-11 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 text-sm font-normal"
                  />
                </label>
              </div>

              {isAdmin && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#5b534e]">Quick Presets:</span>
                  {FEE_PRESETS.map((preset) => (
                    <button
                      key={`outside-${preset}`}
                      type="button"
                      onClick={() => setOutsideFee(preset)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                        outsideFee === preset
                          ? "border-[#161412] bg-[#161412] text-white"
                          : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414] hover:border-[var(--orange)]"
                      }`}
                    >
                      {preset === 0 ? "Free (৳0)" : formatBdtEn(preset)}
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live Order Calculation Preview + Save */}
          <aside className="space-y-5">
            <div className="rounded-2xl border-t-4 border-[var(--orange)] bg-[#161412] p-6 text-white">
              <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
                Live Checkout Preview
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-head)] text-lg font-bold">
                Sample Order Totals
              </h2>

              <div className="mt-5 space-y-4 text-sm">
                <div className="rounded-xl border border-white/15 bg-white/5 p-4">
                  <p className="text-xs font-bold text-[#ffd8b0] uppercase">
                    Dhaka Customer ({etaDhaka})
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-[#cfc8c3]">
                    <div className="flex justify-between">
                      <span>1× Signature Panjabi</span>
                      <span>{formatBdtEn(samplePanjabi)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Charge</span>
                      <span>{formatBdtEn(dhakaFee)}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-white/15 pt-2 font-bold text-white">
                    <span>COD Total</span>
                    <span className="text-[var(--orange)]">
                      {formatBdtEn(samplePanjabi + dhakaFee)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/5 p-4">
                  <p className="text-xs font-bold text-[#ffd8b0] uppercase">
                    Outside Dhaka ({etaOutside})
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-[#cfc8c3]">
                    <div className="flex justify-between">
                      <span>1× Signature Panjabi</span>
                      <span>{formatBdtEn(samplePanjabi)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Charge</span>
                      <span>{formatBdtEn(outsideFee)}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex justify-between border-t border-white/15 pt-2 font-bold text-white">
                    <span>COD Total</span>
                    <span className="text-[var(--orange)]">
                      {formatBdtEn(samplePanjabi + outsideFee)}
                    </span>
                  </div>
                </div>
              </div>

              {isAdmin ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-white py-3 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#141414] transition-colors hover:bg-[var(--orange)] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Delivery Charges"}
                </button>
              ) : (
                <p className="mt-4 text-xs text-[#b8b0a7]">
                  Only Admin accounts can modify shipping fees.
                </p>
              )}
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
