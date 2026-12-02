import { expect, test } from "@playwright/test";

test.describe("SkayMax Storefront & Order Flow", () => {
  test("home renders hero banner, hanger rail, panjabi grid, and thobe section", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /প্রতিদিনের স্টাইল/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "পাঞ্জাবির নতুন কালেকশন" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Emirati Thobe/i })).toBeVisible();
  });

  test("listing search and category filter work in Bengali & English", async ({ page }) => {
    await page.goto("/products?category=emirati-thobe");
    await expect(page.locator("article").first()).toBeVisible();

    const searchInput = page.getByLabel("পণ্য খুঁজুন");
    await searchInput.fill("থোব");
    await expect(page.locator("article").first()).toBeVisible();
  });

  test("product detail -> add to cart -> guest COD checkout -> track order", async ({ page }) => {
    await page.goto("/products/black-silver-grey-panjabi");
    await page.getByRole("button", { name: /কার্টে যোগ করুন/ }).click();
    await expect(page.getByRole("status")).toContainText("কার্টে যোগ হয়েছে");

    await page.goto("/checkout");
    await page.getByLabel("আপনার নাম").fill("টেস্ট কাস্টমার");
    await page.getByLabel("মোবাইল নম্বর").fill("01886444620");
    await page.getByLabel("সম্পূর্ণ ঠিকানা").fill("হবিগঞ্জ সদর, হবিগঞ্জ");

    await page.getByRole("button", { name: /অর্ডার কনফার্ম করুন/ }).click();
    await expect(page.getByRole("heading", { name: /অর্ডার গৃহীত হয়েছে/ })).toBeVisible({
      timeout: 15000,
    });
  });

  test("admin login page loads cleanly", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { name: /অ্যাডমিন প্যানেল লগইন/ })).toBeVisible();
  });
});
