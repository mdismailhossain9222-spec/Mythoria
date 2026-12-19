import type { MetadataRoute } from "next";
import { store } from "@/config/store";

// Checkout pages are intentionally noindex, so only the storefront is listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: store.siteUrl, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }];
}
