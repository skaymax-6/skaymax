"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Truck,
} from "lucide-react";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/config/business";
import { formatBdtEn } from "@/lib/money";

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
  courierProvider: string | null;
  courierConsignmentId: string | null;
  courierTrackingCode: string | null;
  courierStatus: string | null;
  courierAssignedAt: string | null;
  createdAt: string;
  phoneHistory?: {
    totalOrders: number;
    deliveredCount: number;
    returnedOrCancelledCount: number;
  };
  items: AdminOrderItem[];
}

function escapeCsvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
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
  const [steadfastBusyId, setSteadfastBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refreshOrders = useCallback(async (st: string, query: string) => {
    try {
      const params = new URLSearchParams();
      if (st !== "all") params.set("status", st);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const data = (await res.json()) as { orders?: AdminOrderRow[]; error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Failed to load orders.");
        return;
      }
      const list = data.orders ?? [];
      setOrders(list);
      const map: Record<string, OrderStatus> = {};
      for (const o of list) map[o.id] = o.status;
      setDraftStatus(map);
    } catch {
      setErr("Network error while loading orders.");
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
          setErr(data.error ?? "Failed to load orders.");
          return;
        }
        const list = data.orders ?? [];
        setOrders(list);
        const map: Record<string, OrderStatus> = {};
        for (const o of list) map[o.id] = o.status;
        setDraftStatus(map);
      })
      .catch(() => {
        if (active) setErr("Network error while loading orders.");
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
        deducted?: boolean;
        balanceAdded?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setErr(data.error ?? "Status update failed.");
        return;
      }
      if (data.status === "delivered") {
        setMsg(
          data.deducted
            ? "Order marked delivered — stock deducted and total added to Delivered Balance."
            : "Order marked delivered — order total added to Delivered Balance."
        );
      } else if (data.restocked) {
        setMsg(`Status updated to ${data.status} and reserved inventory restocked.`);
      } else if (data.deducted) {
        setMsg(`Status updated to ${data.status} and stock deducted.`);
      } else {
        setMsg(`Order status updated to ${data.status}.`);
      }
      await refreshOrders(statusFilter, q);
    } catch {
      setErr("Unable to update order status.");
    }
  }

  async function handleDeleteOrder(order: AdminOrderRow) {
    if (!window.confirm(`Order #${order.orderNo} মুছে ফেলতে চান? এটা ফেরত আসবে না।`)) {
      return;
    }
    setMsg(null);
    setErr(null);
    setDeletingId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Failed to delete order.");
        return;
      }
      setMsg(`Order #${order.orderNo} deleted.`);
      await refreshOrders(statusFilter, q);
    } catch {
      setErr("Failed to delete order.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAssignSteadfast(orderId: string) {
    setMsg(null);
    setErr(null);
    setSteadfastBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/steadfast`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        trackingCode?: string;
        consignmentId?: string;
        error?: string;
      };
      if (!res.ok) {
        setErr(data.error ?? "Failed to dispatch to Steadfast.");
        return;
      }
      setMsg(
        `Dispatched to Steadfast Courier · Tracking ID: ${data.trackingCode} (CID: ${data.consignmentId})`
      );
      await refreshOrders(statusFilter, q);
    } catch {
      setErr("Failed to connect to Steadfast API.");
    } finally {
      setSteadfastBusyId(null);
    }
  }

  async function handleSyncSteadfast(orderId: string) {
    setMsg(null);
    setErr(null);
    setSteadfastBusyId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/steadfast`);
      const data = (await res.json()) as {
        courierStatus?: string;
        orderStatus?: OrderStatus;
        error?: string;
      };
      if (!res.ok) {
        setErr(data.error ?? "Failed to sync Steadfast status.");
        return;
      }
      setMsg(
        `Steadfast Live Status: ${data.courierStatus} · Order Status: ${data.orderStatus}`
      );
      await refreshOrders(statusFilter, q);
    } catch {
      setErr("Unable to sync courier status.");
    } finally {
      setSteadfastBusyId(null);
    }
  }

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  function handleExportOrdersCsv() {
    const header = [
      "Order No",
      "Status",
      "Channel",
      "Customer",
      "Phone",
      "District",
      "Address",
      "Items",
      "Subtotal",
      "Delivery Fee",
      "Total",
      "Steadfast Tracking",
      "Created At",
    ];
    const rows = orders.map((o) =>
      [
        `#${o.orderNo}`,
        o.status,
        o.paymentMethod === "whatsapp_cod"
          ? "WhatsApp COD"
          : o.paymentMethod === "landing_cod"
            ? "Landing COD"
            : "Web COD",
        o.customerName,
        o.phone,
        o.district,
        o.address,
        o.items.map((i) => `${i.nameSnapshot} (${i.sizeSnapshot} x${i.qty})`).join(" | "),
        o.subtotal,
        o.deliveryFee,
        o.total,
        o.courierTrackingCode ?? "",
        new Date(o.createdAt).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = [header.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skaymax-orders-${statusFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const completedBalance = orders
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + o.total, 0);
  const activePipelineBalance = orders
    .filter((o) => ["pending", "confirmed", "packed", "shipped"].includes(o.status))
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
            Fulfillment &amp; Courier
          </p>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            Order Management
          </h1>
          <p className="text-sm text-[#4d4d4d]">
            Marking orders as delivered adds funds to Delivered Balance; cancelled/returned orders automatically restock inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={handleExportOrdersCsv}
            disabled={orders.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-white px-3.5 py-2.5 font-bold text-[#141414] hover:border-[var(--orange)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#9c4c00]" />
            Export CSV
          </button>
          <div className="rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-3.5 py-2 text-[#14532d]">
            <span className="block text-[10px] font-bold uppercase">Delivered Balance</span>
            <strong className="font-[family-name:var(--font-head)] text-sm">
              {formatBdtEn(completedBalance)}
            </strong>
          </div>
          <div className="rounded-xl border border-[#dcd4ca] bg-white px-3.5 py-2 text-[#141414]">
            <span className="block text-[10px] font-bold text-[#5b534e] uppercase">Active Pipeline</span>
            <strong className="font-[family-name:var(--font-head)] text-sm">
              {formatBdtEn(activePipelineBalance)}
            </strong>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center">
        <div className="skx-rail-scroll flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {["all", ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-semibold uppercase ${
                statusFilter === st
                  ? "border-[#141414] bg-[#141414] text-white"
                  : "border-[#dcdcd8] bg-[#f4f4f2] text-[#141414]"
              }`}
            >
              {st === "all" ? "All" : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#4d4d4d]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order # or phone..."
            className="h-9 w-full rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] pr-3 pl-9 text-sm"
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
        <p className="text-sm text-[#4d4d4d]">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-[#dcdcd8] bg-white p-8 text-center text-sm text-[#4d4d4d]">
          No matching orders found.
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-[#dcdcd8] bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[#dcdcd8] pb-3.5 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-[family-name:var(--font-head)] text-lg font-bold">
                      Order #{order.orderNo}
                    </span>
                    <span className="rounded-full bg-[#141414] px-2.5 py-0.5 text-xs font-bold text-white uppercase">
                      {order.status}
                    </span>
                    {order.paymentMethod === "whatsapp_cod" && (
                      <span className="rounded-full bg-[#25d366]/20 px-2.5 py-0.5 text-xs font-bold text-[#085c27]">
                        WhatsApp Order
                      </span>
                    )}
                    {order.paymentMethod === "landing_cod" && (
                      <span className="rounded-full bg-[#fff5eb] px-2.5 py-0.5 text-xs font-bold text-[#9c4c00]">
                        Landing Ad Order
                      </span>
                    )}
                    {order.restockedAt && (
                      <span className="rounded-full bg-[#e9f9ef] px-2.5 py-0.5 text-xs font-semibold text-[#14532d]">
                        Restocked
                      </span>
                    )}
                    {order.phoneHistory && order.phoneHistory.returnedOrCancelledCount > 0 ? (
                      <span className="rounded-full bg-[#fdecec] px-2.5 py-0.5 text-xs font-bold text-[#c4201c]">
                        Alert · {order.phoneHistory.returnedOrCancelledCount} cancelled/returned
                      </span>
                    ) : order.phoneHistory && order.phoneHistory.deliveredCount > 0 ? (
                      <span className="rounded-full bg-[#e9f9ef] px-2.5 py-0.5 text-xs font-bold text-[#15803d]">
                        Trusted · {order.phoneHistory.deliveredCount} delivered
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#fff5eb] px-2.5 py-0.5 text-xs font-semibold text-[#9c4c00]">
                        New Buyer
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#4d4d4d]">
                    {order.customerName} · {order.phone} · {order.district}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#4d4d4d]">
                    <span>{order.address}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `addr-${order.id}`,
                          `${order.customerName}\n${order.phone}\n${order.address}, ${order.district}`
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dcd4ca] bg-[#faf7f3] px-2 py-0.5 text-[11px] font-semibold hover:border-[var(--orange)]"
                    >
                      {copiedKey === `addr-${order.id}` ? (
                        <>
                          <Check className="h-3 w-3 text-[#15803d]" />
                          Copied Address
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy Details
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-[family-name:var(--font-head)] text-xl font-bold">
                    {formatBdtEn(order.total)}
                  </p>
                  <p className="text-xs text-[#4d4d4d]">
                    {new Date(order.createdAt).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <div className="mt-2 flex flex-wrap justify-start gap-1.5 sm:justify-end">
                    <Link
                      href={`/admin/orders/${order.id}/invoice`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded border border-[#dcdcd8] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Invoice
                    </Link>
                    <Link
                      href={`/admin/orders/${order.id}/invoice?format=label`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded border border-[#dcdcd8] bg-[#f4f4f2] px-2.5 py-1 text-xs font-bold hover:border-[var(--orange)]"
                    >
                      Label (4×6)
                    </Link>
                  </div>
                </div>
              </div>

              <ul className="mt-3 grid list-none gap-1 text-sm text-[#141414]">
                {order.items.map((it) => (
                  <li key={it.id} className="flex justify-between">
                    <span>
                      {it.nameSnapshot} (Size {it.sizeSnapshot}) × {it.qty}
                    </span>
                    <span className="font-semibold">{formatBdtEn(it.unitPrice * it.qty)}</span>
                  </li>
                ))}
              </ul>

              {/* Steadfast Courier Assignment & Live Tracking Bar */}
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#ece6de] bg-[#faf7f3] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center">
                {order.courierTrackingCode ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#161412] px-2.5 py-0.5 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-wider text-[var(--orange)] uppercase">
                        <Truck className="h-3 w-3" />
                        Steadfast
                      </span>
                      <span className="font-mono text-xs font-bold text-[#141414]">
                        Tracking: {order.courierTrackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(`trk-${order.id}`, order.courierTrackingCode!)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dcd4ca] bg-white px-2 py-0.5 text-[11px] font-semibold hover:border-[var(--orange)]"
                      >
                        {copiedKey === `trk-${order.id}` ? (
                          <>
                            <Check className="h-3 w-3 text-[#15803d]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                      {order.courierConsignmentId && (
                        <span className="text-[11px] text-[#5b534e]">
                          CID: {order.courierConsignmentId}
                        </span>
                      )}
                      {order.courierStatus && (
                        <span className="rounded-full bg-[#fff5eb] px-2 py-0.5 text-[10px] font-bold text-[#9c4c00] uppercase">
                          {order.courierStatus}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={steadfastBusyId === order.id}
                        onClick={() => handleSyncSteadfast(order.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1 text-[11px] font-bold hover:border-[var(--orange)] disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${
                            steadfastBusyId === order.id ? "animate-spin" : ""
                          }`}
                        />
                        Sync Status
                      </button>
                      <a
                        href={`https://steadfast.com.bd/t/${encodeURIComponent(order.courierTrackingCode)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#161412] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[var(--orange)] hover:text-[#141414]"
                      >
                        Track <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-[#5b534e]">
                      <Truck className="h-4 w-4 text-[#9c4c00]" />
                      <span>Not assigned to a courier yet.</span>
                    </div>
                    {!["cancelled", "returned", "delivered"].includes(order.status) && (
                      <button
                        type="button"
                        disabled={steadfastBusyId === order.id}
                        onClick={() => handleAssignSteadfast(order.id)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border-b-2 border-[var(--orange)] bg-[#161412] px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold text-white hover:bg-[var(--red)] disabled:opacity-60 sm:w-auto"
                      >
                        <Truck className="h-3.5 w-3.5 text-[var(--orange)]" />
                        {steadfastBusyId === order.id
                          ? "Dispatching to Steadfast..."
                          : "Dispatch to Steadfast"}
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2.5 border-t border-[#dcdcd8] pt-3.5 sm:flex-row sm:items-center">
                <select
                  value={draftStatus[order.id] ?? order.status}
                  onChange={(e) =>
                    setDraftStatus((prev) => ({
                      ...prev,
                      [order.id]: e.target.value as OrderStatus,
                    }))
                  }
                  className="w-full rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3 py-1.5 text-sm font-semibold sm:w-auto"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st === "delivered" ? "delivered (add to balance)" : st}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={draftNote[order.id] ?? ""}
                  onChange={(e) =>
                    setDraftNote((prev) => ({ ...prev, [order.id]: e.target.value }))
                  }
                  placeholder="Optional internal note..."
                  className="w-full min-w-0 flex-1 rounded-lg border border-[#dcdcd8] px-3 py-1.5 text-sm"
                />

                <button
                  type="button"
                  onClick={() => handleUpdateStatus(order.id)}
                  className="w-full cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--red)] sm:w-auto"
                >
                  Update Status
                </button>
                <button
                  type="button"
                  disabled={deletingId === order.id}
                  onClick={() => handleDeleteOrder(order)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-4 py-2 text-xs font-bold text-[#c4201c] hover:bg-[#c4201c] hover:text-white disabled:opacity-50 sm:w-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === order.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
