"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CloudUpload,
  Database,
  LineChart,
  RefreshCw,
  Save,
  Shield,
  Store,
  Truck,
  Users,
} from "lucide-react";
import { formatBdtEn } from "@/lib/money";
import { AdminTwoFactorPanel } from "./AdminTwoFactorPanel";

interface TeamMember {
  id: string;
  name: string | null;
  email: string | null;
  phone: string;
  role: string;
  twoFactorEnabled: boolean;
  createdAt: string;
}

interface AnalyticsPayload {
  gtmId: string;
  gaMeasurementId: string;
  metaPixelId: string;
  tiktokPixelId: string;
}

interface SettingsPayload {
  actorRole: string;
  actorId: string;
  store: {
    brandName: string;
    phoneDisplay: string;
    addressBn: string;
    sizeExchangeDays: number;
    deliveryEtaDhakaBn: string;
    deliveryEtaOutsideBn: string;
    otpEnabled: boolean;
    masterKeyConfigured: boolean;
    steadfastConfigured?: boolean;
  };
  deliveryFees: {
    dhaka: number | null;
    outside: number | null;
    isConfigured: boolean;
  };
  analytics?: AnalyticsPayload;
  system: {
    dbConnected: boolean;
    redisHealthy: boolean;
    activeProductsCount: number;
    totalProductsCount: number;
    waitingStockAlertsCount: number;
  };
  storage: {
    configured: boolean;
    bucket: string | null;
    publicUrl: string | null;
    endpointHost: string | null;
    missingKeys: string[];
  };
  team: TeamMember[];
}

interface AdminSettingsClientProps {
  twoFactorEnabled: boolean;
  isAdmin: boolean;
}

export function AdminSettingsClient({
  twoFactorEnabled,
  isAdmin,
}: AdminSettingsClientProps) {
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [gtmId, setGtmId] = useState("");
  const [gaMeasurementId, setGaMeasurementId] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");

  const applyAnalyticsForm = useCallback((analytics?: AnalyticsPayload) => {
    setGtmId(analytics?.gtmId ?? "");
    setGaMeasurementId(analytics?.gaMeasurementId ?? "");
    setMetaPixelId(analytics?.metaPixelId ?? "");
    setTiktokPixelId(analytics?.tiktokPixelId ?? "");
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const json = (await res.json()) as SettingsPayload & { error?: string };
      if (!res.ok) {
        setErr(json.error ?? "Failed to load settings.");
        return;
      }
      setData(json);
      applyAnalyticsForm(json.analytics);
    } catch {
      setErr("Network error while loading settings.");
    } finally {
      setLoading(false);
    }
  }, [applyAnalyticsForm]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(async (res) => {
        const json = (await res.json()) as SettingsPayload & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setErr(json.error ?? "Failed to load settings.");
          return;
        }
        setData(json);
        applyAnalyticsForm(json.analytics);
      })
      .catch(() => {
        if (active) setErr("Network error while loading settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyAnalyticsForm]);

  async function handleClearCache() {
    setBusyAction("clear_cache");
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_cache" }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErr(json.error ?? "Failed to clear cache.");
        return;
      }
      setMsg(json.message ?? "Storefront cache flushed.");
    } catch {
      setErr("Network error while clearing cache.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSyncR2() {
    setBusyAction("sync_r2");
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_images_to_r2" }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErr(json.error ?? "Failed to sync local images to Cloudflare R2.");
        return;
      }
      setMsg(json.message ?? "Product images migrated to Cloudflare R2.");
    } catch {
      setErr("Network error while syncing images to R2.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRoleChange(userId: string, role: "admin" | "staff" | "customer") {
    setBusyAction(userId);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_team_role", userId, role }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setErr(json.error ?? "Failed to update team role.");
        return;
      }
      setMsg(json.message ?? "Team role updated.");
      await loadSettings();
    } catch {
      setErr("Network error while updating role.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveAnalytics(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || busyAction === "update_analytics") return;
    setBusyAction("update_analytics");
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_analytics",
          gtmId: gtmId.trim(),
          gaMeasurementId: gaMeasurementId.trim(),
          metaPixelId: metaPixelId.trim(),
          tiktokPixelId: tiktokPixelId.trim(),
        }),
      });
      const json = (await res.json()) as {
        message?: string;
        error?: string;
        analytics?: AnalyticsPayload;
      };
      if (!res.ok) {
        setErr(json.error ?? "Failed to save analytics settings.");
        return;
      }
      setMsg(json.message ?? "Analytics settings saved.");
      if (json.analytics) {
        applyAnalyticsForm(json.analytics);
        setData((prev) => (prev ? { ...prev, analytics: json.analytics } : prev));
      }
    } catch {
      setErr("Network error while saving analytics settings.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
          Configuration &amp; Access
        </p>
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          Site Settings, Cache &amp; Security
        </h1>
        <p className="text-sm text-[#5b534e]">
          Manage delivery, GTM / Meta / TikTok pixels, Redis cache, system health, team roles, and admin 2FA.
        </p>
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

      <AdminTwoFactorPanel twoFactorEnabled={twoFactorEnabled} isAdmin={isAdmin} />

      {loading || !data ? (
        <div className="h-52 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Analytics / Pixels */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#ece6de] pb-3">
              <div className="flex items-center gap-2.5">
                <LineChart className="h-5 w-5 text-[var(--orange)]" />
                <div>
                  <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                    Analytics &amp; Pixel Codes
                  </h2>
                  <p className="text-xs text-[#5b534e]">
                    Google Tag Manager, GA4, Meta Pixel, and TikTok Pixel — edit anytime without redeploying.
                    Empty fields fall back to `.env` if set.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveAnalytics} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[#5b534e]">
                  Google Tag Manager ID
                </span>
                <input
                  type="text"
                  value={gtmId}
                  onChange={(e) => setGtmId(e.target.value)}
                  placeholder="GTM-NS7ZWW55"
                  disabled={!isAdmin}
                  className="w-full rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--orange)] disabled:opacity-60"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[#5b534e]">
                  Google Analytics 4 ID
                </span>
                <input
                  type="text"
                  value={gaMeasurementId}
                  onChange={(e) => setGaMeasurementId(e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  disabled={!isAdmin}
                  className="w-full rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--orange)] disabled:opacity-60"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[#5b534e]">
                  Meta (Facebook) Pixel ID
                </span>
                <input
                  type="text"
                  value={metaPixelId}
                  onChange={(e) => setMetaPixelId(e.target.value)}
                  placeholder="123456789012345"
                  disabled={!isAdmin}
                  className="w-full rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--orange)] disabled:opacity-60"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold text-[#5b534e]">
                  TikTok Pixel ID
                </span>
                <input
                  type="text"
                  value={tiktokPixelId}
                  onChange={(e) => setTiktokPixelId(e.target.value)}
                  placeholder="CXXXXXXXXXXXXXXXXX"
                  disabled={!isAdmin}
                  className="w-full rounded-xl border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--orange)] disabled:opacity-60"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>

              {isAdmin ? (
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece6de] pt-4">
                  <p className="text-xs text-[#5b534e]">
                    Meta CAPI access token stays in `.env` (`META_CAPI_ACCESS_TOKEN`) for security.
                  </p>
                  <button
                    type="submit"
                    disabled={busyAction === "update_analytics"}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-5 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--red)] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4 text-[var(--orange)]" />
                    {busyAction === "update_analytics" ? "Saving..." : "Save Pixel Settings"}
                  </button>
                </div>
              ) : (
                <p className="sm:col-span-2 text-xs text-[#9c4c00]">
                  Only admins can edit pixel / analytics IDs.
                </p>
              )}
            </form>
          </section>

          {/* Store Configuration Card */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#ece6de] pb-3">
              <div className="flex items-center gap-2.5">
                <Store className="h-5 w-5 text-[var(--orange)]" />
                <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                  Store &amp; Delivery Settings
                </h2>
              </div>
              <Link
                href="/admin/delivery"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#fff4e8] px-3 py-1.5 text-xs font-bold text-[#9c4c00] hover:bg-[#ffe8cf]"
              >
                <Truck className="h-3.5 w-3.5" />
                Manage Delivery Charges →
              </Link>
            </div>
            <dl className="divide-y divide-[#ece6de] text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Brand Name</dt>
                <dd className="font-bold">{data.store.brandName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Hotline &amp; WhatsApp</dt>
                <dd className="font-bold">{data.store.phoneDisplay}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Atelier Address</dt>
                <dd className="text-right font-medium">{data.store.addressBn}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Inside Dhaka Fee</dt>
                <dd className="font-bold">
                  {data.deliveryFees.dhaka !== null
                    ? formatBdtEn(data.deliveryFees.dhaka)
                    : "Not set (.env)"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Outside Dhaka Fee</dt>
                <dd className="font-bold">
                  {data.deliveryFees.outside !== null
                    ? formatBdtEn(data.deliveryFees.outside)
                    : "Not set (.env)"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">Size Exchange Window</dt>
                <dd className="font-bold">{data.store.sizeExchangeDays} days</dd>
              </div>
            </dl>
          </section>

          {/* System Health & Cache Control */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece6de] pb-3">
              <Database className="h-5 w-5 text-[var(--orange)]" />
              <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                System Health &amp; Cache Control
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">PostgreSQL 18</p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-bold text-[#15803d]">
                  <CheckCircle2 className="h-4 w-4" />
                  Connected
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Redis Cache</p>
                <p
                  className={`mt-1 inline-flex items-center gap-1.5 font-bold ${
                    data.system.redisHealthy ? "text-[#15803d]" : "text-[#c4201c]"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {data.system.redisHealthy ? "Healthy" : "Offline"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Cloudflare R2 CDN</p>
                <p
                  className={`mt-1 font-bold ${
                    data.storage?.configured ? "text-[#15803d]" : "text-[#9c4c00]"
                  }`}
                >
                  {data.storage?.configured ? "Connected (Live R2)" : "Local Disk Mode"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Steadfast Courier API</p>
                <p
                  className={`mt-1 font-bold ${
                    data.store.steadfastConfigured ? "text-[#15803d]" : "text-[#9c4c00]"
                  }`}
                >
                  {data.store.steadfastConfigured ? "Connected (Live)" : "Missing .env Keys"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Admin Master Key</p>
                <p className="mt-1 font-bold text-[#141414]">
                  {data.store.masterKeyConfigured ? "Configured (Active)" : "Not Set"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Active Products / Alerts</p>
                <p className="mt-1 font-bold text-[#141414]">
                  {data.system.activeProductsCount} active / {data.system.waitingStockAlertsCount} waiting
                </p>
              </div>
            </div>

            {isAdmin && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-[#ece6de] pt-4">
                <button
                  type="button"
                  disabled={busyAction === "clear_cache"}
                  onClick={handleClearCache}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-5 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:bg-[var(--red)] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 text-[var(--orange)] ${
                      busyAction === "clear_cache" ? "animate-spin" : ""
                    }`}
                  />
                  {busyAction === "clear_cache"
                    ? "Clearing Cache..."
                    : "Flush Storefront Redis Cache"}
                </button>
              </div>
            )}
          </section>

          {/* Cloudflare R2 Object Storage & Image CDN */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#ece6de] pb-3">
              <div className="flex items-center gap-2.5">
                <CloudUpload className="h-5 w-5 text-[var(--orange)]" />
                <div>
                  <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                    Cloudflare R2 Image Storage &amp; CDN
                  </h2>
                  <p className="text-xs text-[#5b534e]">
                    New product uploads automatically convert to WebP and upload to R2 when credentials are set in `.env`.
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  data.storage?.configured
                    ? "bg-[#e9f9ef] text-[#14532d]"
                    : "bg-[#fff7ed] text-[#9c4c00]"
                }`}
              >
                {data.storage?.configured ? "R2 Active" : "Local Fallback (/images/uploads)"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="font-semibold text-[#5b534e]">R2 Bucket</p>
                <p className="mt-1 truncate font-mono font-bold text-[#141414]">
                  {data.storage?.bucket ?? "Not configured"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="font-semibold text-[#5b534e]">Public CDN Domain</p>
                <p className="mt-1 truncate font-mono font-bold text-[#141414]">
                  {data.storage?.publicUrl ?? "Set R2_PUBLIC_URL"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="font-semibold text-[#5b534e]">S3 Endpoint Host</p>
                <p className="mt-1 truncate font-mono font-bold text-[#141414]">
                  {data.storage?.endpointHost ?? "Set R2_ACCOUNT_ID"}
                </p>
              </div>
            </div>

            {!data.storage?.configured && data.storage?.missingKeys.length > 0 && (
              <div className="mt-4 rounded-xl border border-[#f28a1e]/40 bg-[#fffaf4] p-4 text-xs text-[#5b534e]">
                <p className="font-bold text-[#9c4c00]">
                  Missing `.env` keys to enable Cloudflare R2 CDN:
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#141414]">
                  {data.storage.missingKeys.join(" · ")}
                </p>
              </div>
            )}

            {isAdmin && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#5b534e]">
                  Want to move existing `/images/products/...` photos to Cloudflare R2? Run `npm run storage:sync-r2` or click sync once R2 is configured.
                </p>
                <button
                  type="button"
                  disabled={!data.storage?.configured || busyAction === "sync_r2"}
                  onClick={handleSyncR2}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dcd4ca] bg-[#161412] px-4 py-2 font-[family-name:var(--font-head)] text-xs font-bold text-white transition-colors hover:border-[var(--orange)] hover:bg-[#9c4c00] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <CloudUpload className="h-4 w-4 text-[var(--orange)]" />
                  {busyAction === "sync_r2"
                    ? "Migrating to R2..."
                    : "Migrate Local Images to R2"}
                </button>
              </div>
            )}
          </section>

          {/* Admin & Staff Team Roster */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#ece6de] pb-3">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-[var(--orange)]" />
                <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                  Admin &amp; Staff Team ({data.team.length} members)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#faf7f3] px-3 py-1 text-[11px] font-semibold text-[#5b534e]">
                <Shield className="h-3.5 w-3.5 text-[var(--orange)]" />
                Use the Admin Master Key at /admin to onboard a new admin
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ece6de] text-xs font-bold text-[#5b534e] uppercase">
                    <th className="py-2.5 pr-4">Name &amp; Email</th>
                    <th className="py-2.5 pr-4">Phone</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">2FA</th>
                    {isAdmin && <th className="py-2.5 text-right">Role Controls</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece6de]/70">
                  {data.team.map((member) => {
                    const isSelf = member.id === data.actorId;
                    return (
                      <tr key={member.id}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-[#141414]">
                            {member.name ?? "Unnamed User"}{" "}
                            {isSelf && (
                              <span className="ml-1 rounded bg-[#faf7f3] px-1.5 py-0.5 text-[10px] font-bold text-[#9c4c00]">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#5b534e]">{member.email ?? "—"}</p>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{member.phone}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-[family-name:var(--font-head)] text-[11px] font-bold uppercase ${
                              member.role === "admin"
                                ? "bg-[#161412] text-[var(--orange)]"
                                : "bg-[#faf7f3] text-[#141414]"
                            }`}
                          >
                            {member.role}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {member.twoFactorEnabled ? (
                            <span className="font-bold text-[#15803d]">Enabled</span>
                          ) : (
                            <span className="text-[#9c4c00]">Disabled</span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3 text-right">
                            {isSelf ? (
                              <span className="text-xs text-[#6b645e]">—</span>
                            ) : (
                              <div className="inline-flex gap-1.5">
                                {member.role !== "admin" && (
                                  <button
                                    type="button"
                                    disabled={busyAction === member.id}
                                    onClick={() => handleRoleChange(member.id, "admin")}
                                    className="cursor-pointer rounded border border-[#dcd4ca] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
                                  >
                                    Make Admin
                                  </button>
                                )}
                                {member.role !== "staff" && (
                                  <button
                                    type="button"
                                    disabled={busyAction === member.id}
                                    onClick={() => handleRoleChange(member.id, "staff")}
                                    className="cursor-pointer rounded border border-[#dcd4ca] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
                                  >
                                    Make Staff
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busyAction === member.id}
                                  onClick={() => handleRoleChange(member.id, "customer")}
                                  className="cursor-pointer rounded border border-[#c4201c]/30 px-2.5 py-1 text-xs font-bold text-[#c4201c] hover:bg-[#fdecec]"
                                >
                                  Revoke
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
