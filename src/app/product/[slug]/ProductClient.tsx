"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { delivery, fulfillment, products, store, productSpecs, type ProductId } from "@/config/store";
import { formatBdt, getTotals, ORDER_STORAGE_KEY, sanitizeDraft, type OrderDraft } from "@/lib/order";
import { ArrowLeft, ArrowRight, CheckIcon, MinusIcon, PlusIcon } from "@/components/Icons";
import { MaskArt, MASK_VIEWS, type MaskArtView } from "@/components/art";
import { PriceBlock } from "@/components/PriceBlock";

const VIEWS: readonly MaskArtView[] = MASK_VIEWS;

const VIEW_LABELS: Record<MaskArtView, string> = {
  front: "Front",
  "three-quarter": "Three-quarter",
  side: "Side",
  detail: "Detail",
};

type ProductPageProps = {
  product: (typeof products)[number];
  hasVideo: boolean;
};

export default function ProductClient({ product, hasVideo }: ProductPageProps) {
  const router = useRouter();
  const [active, setActive] = useState<MaskArtView>("front");
  const [zoom, setZoom] = useState(false);
  const [qty, setQty] = useState(1);
  const [lightbox, setLightbox] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  const related = products.find((candidate) => candidate.id !== product.id);
  const deliveryFee = delivery.feeBdt;

  // Lightbox: focus trap, Esc/arrow navigation, focus return.
  useEffect(() => {
    if (!lightbox) return;
    lastFocused.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightbox(false);
        setZoom(false);
        return;
      }
      if (event.key === "ArrowRight") {
        setActive((prev) => VIEWS[(VIEWS.indexOf(prev) + 1) % VIEWS.length]);
      }
      if (event.key === "ArrowLeft") {
        setActive((prev) => VIEWS[(VIEWS.indexOf(prev) - 1 + VIEWS.length) % VIEWS.length]);
      }
      if (event.key === "Tab" && dialog) {
        const focusable = dialog.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      lastFocused.current?.focus();
    };
  }, [lightbox]);

  function addToOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let draft: OrderDraft = createDraftFromStorage();
    draft.quantities[product.id] = Math.max(draft.quantities[product.id] ?? 0, Math.min(store.maxQuantityPerProduct, qty));
    try {
      window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(draft));
    } catch { /* Storage unavailable — continue for this visit. */ }
    router.push("/order");
  }

  return <div className="product-page" id="top">
    <main id="main" className="checkout-main product-main">
      <div className="shell">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/#collection">Collection</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span>
        </nav>

        <div className="product-hero">
          <div className="product-gallery">
            <div className={`product-stage${zoom ? " product-stage--zoom" : ""}`} onDoubleClick={() => setZoom((previous) => !previous)}>
              <MaskArt product={product.id} view={active} className="product-stage__art" />
              <button type="button" className="product-stage__zoom" onClick={() => setZoom((previous) => !previous)} aria-label={zoom ? "Reset zoom" : "Zoom in"}>{zoom ? "Reset zoom" : "Zoom"}</button>
            </div>
            <div className="product-thumbs" role="group" aria-label="Mask views">
              {VIEWS.map((view) => <button key={view} type="button" className={`product-thumb${active === view ? " product-thumb--active" : ""}`} onClick={() => setActive(view)} aria-label={`View: ${VIEW_LABELS[view]}`} aria-pressed={active === view}>
                <MaskArt product={product.id} view={view} />
              </button>)}
            </div>
          </div>

          <div className="product-info">
            <div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> {product.editionLabel}</div>
            <h1 id="product-title">{product.name}</h1>
            <PriceBlock productId={product.id} priceBdt={product.priceBdt} compareAtPrice={product.compareAtPrice!} aboveLabel={<span className="price-block__label">ONGOING OFFER</span>} />
            <p className="product-info__description">{product.description}</p>

            <div className="product-specs">
              <h2>SPECIFICATIONS</h2>
              <dl>
                <div><dt>Materials</dt><dd>{productSpecs[product.id].materials}</dd></div>
                <div><dt>Finish</dt><dd>{productSpecs[product.id].finish}</dd></div>
                <div><dt>Edition</dt><dd>{productSpecs[product.id].edition}</dd></div>
                <div><dt>Certificate</dt><dd>{productSpecs[product.id].coa}</dd></div>
                <div><dt>Stand</dt><dd>{productSpecs[product.id].stand}</dd></div>
              </dl>
            </div>

            <div className="product-shipping">
              <h2>SHIPPING &amp; EXCHANGE</h2>
              <p>{fulfillment.shippingLabel} · {formatBdt(deliveryFee)} per order.</p>
              <p>{fulfillment.exchangeLabel}. {fulfillment.note}</p>
            </div>

            {hasVideo && <div className="product-video">
              <h2>WATCH THE MASK IN MOTION</h2>
              <video controls playsInline preload="metadata" aria-label={`${product.name} motion clip`}>
                <source src={`/assets/products/${product.id}-loop.mp4`} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>}

            <form onSubmit={addToOrder} className="product-add">
              <div className="quantity-stepper" role="group" aria-label={`${product.name} quantity`}>
                <button type="button" disabled={qty <= 1} onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label={`Decrease ${product.name} quantity`}><MinusIcon size={18} /></button>
                <output aria-live="polite" aria-label={`${qty} selected`}>{qty}</output>
                <button type="button" disabled={qty >= store.maxQuantityPerProduct} onClick={() => setQty((value) => Math.min(store.maxQuantityPerProduct, value + 1))} aria-label={`Increase ${product.name} quantity`}><PlusIcon size={18} /></button>
              </div>
              <button type="submit" className="button button--white product-add__cta">ADD TO ORDER <ArrowRight size={20} /></button>
            </form>
            <p className="product-add__assurance"><CheckIcon size={15} /> No account needed. Review your total before submitting.</p>
          </div>
        </div>

        <div className="product-mobile-cta">
          <Link href={`/order?product=${product.id}`} className="button button--white">VIEW FULL DETAILS <ArrowRight size={18} /></Link>
        </div>

        {related && <section className="product-related" aria-labelledby="related-title">
          <div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> YOU MAY ALSO LIKE</div>
          <h2 id="related-title">THE OTHER FACE.</h2>
          <Link href={`/product/${related.id}`} className="product-related__card">
            <span className="product-related__art"><MaskArt product={related.id} view="front" /></span>
            <span className="product-related__meta"><strong>{related.name}</strong><span>{formatBdt(related.priceBdt)}</span><ArrowRight size={18} /></span>
          </Link>
        </section>}
      </div>
    </main>

    {lightbox && <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${product.name} — ${VIEW_LABELS[active]} view`} ref={dialogRef} tabIndex={-1} onKeyDown={(event) => { if (event.key === "ArrowRight") setActive((prev) => VIEWS[(VIEWS.indexOf(prev) + 1) % VIEWS.length]); if (event.key === "ArrowLeft") setActive((prev) => VIEWS[(VIEWS.indexOf(prev) - 1 + VIEWS.length) % VIEWS.length]); }}>
      <div className="lightbox__backdrop" onClick={() => setLightbox(false)} aria-hidden="true" />
      <div className="lightbox__panel">
        <div className="lightbox__toolbar">
          <div className="lightbox__views" role="group" aria-label="Lightbox views">
            {VIEWS.map((view) => <button key={view} type="button" className={active === view ? " is-active" : ""} onClick={() => setActive(view)} aria-pressed={active === view}>{VIEW_LABELS[view]}</button>)}
          </div>
          <button type="button" className="lightbox__zoom" onClick={() => setZoom((previous) => !previous)}>{zoom ? "Reset zoom" : "Zoom"}</button>
          <button type="button" className="lightbox__close" onClick={() => setLightbox(false)} aria-label="Close lightbox">Close</button>
        </div>
        <div className={`lightbox__stage${zoom ? " lightbox__stage--zoom" : ""}`}>
          <MaskArt product={product.id} view={active} />
        </div>
        <p className="lightbox__hint">Use ← → to change views · Esc to close</p>
      </div>
    </div>}
  </div>;
}

function createDraftFromStorage(): OrderDraft {
  try {
    const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
    if (raw) return sanitizeDraft(JSON.parse(raw));
  } catch { /* Storage unavailable. */ }
  return { quantities: { "spider-man-mask": 0, "doctor-doom-mask": 0 }, customer: { fullName: "", phone: "", district: "", address: "", note: "" }, paymentMethod: "bkash", paymentDetails: { senderWallet: "", trxId: "" } };
}