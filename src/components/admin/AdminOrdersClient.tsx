"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Printer, Search } from "lucide-react";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";

interface AdminOrderItem {
  id: number;
  nameSnapshot: string;
  sizeSnapshot: string;
  unitPrice: number;
  qty: number;
}

interface AdminOrderRow {
  id: string;
  orderNo: number;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  restockedAt: string | null;
  createdAt: string;
  items: AdminOrderItem[];
}

export function AdminOrdersClient() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, OrderStatus>>({});
  const [draftNote, setDraftNote] = useState<Record<string, string>>({});

  const refreshOrders = useCallback(async (st: string, query: string) => {
    try {
      const params = new URLSearchParams();
      if (st !== "all") params.set("status", st);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const data = (await res.json()) as { orders?: AdminOrderRow[]; error?: string };
      if (!res.ok) {
        setErr(data.error ?? "অর্ডার লোড করা যায়নি।");
        return;
      }
      const list = data.orders ?? [];
      setOrders(list);
      const map: Record<string, OrderStatus> = {};
      for (const o of list) map[o.id] = o.status;
      setDraftStatus(map);
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (q.trim()) params.set("q", q.trim());

    fetch(`/api/admin/orders?${params.toString()}`)
      .then(async (res) => {
        const data = (await res.json()) as { orders?: AdminOrderRow[]; error?: string };
        if (!active) return;
        if (!res.ok) {
          setErr(data.error ?? "অর্ডার লোড করা যায়নি।");
          return;
        }
        const list = data.orders ?? [];
        setOrders(list);
        const map: Record<string, OrderStatus> = {};
        for (const o of list) map[o.id] = o.status;
        setDraftStatus(map);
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
  }, [statusFilter, q]);

  async function handleUpdateStatus(orderId: string) {
    setMsg(null);
    setErr(null);
    const nextStatus = draftStatus[orderId];
    const note = draftNote[orderId];
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note }),
      });
      const data = (await res.json()) as {
        status?: OrderStatus;
        restocked?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setErr(data.error ?? "স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।");
        return;
      }
      setMsg(
        data.restocked
          ? `স্ট্যাটাস ${data.status} হয়েছে এবং স্টক পুনরায় যোগ হয়েছে।`
          : `স্ট্যাটাস ${data.status} হয়েছে।`
      );
      await refreshOrders(statusFilter, q);
    } catch {
      setErr("স্ট্যাটাস আপডেট করা যায়নি।");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          অর্ডার ম্যানেজমেন্ট
        </h1>
        <p className="text-sm text-[#4d4d4d]">
          অর্ডার স্ট্যাটাস আপডেট, বাতিল/রিটার্নে একবারই স্টক ফেরত এবং ইনভয়েস প্রিন্ট।
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dcdcd8] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {["all", ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-semibold uppercase ${
                statusFilter === st
                  ? "border-[#141414] bg-[#141414] text-white"
                  : "border-[#dcdcd8] bg-[#f4f4f2] text-[#141414]"
              }`}
            >
              {st === "all" ? "সব" : st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#4d4d4d]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="অর্ডার নং বা মোবাইল..."
            className="h-9 rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      {msg && (
        <div role="status" className="rounded-lg border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {err}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#4d4d4d]">লোড হচ্ছে...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-[#dcdcd8] bg-white p-8 text-center text-sm text-[#4d4d4d]">
          কোনো অর্ডার পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-[#dcdcd8] bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dcdcd8] pb-3.5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-[family-name:var(--font-head)] text-lg font-bold">
                      অর্ডার #{order.orderNo}
                    </span>
                    <span className="rounded-full bg-[#141414] px-2.5 py-0.5 text-xs font-bold text-white uppercase">
                      {order.status}
                    </span>
                    {order.restockedAt && (
                      <span className="rounded-full bg-[#e9f9ef] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]">
                        রিস্টক সম্পন্ন
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#4d4d4d]">
                    {order.customerName} · {order.phone} · {order.district}
                  </p>
                  <p className="text-xs text-[#4d4d4d]">{order.address}</p>
                </div>

                <div className="text-right">
                  <p className="font-[family-name:var(--font-head)] text-xl font-bold">
                    {formatBdtBn(order.total)}
                  </p>
                  <p className="text-xs text-[#4d4d4d]">
                    {new Date(order.createdAt).toLocaleString("bn-BD")}
                  </p>
                  <Link
                    href={`/admin/orders/${order.id}/invoice`}
                    target="_blank"
                    className="mt-2 inline-flex items-center gap-1.5 rounded border border-[#dcdcd8] px-3 py-1 text-xs font-bold hover:border-[var(--orange)]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    ইনভয়েস প্রিন্ট
                  </Link>
                </div>
              </div>

              <ul className="mt-3 grid list-none gap-1 text-sm text-[#141414]">
                {order.items.map((it) => (
                  <li key={it.id} className="flex justify-between">
                    <span>
                      {it.nameSnapshot} (সাইজ {it.sizeSnapshot}) × {toBnDigits(it.qty)}
                    </span>
                    <span className="font-semibold">{formatBdtBn(it.unitPrice * it.qty)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#dcdcd8] pt-3.5">
                <select
                  value={draftStatus[order.id] ?? order.status}
                  onChange={(e) =>
                    setDraftStatus((prev) => ({
                      ...prev,
                      [order.id]: e.target.value as OrderStatus,
                    }))
                  }
                  className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3 py-1.5 text-sm font-semibold"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={draftNote[order.id] ?? ""}
                  onChange={(e) =>
                    setDraftNote((prev) => ({ ...prev, [order.id]: e.target.value }))
                  }
                  placeholder="নোট (ঐচ্ছিক)"
                  className="min-w-[200px] flex-1 rounded-lg border border-[#dcdcd8] px-3 py-1.5 text-sm"
                />

                <button
                  type="button"
                  onClick={() => handleUpdateStatus(order.id)}
                  className="cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--red)]"
                >
                  স্ট্যাটাস আপডেট
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
