import { MaskArt } from "@/components/art";
import type { ProductId } from "@/config/store";

type ProductArtworkProps = {
  imageBase: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Renders the original inline SVG illustration for a product. The optional
 *  720px WebP assets were never generated, so the SVG art is the canonical
 *  artwork and there are no broken image requests. */
function productIdFromBase(imageBase: string): ProductId | null {
  if (imageBase.includes("spider-man-mask")) return "spider-man-mask";
  if (imageBase.includes("doctor-doom-mask")) return "doctor-doom-mask";
  return null;
}

export function ProductArtwork({ imageBase, alt, sizes, className, priority = false }: ProductArtworkProps) {
  const productId = productIdFromBase(imageBase) ?? "spider-man-mask";
  return <span className={className} role="img" aria-label={alt} data-priority={priority ? "true" : undefined}>
    <MaskArt product={productId} view="front" />
  </span>;
}
