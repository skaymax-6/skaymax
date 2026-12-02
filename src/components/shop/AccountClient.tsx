"use client";

import Link from "next/link";
import { useState } from "react";
import { LogOut, MapPin, Package, Phone, ShieldOff } from "lucide-react";
import { BD_DISTRICTS } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";

interface AccountOrder {
  id: string;
  orderNo: number;
  status: string;
  total: number;
  district: string;
  address: string;
  createdAt: string;
  items: Array<{
    id: number;
    nameSnapshot: string;
    sizeSnapshot: string;
    unitPrice: number;
    qty: number;
  }>;
}

interface AccountClientProps {
  otpEnabled: boolean;
  initialUser: {
    id: string;
    phone: string;
    name: string | null;
  } | null;
  initialAddress: {
    line: string;
    district: string;
  } | null;
  initialOrders: AccountOrder[];
}

export function AccountClient({
  otpEnabled,
  initialUser,
  initialAddress,
  initialOrders,
}: AccountClientProps) {
  const [user, setUser] = useState(initialUser);
  const [orders, setOrders] = useState(initialOrders);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [addrLine, setAddrLine] = useState(initialAddress?.line ?? "");
  const [addrDistrict, setAddrDistrict] = useState(initialAddress?.district ?? "ঢাকা");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!user && !otpEnabled) {
    return (
      <div className="mx-auto max-w-[640px] rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-[#fbe2c8] text-[#b85a00]">
          <ShieldOff className="h-7 w-7" />
        </div>
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          ফোন OTP লগইন আপাতত বন্ধ আছে
        </h1>
        <p className="mt-2 text-base text-[var(--peach-muted)]">
          কোনো অ্যাকাউন্ট বা OTP ছাড়াই আপনি মাত্র ১ মিনিটে গেস্ট চেকআউটে অর্ডার করতে পারবেন
          এবং অর্ডার নম্বর দিয়ে অর্ডার ট্র্যাক করতে পারবেন।
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/products"
            className="rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white hover:bg-[var(--red)]"
          >
            সব পণ্য দেখুন
          </Link>
          <Link
            href="/track"
            className="rounded-lg border-2 border-[#1c1714] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#1c1714]"
          >
            অর্ডার ট্র্যাক করুন
          </Link>
        </div>
      </div>
    );
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = (await res.json()) as { sent?: boolean; error?: string };
      if (!res.ok) {
        setErr(data.error ?? "OTP পাঠানো যায়নি।");
        return;
      }
      setOtpSent(true);
    } catch {
      setErr("নেটওয়ার্ক সমস্যা।");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code, name: name.trim() || undefined }),
      });
      const data = (await res.json()) as {
        user?: { id: string; phone: string; name: string | null };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setErr(data.error ?? "OTP যাচাই হয়নি।");
        return;
      }
      setUser(data.user);
      const meRes = await fetch("/api/me/orders");
      if (meRes.ok) {
        const meData = (await meRes.json()) as {
          orders?: AccountOrder[];
          addresses?: Array<{ line: string; district: string }>;
        };
        setOrders(meData.orders ?? []);
        if (meData.addresses?.[0]) {
          setAddrLine(meData.addresses[0].line);
          setAddrDistrict(meData.addresses[0].district);
        }
      }
    } catch {
      setErr("OTP যাচাই করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/me/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ line: addrLine, district: addrDistrict }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErr(data.error ?? "ঠিকানা সেভ করা যায়নি।");
      return;
    }
    setMsg("ঠিকানা সংরক্ষণ করা হয়েছে।");
  }

  async function handleLogout() {
    await fetch("/api/me/addresses", { method: "DELETE" });
    setUser(null);
    setOrders([]);
    setOtpSent(false);
    setCode("");
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[460px] rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-7 shadow-xs">
        <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
          মোবাইল OTP লগইন
        </h1>
        <p className="mt-1 text-sm text-[var(--peach-muted)]">
          আপনার মোবাইল নম্বর দিয়ে অর্ডার হিস্ট্রি দেখুন।
        </p>

        {!otpSent ? (
          <form onSubmit={handleRequestOtp} className="mt-5 grid gap-4">
            <label className="grid gap-1 text-sm font-semibold">
              মোবাইল নম্বর
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-2.5 text-base font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              আপনার নাম (ঐচ্ছিক)
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-2.5 text-base font-normal"
              />
            </label>
            {err && <p className="text-sm font-semibold text-[#c4201c]">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] py-3 font-bold text-white"
            >
              {loading ? "পাঠানো হচ্ছে..." : "OTP পাঠান"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 grid gap-4">
            <label className="grid gap-1 text-sm font-semibold">
              ৬-অঙ্কের OTP কোড
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="rounded-lg border border-[#e3d9cc] bg-white px-4 py-2.5 text-center text-xl tracking-widest"
              />
            </label>
            {err && <p className="text-sm font-semibold text-[#c4201c]">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] py-3 font-bold text-white"
            >
              {loading ? "যাচাই হচ্ছে..." : "ভেরিফাই ও প্রবেশ করুন"}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6">
        <div>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            {user.name ?? "আমার অ্যাকাউন্ট"}
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--peach-muted)]">
            <Phone className="h-4 w-4" />
            {user.phone}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e3d9cc] bg-white px-4 py-2 text-sm font-bold text-[#c4201c]"
        >
          <LogOut className="h-4 w-4" />
          লগআউট
        </button>
      </div>

      <section className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6">
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-head)] text-lg font-bold">
          <MapPin className="h-5 w-5 text-[#b85a00]" />
          সংরক্ষিত ঠিকানা
        </h2>
        <form onSubmit={handleSaveAddress} className="mt-4 grid gap-3 sm:grid-cols-[1fr_200px_auto]">
          <input
            required
            value={addrLine}
            onChange={(e) => setAddrLine(e.target.value)}
            placeholder="বাসা/রোড, এলাকা, থানা"
            className="rounded-lg border border-[#e3d9cc] bg-white px-3.5 py-2.5 text-sm"
          />
          <select
            value={addrDistrict}
            onChange={(e) => setAddrDistrict(e.target.value)}
            className="rounded-lg border border-[#e3d9cc] bg-white px-3.5 py-2.5 text-sm"
          >
            {BD_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-[#1c1714] px-5 py-2.5 text-sm font-bold text-white"
          >
            সেভ করুন
          </button>
        </form>
        {msg && <p className="mt-2 text-sm font-semibold text-[#15803d]">{msg}</p>}
        {err && <p className="mt-2 text-sm font-semibold text-[#c4201c]">{err}</p>}
      </section>

      <section className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6">
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-head)] text-lg font-bold">
          <Package className="h-5 w-5 text-[#b85a00]" />
          অর্ডার হিস্ট্রি
        </h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--peach-muted)]">এখনো কোনো অর্ডার নেই।</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl border border-[#e3d9cc] bg-white p-4 text-sm">
                <div className="flex justify-between font-bold">
                  <span>অর্ডার #{o.orderNo}</span>
                  <span>{formatBdtBn(o.total)}</span>
                </div>
                <p className="text-xs text-[var(--peach-muted)]">
                  {o.status} · {o.district}
                </p>
                <ul className="mt-2 space-y-1 text-xs">
                  {o.items.map((it) => (
                    <li key={it.id}>
                      {it.nameSnapshot} ({it.sizeSnapshot}) × {toBnDigits(it.qty)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
