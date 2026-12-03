"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellRing, MessageCircle, Phone, Search, Users } from "lucide-react";
import { formatBdtBn, toBnDigits } from "@/lib/money";

interface CustomerRow {
  phone: string;
  latestName: string;
  latestDistrict: string;
  totalOrders: number;
  deliveredCount: number;
  cancelledOrReturnedCount: number;
  totalSpent: number;
  lastOrderAt: string;
}

interface StockAlertRow {
  id: string;
  productId: string;
  productNameBn: string;
  productSlug: string;
  size: string;
  phone: string;
  status: string;
  createdAt: string;
  notifiedAt: string | null;
}

export function AdminCustomersClient() {
  const [tab, setTab] = useState<"customers" | "alerts">("customers");
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [alerts, setAlerts] = useState<StockAlertRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/customers")
      .then(async (res) => {
        const data = (await res.json()) as {
          customers?: CustomerRow[];
          alerts?: StockAlertRow[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setErr(data.error ?? "তথ্য লোড করা যায়নি।");
          return;
        }
        setCustomers(data.customers ?? []);
        setAlerts(data.alerts ?? []);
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

  const qLower = query.trim().toLowerCase();
  const filteredCustomers = customers.filter((c) => {
    if (!qLower) return true;
    return (
      c.latestName.toLowerCase().includes(qLower) ||
      c.phone.includes(qLower) ||
      c.latestDistrict.toLowerCase().includes(qLower)
    );
  });

  const filteredAlerts = alerts.filter((a) => {
    if (!qLower) return true;
    return (
      a.productNameBn.toLowerCase().includes(qLower) ||
      a.phone.includes(qLower) ||
      a.size.toLowerCase().includes(qLower)
    );
  });

  const waitingCount = alerts.filter((a) => a.status === "waiting").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            ক্রেতা ও স্টক ওয়েটলিস্ট
          </h1>
          <p className="text-sm text-[#5b534e]">
            সব অর্ডারকারী ক্রেতার ইতিহাস, বিশ্বাসযোগ্যতা স্কোর এবং স্টক-আউট প্রোডাক্টের অনুরোধ।
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("customers")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
              tab === "customers"
                ? "bg-[#161412] text-white"
                : "border border-[#dcd4ca] bg-[#faf7f3] text-[#141414]"
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[var(--orange)]" />
            ক্রেতা ডিরেক্টরি ({toBnDigits(customers.length)})
          </button>

          <button
            type="button"
            onClick={() => setTab("alerts")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
              tab === "alerts"
                ? "bg-[#161412] text-white"
                : "border border-[#dcd4ca] bg-[#faf7f3] text-[#141414]"
            }`}
          >
            <BellRing className="h-3.5 w-3.5 text-[var(--orange)]" />
            স্টক অ্যালার্ট ({toBnDigits(waitingCount)} অপেক্ষমাণ)
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#5b534e]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম, মোবাইল বা জেলা খুঁজুন..."
            className="h-9 w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
          />
        </div>
      </div>

      {err && (
        <div role="alert" className="rounded-xl border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {err}
        </div>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-white" />
      ) : tab === "customers" ? (
        filteredCustomers.length === 0 ? (
          <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
            কোনো ক্রেতার তথ্য পাওয়া যায়নি।
          </div>
        ) : (
          <div className="grid gap-3">
            {filteredCustomers.map((c) => {
              const waPhone = c.phone.startsWith("0") ? `88${c.phone}` : c.phone;
              return (
                <article
                  key={c.phone}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-[family-name:var(--font-head)] text-base font-bold text-[#141414]">
                        {c.latestName}
                      </h2>
                      {c.cancelledOrReturnedCount > 0 ? (
                        <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-[11px] font-bold text-[#c4201c]">
                          সতর্কতা · {toBnDigits(c.cancelledOrReturnedCount)} বাতিল
                        </span>
                      ) : c.deliveredCount > 0 ? (
                        <span className="rounded-full bg-[#e9f9ef] px-2.5 py-0.5 text-[11px] font-bold text-[#15803d]">
                          বিশ্বস্ত ক্রেতা ({toBnDigits(c.deliveredCount)})
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#fff5eb] px-2.5 py-0.5 text-[11px] font-semibold text-[#9c4c00]">
                          নতুন ক্রেতা
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4d4d4d]">
                      {c.phone} · {c.latestDistrict}
                    </p>
                    <p className="text-xs text-[#6b645e]">
                      মোট অর্ডার: {toBnDigits(c.totalOrders)}টি · সর্বশেষ:{" "}
                      {new Date(c.lastOrderAt).toLocaleDateString("bn-BD")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-bold text-[#6b645e] uppercase">মোট ক্রয়</p>
                      <p className="font-[family-name:var(--font-head)] text-lg font-extrabold text-[#141414]">
                        {formatBdtBn(c.totalSpent)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${c.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 text-xs font-bold hover:border-[var(--orange)]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        কল
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-1.5 text-xs font-bold text-[#08240f]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredAlerts.length === 0 ? (
        <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
          কোনো স্টক রিকোয়েস্ট পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredAlerts.map((a) => (
            <article
              key={a.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-[family-name:var(--font-head)] text-base font-bold">
                    {a.productNameBn}
                  </span>
                  <span className="rounded bg-[#161412] px-2 py-0.5 text-xs font-bold text-white">
                    সাইজ {a.size}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      a.status === "waiting"
                        ? "bg-[#fff5eb] text-[#9c4c00]"
                        : "bg-[#e9f9ef] text-[#15803d]"
                    }`}
                  >
                    {a.status === "waiting" ? "অপেক্ষমাণ" : "SMS পাঠানো হয়েছে"}
                  </span>
                </div>
                <p className="text-sm text-[#4d4d4d]">
                  মোবাইল: <strong>{a.phone}</strong> · অনুরোধ:{" "}
                  {new Date(a.createdAt).toLocaleString("bn-BD")}
                </p>
              </div>

              <Link
                href="/admin/products"
                className="inline-flex w-fit items-center gap-1.5 rounded-lg border-b-2 border-[var(--orange)] bg-[#161412] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--red)]"
              >
                স্টক আপডেট করুন →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
