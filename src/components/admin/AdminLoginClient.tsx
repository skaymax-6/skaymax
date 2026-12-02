"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { authClient } from "@/features/auth/client";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setError(res.error.message ?? "ইমেইল বা পাসওয়ার্ড সঠিক নয়।");
        return;
      }

      const data = res.data as { twoFactorRedirect?: boolean } | null;
      if (data?.twoFactorRedirect) {
        setNeedsTwoFactor(true);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("লগইন করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTotp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({
        code: totpCode.trim(),
      });
      if (res.error) {
        setError(res.error.message ?? "2FA কোডটি সঠিক নয়।");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("2FA যাচাই করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f4f2] px-4 py-12 text-[#141414]">
      <div className="w-full max-w-[420px] rounded-2xl border border-[#dcdcd8] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/images/logo/skaymax-light.webp"
            alt="SkayMax"
            width={150}
            height={44}
            className="mb-3 h-11 w-auto"
          />
          <h1 className="font-[family-name:var(--font-head)] text-xl font-bold">
            {needsTwoFactor ? "2FA ভেরিফিকেশন" : "অ্যাডমিন ও স্টাফ লগইন"}
          </h1>
          <p className="mt-1 text-sm text-[#4d4d4d]">
            {needsTwoFactor
              ? "আপনার Authenticator অ্যাপ থেকে ৬-অঙ্কের কোড দিন।"
              : "অনুমোদিত ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।"}
          </p>
        </div>

        {!needsTwoFactor ? (
          <form onSubmit={handlePasswordLogin} className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold">
              ইমেইল
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@skaymax.com"
                className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3.5 py-2.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-semibold">
              পাসওয়ার্ড
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3.5 py-2.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-[#fdecec] px-3 py-2 text-sm font-semibold text-[#c4201c]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] py-3 font-[family-name:var(--font-head)] text-base font-bold text-white hover:bg-[var(--red)] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? "প্রবেশ করা হচ্ছে..." : "লগইন করুন"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyTotp} className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold">
              TOTP কোড (৬ সংখ্যা)
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3.5 py-2.5 text-center font-[family-name:var(--font-head)] text-xl tracking-widest focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-[#fdecec] px-3 py-2 text-sm font-semibold text-[#c4201c]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] py-3 font-[family-name:var(--font-head)] text-base font-bold text-white hover:bg-[var(--red)] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {loading ? "যাচাই হচ্ছে..." : "যাচাই করুন"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
