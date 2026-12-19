/* eslint-disable @next/next/no-img-element -- These thumbnails use the pre-optimized 360px WebP assets. */
import { delivery } from "@/config/store";
import { formatBdt, getTotals, type OrderDraft } from "@/lib/order";

export function PriceBreakdown({ subtotal, deliveryFee, total }: { subtotal: number; deliveryFee: number; total: number }) {
  return <div className="price-breakdown">
    <div><span>Subtotal</span><strong>{formatBdt(subtotal)}</strong></div>
    <div><span>{delivery.label}</span><strong>{formatBdt(deliveryFee)}</strong></div>
    <div className="price-breakdown__total"><span>Total</span><strong>{formatBdt(total)}</strong></div>
  </div>;
}

export function CheckoutSummary({ draft }: { draft: OrderDraft }) {
  const { lines, subtotal, deliveryFee, total } = getTotals(draft);
  return <>
    <div className="summary-items">
      {lines.length ? lines.map(({ product, quantity, lineTotal }) => <div className="summary-item" key={product.id}>
        <div className="summary-item__thumb"><img src={`${product.imageBase}-360.webp`} alt="" width="64" height="80" loading="lazy" /></div>
        <div className="summary-item__name"><strong>{product.name}</strong><span>QTY {String(quantity).padStart(2, "0")}</span></div>
        <strong className="summary-item__price">{formatBdt(lineTotal)}</strong>
      </div>) : <p className="summary-empty">Select a mask to see your order here.</p>}
    </div>
    <PriceBreakdown subtotal={subtotal} deliveryFee={deliveryFee} total={total} />
  </>;
}
