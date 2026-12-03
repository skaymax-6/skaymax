"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { motion, MotionConfig } from "motion/react";

const THEME_EVENT = "skx-theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  return () => window.removeEventListener(THEME_EVENT, callback);
}

function getThemeSnapshot(): "dark" | "light" {
  if (typeof window === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark") return "dark";
  if (attr === "light") return "light";
  return window.localStorage.getItem("skx-theme") === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "dark" | "light" {
  return "light";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const dark = theme === "dark";

  useEffect(() => {
    const stored = window.localStorage.getItem("skx-theme");
    if (stored === "dark" && document.documentElement.getAttribute("data-theme") !== "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("skx-theme", next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={toggleTheme}
        aria-label={dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
        title={dark ? "Light Mode" : "Dark Mode"}
        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
      >
        {dark ? <Sun className="h-4 w-4 text-[var(--orange)]" /> : <Moon className="h-4 w-4" />}
      </motion.button>
    </MotionConfig>
  );
}
