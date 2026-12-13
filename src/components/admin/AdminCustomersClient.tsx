"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellRing, Download, MessageCircle, Phone, Search, Trash2, Users } from "lucide-react";
import { formatBdtEn } from "@/lib/money";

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

function escapeCsvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function AdminCustomersClient() {
  const [tab, setTab] = useState<"customers" | "alerts">("customers");
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [alerts, setAlerts] = useState<StockAlertRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function loadCustomers() {
    const res = await fetch("/api/admin/customers");
    const data = (await res.json()) as {
      customers?: CustomerRow[];
      alerts?: StockAlertRow[];
      error?: string;
    };
    if (!res.ok) {
      setErr(data.error ?? "Failed to load customer records.");
      return;
    }
    setCustomers(data.customers ?? []);
    setAlerts(data.alerts ?? []);
  }

  useEffect(() => {
    let active = true;
    loadCustomers()
      .catch(() => {
        if (active) setErr("Network error while loading data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDeleteAlert(alert: StockAlertRow) {
    if (!window.confirm(`${alert.phone} এর স্টক অ্যালার্ট মুছে ফেলতে চান?`)) return;
    setBusyKey(alert.id);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/customers?alertId=${encodeURIComponent(alert.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Failed to delete alert.");
        return;
      }
      setMsg("Stock alert deleted.");
      await loadCustomers();
    } catch {
      setErr("Failed to delete alert.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteCustomer(customer: CustomerRow) {
    if (
      !window.confirm(
        `${customer.latestName} (${customer.phone}) এর সব অর্ডার ও অ্যালার্ট মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    setBusyKey(customer.phone);
    setErr(null);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/customers?phone=${encodeURIComponent(customer.phone)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Failed to delete customer records.");
        return;
      }
      setMsg(`Deleted records for ${customer.phone}.`);
      await loadCustomers();
    } catch {
      setErr("Failed to delete customer records.");
    } finally {
      setBusyKey(null);
    }
  }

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
  const repeatBuyersCount = customers.filter((c) => c.totalOrders > 1).length;

  function exportCustomersCsv() {
    const header = [
      "Customer Name",
      "Phone",
      "District",
      "Total Orders",
      "Delivered",
      "Cancelled/Returned",
      "Total Spent (BDT)",
      "Last Order",
    ];
    const rows = filteredCustomers.map((c) =>
      [
        c.latestName,
        c.phone,
        c.latestDistrict,
        c.totalOrders,
        c.deliveredCount,
        c.cancelledOrReturnedCount,
        c.totalSpent,
        new Date(c.lastOrderAt).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = [header.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "skaymax-customers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
            CRM &amp; Waitlist
          </p>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            Customers &amp; Stock Alerts
          </h1>
          <p className="text-sm text-[#5b534e]">
            Buyer order history, COD reliability indicators, and out-of-stock notification requests.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCustomersCsv}
          disabled={filteredCustomers.length === 0}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-white px-4 py-2.5 text-xs font-bold text-[#141414] hover:border-[var(--orange)] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5 text-[#9c4c00]" />
          Export Customers CSV
        </button>
      </div>

      {/* CRM Summary KPI Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">Unique Customers</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold">
            {customers.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">Repeat Buyers</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#15803d]">
            {repeatBuyersCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">Waiting Alerts</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#9c4c00]">
            {waitingCount}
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
            Customer Directory ({customers.length})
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
            Stock Alerts ({waitingCount} waiting)
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#5b534e]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, district..."
            className="h-9 w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
          />
        </div>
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

      {loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-white" />
      ) : tab === "customers" ? (
        filteredCustomers.length === 0 ? (
          <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
            No customer records found.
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
                          Risk · {c.cancelledOrReturnedCount} cancelled
                        </span>
                      ) : c.deliveredCount > 0 ? (
                        <span className="rounded-full bg-[#e9f9ef] px-2.5 py-0.5 text-[11px] font-bold text-[#15803d]">
                          Trusted Buyer ({c.deliveredCount})
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#fff5eb] px-2.5 py-0.5 text-[11px] font-semibold text-[#9c4c00]">
                          New Buyer
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4d4d4d]">
                      {c.phone} · {c.latestDistrict}
                    </p>
                    <p className="text-xs text-[#6b645e]">
                      Total Orders: {c.totalOrders} · Last:{" "}
                      {new Date(c.lastOrderAt).toLocaleDateString("en-GB")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-bold text-[#6b645e] uppercase">Total Spent</p>
                      <p className="font-[family-name:var(--font-head)] text-lg font-extrabold text-[#141414]">
                        {formatBdtEn(c.totalSpent)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${c.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 text-xs font-bold hover:border-[var(--orange)]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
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
                      <button
                        type="button"
                        disabled={busyKey === c.phone}
                        onClick={() => handleDeleteCustomer(c)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-3 py-1.5 text-xs font-bold text-[#c4201c] hover:bg-[#c4201c] hover:text-white disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredAlerts.length === 0 ? (
        <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
          No stock alert requests found.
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
                    Size {a.size}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      a.status === "waiting"
                        ? "bg-[#fff5eb] text-[#9c4c00]"
                        : "bg-[#e9f9ef] text-[#15803d]"
                    }`}
                  >
                    {a.status === "waiting" ? "Waiting" : "SMS Sent"}
                  </span>
                </div>
                <p className="text-sm text-[#4d4d4d]">
                  Phone: <strong>{a.phone}</strong> · Requested:{" "}
                  {new Date(a.createdAt).toLocaleString("en-GB", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/admin/low-stock"
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border-b-2 border-[var(--orange)] bg-[#161412] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--red)]"
                >
                  Restock Size →
                </Link>
                <button
                  type="button"
                  disabled={busyKey === a.id}
                  onClick={() => handleDeleteAlert(a)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-3 py-2 text-xs font-bold text-[#c4201c] hover:bg-[#c4201c] hover:text-white disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
