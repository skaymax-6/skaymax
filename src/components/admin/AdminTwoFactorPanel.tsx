"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { authClient } from "@/features/auth/client";

interface AdminTwoFactorPanelProps {
  twoFactorEnabled: boolean;
  isAdmin: boolean;
}

export function AdminTwoFactorPanel({
  twoFactorEnabled,
  isAdmin,
}: AdminTwoFactorPanelProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!isAdmin) return null;

  async function handleStartSetup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.twoFactor.enable({ password });
      if (res.error) {
        setError(res.error.message ?? "Unable to initialize 2FA setup.");
        return;
      }
      const data = res.data as { totpURI?: string; backupCodes?: string[] } | null;
      setTotpUri(data?.totpURI ?? null);
      setBackupCodes(data?.backupCodes ?? []);
    } catch {
      setError("Failed to start 2FA setup.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: verifyCode.trim() });
      if (res.error) {
        setError(res.error.message ?? "Invalid authenticator code.");
        return;
      }
      setMessage("Admin 2FA enabled successfully.");
      setTotpUri(null);
      router.refresh();
    } catch {
      setError("Unable to verify authenticator code.");
    } finally {
      setLoading(false);
    }
  }

  if (twoFactorEnabled && !totpUri) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-medium text-[#14532d]">
        <ShieldCheck className="h-5 w-5 flex-none" />
        <span>Admin Two-Factor Authentication (2FA) is active.</span>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border-2 border-[var(--orange)] bg-white p-6 shadow-xs">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-6 w-6 flex-none text-[var(--orange)]" />
        <div className="flex-1">
          <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
            Enable Admin Two-Factor Authentication (2FA)
          </h2>
          <p className="mt-1 text-sm text-[#4d4d4d]">
            Protect this administrator account by activating TOTP 2FA.
          </p>

          {!totpUri ? (
            <form onSubmit={handleStartSetup} className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your current password"
                className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="cursor-pointer rounded-lg bg-[#141414] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-60"
              >
                {loading ? "Generating..." : "Enable 2FA Setup"}
              </button>
            </form>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-[#f4f4f2] p-3 text-xs">
                <p className="font-bold">Authenticator Setup URI:</p>
                <code className="mt-1 block break-all text-[#141414]">{totpUri}</code>
                {backupCodes.length > 0 && (
                  <div className="mt-3">
                    <p className="font-bold">Backup Recovery Codes (save safely):</p>
                    <p className="mt-1 font-mono">{backupCodes.join("  ")}</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleConfirmCode} className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="6-digit code"
                  className="rounded-lg border border-[#dcdcd8] bg-[#f4f4f2] px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="cursor-pointer rounded-lg bg-[#141414] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--red)]"
                >
                  Verify &amp; Activate
                </button>
              </form>
            </div>
          )}

          {error && <p className="mt-3 text-sm font-semibold text-[#c4201c]">{error}</p>}
          {message && <p className="mt-3 text-sm font-semibold text-[#15803d]">{message}</p>}
        </div>
      </div>
    </section>
  );
}
