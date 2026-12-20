"use client";

import { products, type ProductId } from "@/config/store";
import { formatBdt } from "@/lib/order";

interface PriceBlockProps {
  productId: ProductId;
  priceBdt: number;
  compareAtPrice: number;
  aboveLabel?: React.ReactNode;
}

export function PriceBlock({ productId, priceBdt, compareAtPrice, aboveLabel }: PriceBlockProps) {
  const product = products.find((p) => p.id === productId);
  const name = product?.name ?? "this item";
  const save = compareAtPrice - priceBdt;

  return (
    <div className="price-block">
      {aboveLabel && <span className="price-block__label">{aboveLabel}</span>}
      <span className="price-block__mrp" aria-label={`Regular price for ${name}`}>
        <span className="price-block__strike">{formatBdt(compareAtPrice)}</span>
      </span>
      <span className="price-block__offer">{formatBdt(priceBdt)}</span>
      {save > 0 && (
        <span className="price-block__save">SAVE {formatBdt(save)}</span>
      )}
    </div>
  );
}
