"use client";

import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Check, Copy, MapPin, MessageCircle, Phone, Send, Truck } from "lucide-react";
import { STORE_INFO } from "@/lib/config/business";

const TOPICS = [
  "পণ্য ও সাইজ তথ্য",
  "অর্ডার কনফার্মেশন ও ট্র্যাকিং",
  "সাইজ পরিবর্তন (এক্সচেঞ্জ)",
  "পাইকারি / কাস্টম অনুসন্ধান",
] as const;

export function ContactConciergeClient() {
  const [name, setName] = useState("");
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleCopyPhone() {
    try {
      await navigator.clipboard.writeText(STORE_INFO.phoneNormalized);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  }

  function handleWhatsAppSubmit(e: React.FormEvent) {
    e.preventDefault();
    const lines = [
      `আসসালামু আলাইকুম SkayMax টিম,`,
      name.trim() ? `নাম: ${name.trim()}` : null,
      `বিষয়: ${topic}`,
      message.trim() ? `বার্তা: ${message.trim()}` : null,
    ].filter(Boolean);
    const url = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          {/* Left: Direct Store Details */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-8"
          >
            <div>
              <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#b85a00] uppercase">
                Direct Channels
              </p>
              <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3vw,32px)] font-bold text-[var(--peach-ink)]">
                সরাসরি কথা বলুন বা ঠিকানায় আসুন
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[var(--peach-muted)]">
                যেকোনো পাঞ্জাবি বা ইমিরাতি থোবের সাইজ, রঙ কিংবা ডেলিভারি সংক্রান্ত প্রশ্নে আমরা
                দ্রুত সাড়া দিই।
              </p>
            </div>

            <div className="divide-y divide-[var(--peach-line)] border-y border-[var(--peach-line)]">
              <div className="flex items-start justify-between gap-4 py-5">
                <div className="flex items-start gap-3.5">
                  <Phone className="mt-1 h-5 w-5 shrink-0 text-[var(--orange)]" />
                  <div>
                    <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-[var(--peach-muted)] uppercase">
                      হটলাইন ও WhatsApp
                    </p>
                    <a
                      href={`tel:+${STORE_INFO.whatsappNumber}`}
                      className="mt-0.5 block font-[family-name:var(--font-head)] text-xl font-extrabold text-[var(--peach-ink)] hover:text-[var(--orange)]"
                    >
                      {STORE_INFO.phoneDisplay}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[var(--peach-line)] bg-[var(--peach-surface)] px-3 py-1.5 text-xs font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803d]" />
                      কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      কপি করুন
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start gap-3.5 py-5">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-[var(--orange)]" />
                <div>
                  <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-[var(--peach-muted)] uppercase">
                    স্টোর ঠিকানা
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-[var(--peach-ink)]">
                    {STORE_INFO.addressBn}
                  </p>
                  <p className="text-xs text-[var(--peach-muted)]">{STORE_INFO.addressEn}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-5">
                <Truck className="mt-1 h-5 w-5 shrink-0 text-[var(--orange)]" />
                <div>
                  <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-[var(--peach-muted)] uppercase">
                    সারা দেশে ডেলিভারি সময়
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--peach-ink)]">
                    ঢাকায় <strong>{STORE_INFO.deliveryEtaDhakaBn}</strong> · সারা বাংলাদেশে{" "}
                    <strong>{STORE_INFO.deliveryEtaOutsideBn}</strong> (ক্যাশ অন ডেলিভারি)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#25d366] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f] transition-transform hover:-translate-y-0.5"
              >
                <MessageCircle className="h-4 w-4" />
                সরাসরি WhatsApp
              </a>
              <a
                href={STORE_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center border border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] hover:border-[var(--orange)]"
              >
                Facebook পেজ
              </a>
              <a
                href={STORE_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center border border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] hover:border-[var(--orange)]"
              >
                Instagram
              </a>
            </div>
          </motion.div>

          {/* Right: Interactive WhatsApp Concierge Form */}
          <motion.form
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleWhatsAppSubmit}
            className="border-t-4 border-[var(--orange)] bg-[#171311] p-7 text-white shadow-xl md:p-10"
          >
            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
              Instant WhatsApp Desk
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold">
              সরাসরি মেসেজ পাঠান
            </h2>
            <p className="mt-1 text-sm text-[#c2bbb3]">
              নিচের তথ্য পূরণ করলেই সরাসরি আমাদের অফিশিয়াল WhatsApp ইনবক্সে মেসেজ ওপেন হবে।
            </p>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-1.5 text-xs font-bold tracking-wide text-[#e8dfd5] uppercase">
                আপনার নাম
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="h-12 border border-white/20 bg-white/5 px-4 text-sm font-normal text-white placeholder:text-white/40 focus-visible:border-[var(--orange)] focus-visible:outline-none"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-bold tracking-wide text-[#e8dfd5] uppercase">
                বিষয় নির্বাচন করুন
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-12 border border-white/20 bg-[#241f1b] px-4 text-sm font-normal text-white focus-visible:border-[var(--orange)] focus-visible:outline-none"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-bold tracking-wide text-[#e8dfd5] uppercase">
                আপনার বার্তা
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="যেমন: L সাইজের ব্ল্যাক পাঞ্জাবি সম্পর্কে জানতে চাই..."
                  className="border border-white/20 bg-white/5 px-4 py-3 text-sm font-normal text-white placeholder:text-white/40 focus-visible:border-[var(--orange)] focus-visible:outline-none"
                />
              </label>

              <button
                type="submit"
                className="mt-2 inline-flex cursor-pointer items-center justify-center gap-2 bg-[#25d366] py-4 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#08240f] transition-transform hover:-translate-y-0.5"
              >
                <Send className="h-4 w-4" />
                WhatsApp-এ বার্তা পাঠান
              </button>
            </div>
          </motion.form>
        </div>
      </div>
    </MotionConfig>
  );
}
