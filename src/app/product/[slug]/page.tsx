import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { delivery, products, store, fulfillment, productSpecs, type ProductId } from "@/config/store";
import ProductClient from "./ProductClient";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.id }));
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((candidate) => candidate.id === slug);
  if (!product) return { title: "Mask not found — MYTHORIA", robots: { index: false, follow: false } };
  const videoPath = join(process.cwd(), "public", "assets", "products", `${product.id}-loop.mp4`);
  return {
    title: `${product.name} — MYTHORIA`,
    description: `${product.description} ${productSpecs[product.id].materials}. ${formatPrice(product.priceBdt)}. ${fulfillment.shippingLabel}.`,
    alternates: { canonical: `/product/${product.id}` },
    openGraph: {
      title: `${product.name} — MYTHORIA`,
      description: product.description,
      url: `/product/${product.id}`,
      images: [{ url: "/spidey.jpg", width: 1200, height: 630, alt: product.imageAlt }],
    },
    twitter: { title: `${product.name} — MYTHORIA`, description: product.description, images: ["/spidey.jpg"] },
  };
}

function formatPrice(amount: number): string {
  return `৳${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(amount)}`;
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = products.find((candidate) => candidate.id === slug) as (typeof products)[number] | undefined;
  if (!product) notFound();
  const hasVideo = existsSync(join(process.cwd(), "public", "assets", "products", `${product.id}-loop.mp4`));

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: [`${store.siteUrl}/spidey.jpg`],
    sku: product.id,
    brand: { "@type": "Brand", name: store.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: product.priceBdt,
      availability: `https://schema.org/${product.inStock ? "InStock" : "OutOfStock"}`,
      url: `${store.siteUrl}/product/${product.id}`,
    },
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <ProductClient product={product} hasVideo={hasVideo} />
  </>;
}