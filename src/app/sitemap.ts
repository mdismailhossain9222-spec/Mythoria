import type { MetadataRoute } from "next";
import { products, store } from "@/config/store";

// Checkout pages are intentionally noindex, so only the storefront and product
// detail pages are listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = [
    { url: store.siteUrl, lastModified: new Date(), changeFrequency: "monthly", priority: 1 },
  ];
  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${store.siteUrl}/product/${product.id}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));
  return [...staticEntries, ...productEntries];
}
