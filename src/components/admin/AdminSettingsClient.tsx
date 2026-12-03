"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  RefreshCw,
  Shield,
  Store,
  Users,
} from "lucide-react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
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
  system: {
    dbConnected: boolean;
    redisHealthy: boolean;
    activeProductsCount: number;
    totalProductsCount: number;
    waitingStockAlertsCount: number;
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

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const json = (await res.json()) as SettingsPayload & { error?: string };
      if (!res.ok) {
        setErr(json.error ?? "সেটিংস লোড করা যায়নি।");
        return;
      }
      setData(json);
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(async (res) => {
        const json = (await res.json()) as SettingsPayload & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setErr(json.error ?? "সেটিংস লোড করা যায়নি।");
          return;
        }
        setData(json);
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
        setErr(json.error ?? "ক্যাশ পরিষ্কার করা যায়নি।");
        return;
      }
      setMsg(json.message ?? "ক্যাশ পরিষ্কার হয়েছে।");
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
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
        setErr(json.error ?? "রোল আপডেট করা যায়নি।");
        return;
      }
      setMsg(json.message ?? "রোল আপডেট হয়েছে।");
      await loadSettings();
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          সাইট কনফিগারেশন, ক্যাশ ও নিরাপত্তা
        </h1>
        <p className="text-sm text-[#5b534e]">
          ওয়েবসাইটের ডেলিভারি সেটিংস, Redis ক্যাশ কন্ট্রোল, টিম রোল এবং অ্যাডমিন 2FA ম্যানেজমেন্ট।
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
          {/* Store Configuration Card */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece6de] pb-3">
              <Store className="h-5 w-5 text-[var(--orange)]" />
              <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                স্টোর ও ডেলিভারি সেটিংস
              </h2>
            </div>
            <dl className="divide-y divide-[#ece6de] text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">ব্র্যান্ড নাম</dt>
                <dd className="font-bold">{data.store.brandName}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">হটলাইন ও WhatsApp</dt>
                <dd className="font-bold">{data.store.phoneDisplay}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">ঠিকানা</dt>
                <dd className="text-right font-medium">{data.store.addressBn}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">ঢাকার ডেলিভারি ফি</dt>
                <dd className="font-bold">
                  {data.deliveryFees.dhaka !== null
                    ? formatBdtBn(data.deliveryFees.dhaka)
                    : "কনফিগার প্রয়োজন (.env)"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">ঢাকার বাইরে ডেলিভারি ফি</dt>
                <dd className="font-bold">
                  {data.deliveryFees.outside !== null
                    ? formatBdtBn(data.deliveryFees.outside)
                    : "কনফিগার প্রয়োজন (.env)"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#5b534e]">সাইজ পরিবর্তন সময়সীমা</dt>
                <dd className="font-bold">{toBnDigits(data.store.sizeExchangeDays)} দিন</dd>
              </div>
            </dl>
          </section>

          {/* System Health & Cache Control */}
          <section className="rounded-2xl border border-[#dcd4ca] bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#ece6de] pb-3">
              <Database className="h-5 w-5 text-[var(--orange)]" />
              <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                সিস্টেম স্ট্যাটাস ও ক্যাশ কন্ট্রোল
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">PostgreSQL 18</p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-bold text-[#15803d]">
                  <CheckCircle2 className="h-4 w-4" />
                  সংযুক্ত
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
                  {data.system.redisHealthy ? "সচল" : "বন্ধ"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">মাস্টার কী রেজিস্টার</p>
                <p className="mt-1 font-bold text-[#141414]">
                  {data.store.masterKeyConfigured ? "সুরক্ষিত (সক্রিয়)" : "সেট করা নেই"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">Steadfast Courier API</p>
                <p
                  className={`mt-1 font-bold ${
                    data.store.steadfastConfigured ? "text-[#15803d]" : "text-[#9c4c00]"
                  }`}
                >
                  {data.store.steadfastConfigured ? "সংযুক্ত (সক্রিয়)" : ".env কী প্রয়োজন"}
                </p>
              </div>
              <div className="rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5">
                <p className="text-[#5b534e]">অ্যাক্টিভ পণ্য / অ্যালার্ট</p>
                <p className="mt-1 font-bold text-[#141414]">
                  {toBnDigits(data.system.activeProductsCount)}টি /{" "}
                  {toBnDigits(data.system.waitingStockAlertsCount)}টি
                </p>
              </div>
            </div>

            {isAdmin && (
              <div className="mt-5 border-t border-[#ece6de] pt-4">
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
                    ? "ক্যাশ পরিষ্কার হচ্ছে..."
                    : "স্টোরফ্রন্ট Redis ক্যাশ রিফ্রেশ করুন"}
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
                  অ্যাডমিন ও স্টাফ টিম ({toBnDigits(data.team.length)} জন)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#faf7f3] px-3 py-1 text-[11px] font-semibold text-[#5b534e]">
                <Shield className="h-3.5 w-3.5 text-[var(--orange)]" />
                নতুন অ্যাডমিন যোগ করতে /admin পোর্টে মাস্টার কী ব্যবহার করুন
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ece6de] text-xs font-bold text-[#5b534e] uppercase">
                    <th className="py-2.5 pr-4">নাম ও ইমেইল</th>
                    <th className="py-2.5 pr-4">মোবাইল</th>
                    <th className="py-2.5 pr-4">রোল</th>
                    <th className="py-2.5 pr-4">2FA</th>
                    {isAdmin && <th className="py-2.5 text-right">রোল নিয়ন্ত্রণ</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece6de]/70">
                  {data.team.map((member) => {
                    const isSelf = member.id === data.actorId;
                    return (
                      <tr key={member.id}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-[#141414]">
                            {member.name ?? "নাম নেই"}{" "}
                            {isSelf && (
                              <span className="ml-1 rounded bg-[#faf7f3] px-1.5 py-0.5 text-[10px] font-bold text-[#9c4c00]">
                                আপনি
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
                            <span className="font-bold text-[#15803d]">সক্রিয়</span>
                          ) : (
                            <span className="text-[#9c4c00]">বন্ধ</span>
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
                                    Admin করুন
                                  </button>
                                )}
                                {member.role !== "staff" && (
                                  <button
                                    type="button"
                                    disabled={busyAction === member.id}
                                    onClick={() => handleRoleChange(member.id, "staff")}
                                    className="cursor-pointer rounded border border-[#dcd4ca] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
                                  >
                                    Staff করুন
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busyAction === member.id}
                                  onClick={() => handleRoleChange(member.id, "customer")}
                                  className="cursor-pointer rounded border border-[#c4201c]/30 px-2.5 py-1 text-xs font-bold text-[#c4201c] hover:bg-[#fdecec]"
                                >
                                  অ্যাক্সেস সরান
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
