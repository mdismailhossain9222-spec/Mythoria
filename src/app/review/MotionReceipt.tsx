"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { delivery, products, store, whatsappHref, type ProductId } from "@/config/store";
import { formatBdt, getOrderLines, getTotals, ORDER_STORAGE_KEY, sanitizeDraft, type OrderDraft } from "@/lib/order";
import { MaskArt } from "@/components/art";

export default function MotionReceipt() {
  const router = useRouter();
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [missing, setMissing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loaded: OrderDraft | null = null;
    try {
      const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
      if (raw) loaded = sanitizeDraft(JSON.parse(raw));
    } catch { /* Storage unavailable. */ }
    queueMicrotask(() => {
      if (cancelled) return;
      if (!loaded || getOrderLines(loaded).length === 0) setMissing(true);
      else setDraft(loaded);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (missing) router.replace("/order");
  }, [missing, router]);

  if (missing) {
    return <div className="review shell" role="status">Redirecting to your order…</div>;
  }
  if (!draft) {
    return <div className="review shell" role="status">Preparing your receipt…</div>;
  }

  const lines = getOrderLines(draft);
  const { subtotal, deliveryFee, total, itemCount } = getTotals(draft);
  const selected = lines.map(({ product, quantity, lineTotal }) => ({ product, quantity, lineTotal }));

  return <div className="review" id="top">
    <main id="main" className="checkout-main review-main">
      <div className="shell">
        <div className="eyebrow review__eyebrow"><span className="diamond-mark" aria-hidden="true" /> MOTION RECEIPT / 001</div>
        <h1 className="review__title">YOUR ORDER,<br /><span>IN MOTION.</span></h1>

        <div className="receipt" role="region" aria-label="Animated order receipt">
          {/* web lines stroke-draw */}
          <svg className="receipt__web" viewBox="0 0 400 240" aria-hidden="true" preserveAspectRatio="none">
            <g className="receipt__web-lines" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M20 20 L380 220" />
              <path d="M380 20 L20 220" />
              <path d="M20 120 L380 120" />
              <path d="M200 20 L200 220" />
            </g>
          </svg>

          {/* mask drop-in */}
          <div className="receipt__mask" aria-hidden="true">
            <MaskArt product={selected[0]?.product.id as ProductId} view="front" />
          </div>

          <div className="receipt__paper">
            <div className="receipt__head">
              <span className="receipt__brand">MYTHORIA</span>
              <span className="receipt__meta">DRAFT RECEIPT · #{String(itemCount).padStart(2, "0")} MASKS</span>
            </div>

            <ul className="receipt__lines">
              {selected.map(({ product, quantity, lineTotal }) => <li key={product.id}>
                <span className="receipt__line-name">{product.name} <small>× {quantity}</small></span>
                <span className="receipt__line-total">{formatBdt(lineTotal)}</span>
              </li>)}
            </ul>

            <div className="receipt__totals">
              <div><span>Subtotal</span><strong>{formatBdt(subtotal)}</strong></div>
              <div><span>{delivery.label}</span><strong>{formatBdt(deliveryFee)}</strong></div>
              <div className="receipt__total"><span>Total</span><strong>{formatBdt(total)}</strong></div>
            </div>

            <div className="receipt__stamp" aria-hidden="true"><span>EDITION</span><strong>{selected[0]?.product.editionLabel.split(" / ")[0] ?? "01"}</strong></div>

            <div className="receipt__actions">
              <button type="button" className="button button--white" onClick={() => { setConfirming(true); router.push("/payment"); }} disabled={confirming}>
                CONFIRM &amp; PAY
              </button>
              <Link href="/order" className="text-link text-link--light">EDIT ORDER <span aria-hidden="true">→</span></Link>
              <button type="button" className="receipt__print" onClick={() => window.print()}>PRINT RECEIPT</button>
              <a href={whatsappHref(`Hello MYTHORIA, I want to confirm my order. Total ${formatBdt(total)}`)} target="_blank" rel="noopener noreferrer" className="text-link text-link--light">SHARE ON WHATSAPP <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </div>
        <p className="review__note">This is a preview. Your order is not submitted until you confirm payment on the next step.</p>
      </div>
    </main>
  </div>;
}