"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toBnDigits } from "@/lib/money";

interface AdminLoginClientProps {
  customerSignedIn?: boolean;
}

type AuthTab = "login" | "register";

export function AdminLoginClient({ customerSignedIn = false }: AdminLoginClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // 2FA state
  const [totpCode, setTotpCode] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regMasterKey, setRegMasterKey] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [showMasterKey, setShowMasterKey] = useState(false);

  // Feedback & lockout countdown
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  function switchTab(next: AuthTab) {
    setTab(next);
    setError(null);
    setNeedsTwoFactor(false);
    setTotpCode("");
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading || cooldownSec > 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        twoFactorRedirect?: boolean;
        retryAfterSeconds?: number;
        error?: string;
      };

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setCooldownSec(data.retryAfterSeconds);
        }
        setError(data.error ?? "ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
        return;
      }

      if (data.twoFactorRedirect) {
        setNeedsTwoFactor(true);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("লগইন করা যায়নি। নেটওয়ার্ক সংযোগ যাচাই করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTotp(e: React.FormEvent) {
    e.preventDefault();
    if (loading || cooldownSec > 0) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: totpCode.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        retryAfterSeconds?: number;
        error?: string;
      };

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setCooldownSec(data.retryAfterSeconds);
        }
        setError(data.error ?? "2FA কোডটি সঠিক নয়।");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("2FA যাচাই করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (loading || cooldownSec > 0) return;
    setError(null);

    if (regPassword !== regConfirmPassword) {
      setError("দুটি পাসওয়ার্ড মেলেনি।");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
          confirmPassword: regConfirmPassword,
          masterKey: regMasterKey.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        retryAfterSeconds?: number;
        error?: string;
      };

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setCooldownSec(data.retryAfterSeconds);
        }
        setError(data.error ?? "অ্যাডমিন রেজিস্ট্রেশন সম্পন্ন করা যায়নি।");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যার কারণে রেজিস্ট্রেশন করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#efeae3] px-4 py-10 text-[#141414]">
      <div className="w-full max-w-[470px] overflow-hidden rounded-2xl border border-[#dcd4ca] bg-white shadow-[0_24px_60px_-24px_rgba(20,16,12,0.22)]">
        {/* Obsidian Security Header */}
        <div className="bg-[#161412] px-7 pt-7 pb-6 text-center text-white">
          <Image
            src="/images/logo/skaymax-dark.webp"
            alt="SkayMax"
            width={150}
            height={44}
            className="mx-auto mb-3 h-10 w-auto"
          />
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-0.5 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected Admin Portal
          </p>
          <h1 className="mt-2.5 font-[family-name:var(--font-head)] text-xl font-bold">
            {needsTwoFactor
              ? "2FA নিরাপত্তা যাচাই"
              : tab === "login"
                ? "অ্যাডমিন লগইন"
                : "মাস্টার কী দিয়ে অ্যাডমিন রেজিস্টার"}
          </h1>
          <p className="mt-1 text-xs text-[#cfc8c3]">
            {needsTwoFactor
              ? "Authenticator অ্যাপ থেকে ৬-অঙ্কের কোড প্রবেশ করান"
              : tab === "login"
                ? "শুধুমাত্র অনুমোদিত অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন"
                : "সঠিক মাস্টার কী ও ব্যক্তিগত তথ্য দিয়ে নতুন অ্যাডমিন অ্যাকাউন্ট তৈরি করুন"}
          </p>
        </div>

        <div className="p-6 sm:p-7">
          {customerSignedIn && !needsTwoFactor && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#f28a1e]/35 bg-[#fff7ed] p-3 text-xs leading-relaxed text-[#7c3d0c]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#b85a00]" />
              <span>
                বর্তমান ব্রাউজার সেশনে অ্যাডমিন অনুমতি নেই। অনুগ্রহ করে অ্যাডমিন ইমেইল দিয়ে লগইন করুন অথবা মাস্টার কী দিয়ে অ্যাডমিন অ্যাকাউন্ট তৈরি করুন।
              </span>
            </div>
          )}

          {!needsTwoFactor && (
            <div
              role="tablist"
              aria-label="অ্যাডমিন প্রমাণীকরণ মোড"
              className="mb-6 grid grid-cols-2 rounded-full border border-[#e3d9cc] bg-[#f7f3ee] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "login"}
                onClick={() => switchTab("login")}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 font-[family-name:var(--font-head)] text-xs font-bold transition-all ${
                  tab === "login"
                    ? "bg-[#161412] text-white shadow-sm"
                    : "text-[#5b534e] hover:text-[#161412]"
                }`}
              >
                <Lock className="h-3.5 w-3.5 text-[var(--orange)]" />
                লগইন
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "register"}
                onClick={() => switchTab("register")}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 font-[family-name:var(--font-head)] text-xs font-bold transition-all ${
                  tab === "register"
                    ? "bg-[#161412] text-white shadow-sm"
                    : "text-[#5b534e] hover:text-[#161412]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--orange)]" />
                নতুন রেজিস্টার
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#c4201c]/25 bg-[#fdecec] px-3.5 py-2.5 text-sm font-semibold text-[#c4201c]"
            >
              <p>{error}</p>
              {cooldownSec > 0 && (
                <p className="mt-1 text-xs font-medium text-[#8f1815]">
                  পুনরায় চেষ্টা করা যাবে: {toBnDigits(cooldownSec)} সেকেন্ড পর
                </p>
              )}
            </div>
          )}

          {needsTwoFactor ? (
            <form onSubmit={handleVerifyTotp} className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-semibold">
                TOTP কোড (৬ সংখ্যা)
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  autoFocus
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                  className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-3 text-center font-[family-name:var(--font-head)] text-xl tracking-[0.35em] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                />
              </label>

              <button
                type="submit"
                disabled={loading || cooldownSec > 0}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#161412] py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                {loading ? "যাচাই হচ্ছে..." : "যাচাই করে প্রবেশ করুন"}
              </button>

              <button
                type="button"
                onClick={() => switchTab("login")}
                className="cursor-pointer text-center text-xs font-semibold text-[#5b534e] hover:text-[#161412] hover:underline"
              >
                ← লগইনে ফিরে যান
              </button>
            </form>
          ) : tab === "login" ? (
            <form onSubmit={handlePasswordLogin} className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-semibold">
                অ্যাডমিন ইমেইল
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@skaymax.local"
                  className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-semibold">
                পাসওয়ার্ড
                <div className="relative">
                  <input
                    type={showLoginPw ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] py-2.5 pr-11 pl-3.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  />
                  <button
                    type="button"
                    aria-label={showLoginPw ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                    onClick={() => setShowLoginPw((v) => !v)}
                    className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center text-[#5b534e] hover:text-[#161412]"
                  >
                    {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading || cooldownSec > 0}
                className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#161412] py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Lock className="h-4 w-4 text-[var(--orange)]" />
                {loading
                  ? "প্রবেশ করা হচ্ছে..."
                  : cooldownSec > 0
                    ? `অপেক্ষা করুন (${toBnDigits(cooldownSec)}সে.)`
                    : "অ্যাডমিন প্যানেলে প্রবেশ করুন"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="grid gap-3.5">
              <label className="grid gap-1 text-xs font-semibold">
                পূর্ণ নাম
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="যেমন: মাহাফুজুর রহমান"
                  className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                />
              </label>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  ইমেইল
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@skaymax.com"
                    className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  />
                </label>

                <label className="grid gap-1 text-xs font-semibold">
                  মোবাইল নম্বর
                  <input
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  পাসওয়ার্ড
                  <div className="relative">
                    <input
                      type={showRegPw ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="কমপক্ষে ৮ অক্ষর"
                      className="w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] py-2.5 pr-10 pl-3.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                    />
                    <button
                      type="button"
                      aria-label={showRegPw ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                      onClick={() => setShowRegPw((v) => !v)}
                      className="absolute inset-y-0 right-0 grid w-9 cursor-pointer place-items-center text-[#5b534e] hover:text-[#161412]"
                    >
                      {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <label className="grid gap-1 text-xs font-semibold">
                  পাসওয়ার্ড নিশ্চিত করুন
                  <input
                    type={showRegPw ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="পুনরায় পাসওয়ার্ড দিন"
                    className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3.5 py-2.5 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  />
                </label>
              </div>

              <p className="text-[11px] text-[#6b645e]">
                পাসওয়ার্ডে অন্তত ৮ অক্ষর, ১টি ইংরেজি অক্ষর ও ১টি সংখ্যা থাকতে হবে।
              </p>

              <label className="grid gap-1 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#161412]">
                  <KeyRound className="h-3.5 w-3.5 text-[#b85a00]" />
                  মাস্টার কী (Master Key)
                </span>
                <div className="relative">
                  <input
                    type={showMasterKey ? "text" : "password"}
                    required
                    autoComplete="off"
                    value={regMasterKey}
                    onChange={(e) => setRegMasterKey(e.target.value)}
                    placeholder="গোপন মাস্টার কী দিন"
                    className="w-full rounded-lg border border-[#d6c7b4] bg-[#fffaf3] py-2.5 pr-11 pl-3.5 font-mono text-sm font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  />
                  <button
                    type="button"
                    aria-label={showMasterKey ? "মাস্টার কী লুকান" : "মাস্টার কী দেখুন"}
                    onClick={() => setShowMasterKey((v) => !v)}
                    className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center text-[#5b534e] hover:text-[#161412]"
                  >
                    {showMasterKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading || cooldownSec > 0}
                className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#161412] py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4 text-[var(--orange)]" />
                {loading
                  ? "তৈরি করা হচ্ছে..."
                  : cooldownSec > 0
                    ? `অপেক্ষা করুন (${toBnDigits(cooldownSec)}সে.)`
                    : "মাস্টার কী দিয়ে রেজিস্টার করুন"}
              </button>
            </form>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece6de] pt-4 text-[11px] text-[#6b645e]">
            <span>Rate Limited · Anti-Bypass Protected</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-semibold text-[#161412] hover:text-[var(--orange)]"
            >
              <ArrowLeft className="h-3 w-3" /> দোকানে ফিরুন
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
