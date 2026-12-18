import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { buildStaticSitemapPaths, getSiteUrl } from "@/app/sitemap";
import {
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
  trackViewContent,
} from "@/lib/analytics/events";

describe("Phase 6: SEO sitemap/robots & analytics tracking", () => {
  const origSiteUrl = process.env.SITE_URL;

  afterEach(() => {
    process.env.SITE_URL = origSiteUrl;
  });

  it("builds robots.txt rules protecting admin, api, cart, checkout, and account", () => {
    process.env.SITE_URL = "https://skaymax.com/";
    expect(getSiteUrl()).toBe("https://skaymax.com");

    const r = robots();
    expect(r.sitemap).toBe("https://skaymax.com/sitemap.xml");
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toEqual(["/admin", "/api/", "/cart", "/checkout", "/account"]);
  });

  it("includes all public shop and policy paths in static sitemap list", () => {
    const paths = buildStaticSitemapPaths();
    expect(paths).toContain("/");
    expect(paths).toContain("/products");
    expect(paths).toContain("/about");
    expect(paths).toContain("/contact");
    expect(paths).toContain("/refund-policy");
    expect(paths).toContain("/privacy-policy");
    expect(paths).toContain("/terms");
    expect(paths).toContain("/track");
  });

  it("fires GA4 and Meta Pixel events safely when window.gtag / fbq exist", () => {
    const gtag = vi.fn();
    const fbq = vi.fn();
    window.gtag = gtag;
    window.fbq = fbq;

    trackViewContent({ id: "p1", name: "ব্ল্যাক পাঞ্জাবি", price: 2450 });
    trackAddToCart({ id: "p1", name: "ব্ল্যাক পাঞ্জাবি", price: 2450, qty: 2 });
    trackInitiateCheckout(4900, 2);
    trackPurchase(101, 4900);

    expect(gtag).toHaveBeenCalledTimes(4);
    expect(fbq).toHaveBeenCalledTimes(4);
    expect(fbq).toHaveBeenCalledWith(
      "track",
      "Purchase",
      {
        currency: "BDT",
        value: 4900,
        order_id: "101",
      },
      { eventID: "order-101" }
    );

    delete window.gtag;
    delete window.fbq;
  });
});
