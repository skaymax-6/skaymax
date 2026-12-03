import { expect, test, type Page } from "@playwright/test";

function attachErrorListeners(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`PAGEERROR: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`CONSOLE ERROR: ${msg.text()}`);
    }
  });
  page.on("response", (res) => {
    if (res.status() >= 500) {
      errors.push(`HTTP ${res.status()} on ${res.url()}`);
    }
  });
  return errors;
}

test.describe("SkayMax Storefront, Checkout & Admin Flow", () => {
  test("all public routes load cleanly with zero console/page/5xx errors", async ({ page }) => {
    const errors = attachErrorListeners(page);
    const routes = [
      "/",
      "/products",
      "/products/black-silver-grey-panjabi",
      "/cart",
      "/checkout",
      "/track",
      "/account",
      "/about",
      "/contact",
      "/refund-policy",
      "/privacy-policy",
      "/terms",
      "/admin/login",
    ];

    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status(), `Route ${route} failed`).toBeLessThan(400);
    }

    expect(errors).toEqual([]);
  });

  test("home renders hero banner, hanger rail, panjabi grid, and thobe section", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /প্রতিদিনের স্টাইল/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "পাঞ্জাবির নতুন কালেকশন" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Emirati Thobe/i })).toBeVisible();

    // Clicking any hanging Panjabi in the hanger rail navigates directly to product details
    await page.locator("#collection a[href^='/products/']").first().click();
    await expect(page).toHaveURL(/\/products\/.+/);
    await expect(page.getByRole("button", { name: /কার্টে যোগ করুন/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("listing search and category filter work in Bengali & English", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.goto("/products?category=emirati-thobe", { waitUntil: "networkidle" });
    await expect(page.locator("article").first()).toBeVisible();

    const searchInput = page.getByLabel("পণ্য খুঁজুন");
    await searchInput.fill("থোব");
    await expect(page.locator("article").first()).toBeVisible();

    await page.goto("/products?q=kalo+panjabe", { waitUntil: "networkidle" });
    await expect(page.getByText("ব্ল্যাক + সিলভার গ্রে").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("smart fit finder, theme toggle & stock-out alert work cleanly", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /ডার্ক মোড চালু করুন/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /লাইট মোড চালু করুন/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.goto("/products/black-silver-grey-panjabi", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /সঠিক সাইজ খুঁজুন/ }).click();
    await expect(page.getByRole("dialog", { name: /স্মার্ট সাইজ ফাইন্ডার/ })).toBeVisible();
    await page.getByRole("button", { name: /সাইজ বেছে নিন/ }).click();

    await page.goto("/products/slate-grey-black-panjabi", { waitUntil: "networkidle" });
    await page.getByLabel("স্টক অ্যালার্ট মোবাইল নম্বর").fill("01886444620");
    await page.getByRole("button", { name: "জানান" }).click();
    await expect(page.getByRole("status")).toContainText("স্টকে আসামাত্রই");
    expect(errors).toEqual([]);
  });

  test("product detail -> add to cart -> guest COD checkout -> track order", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.goto("/products/black-silver-grey-panjabi", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /কার্টে যোগ করুন/ }).click();
    await expect(page.getByRole("status")).toContainText("কার্টে যোগ হয়েছে");

    await page.goto("/checkout", { waitUntil: "networkidle" });
    await page.getByLabel("আপনার নাম").fill("টেস্ট কাস্টমার");
    await page.getByLabel("মোবাইল নম্বর").fill("01886444620");
    await page.getByLabel("পূর্ণ ঠিকানা").fill("হবিগঞ্জ সদর, হবিগঞ্জ");

    await page.getByRole("button", { name: /অর্ডার কনফার্ম করুন/ }).click();
    await expect(page.getByRole("heading", { name: /অর্ডার গৃহীত হয়েছে/ })).toBeVisible({
      timeout: 15000,
    });

    await page.getByRole("main").getByRole("link", { name: /অর্ডার ট্র্যাক করুন/ }).click();
    await expect(page.getByRole("heading", { name: "আপনার অর্ডার ট্র্যাক করুন" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("admin login logs into admin panel cleanly", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.goto("/admin/login", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /অ্যাডমিন ও স্টাফ লগইন/ })).toBeVisible();

    const adminEmail = process.env.ADMIN_EMAIL ?? "admin@skaymax.local";
    const adminPassword = process.env.ADMIN_PASSWORD ?? "SkayMax!Admin2026";
    await page.getByLabel("ইমেইল").fill(adminEmail);
    await page.getByLabel("পাসওয়ার্ড").fill(adminPassword);
    await page.getByRole("button", { name: /লগইন করুন/ }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /অ্যাডমিন ওভারভিউ/ })).toBeVisible();

    await page.goto("/admin/orders", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /অর্ডার ম্যানেজমেন্ট/ })).toBeVisible();

    await page.goto("/admin/products", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /পণ্য, ছবি ও স্টক ম্যানেজমেন্ট/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("mobile viewport has zero horizontal overflow and renders native bottom bar", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/products", "/products/black-silver-grey-panjabi", "/cart", "/about", "/contact"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow on mobile for ${route}`).toBe(false);
    }
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("navigation", { name: "মোবাইল ন্যাভিগেশন" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
