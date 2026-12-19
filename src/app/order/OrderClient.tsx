"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { delivery, districts, products, store, type ProductId } from "@/config/store";
import { ArrowLeft, ArrowRight, CheckIcon, LockIcon, MinusIcon, PlusIcon } from "@/components/Icons";
import { CheckoutSummary } from "@/components/CheckoutSummary";
import { ProductArtwork } from "@/components/ProductArtwork";
import { SiteFooter, SiteHeader, SupportLinks } from "@/components/SiteChrome";
import { formatBdt, getTotals, RECEIPT_STORAGE_KEY, validateDraft, type Customer, type FieldErrors } from "@/lib/order";
import { useOrderDraft } from "@/hooks/useOrderDraft";

export default function OrderClient() {
  const router = useRouter();
  const { draft, setDraft, ready, saveNow } = useOrderDraft({ preselectFromUrl: true });
  const [errors, setErrors] = useState<FieldErrors>({});
  const { total, itemCount } = getTotals(draft);

  useEffect(() => {
    try { window.sessionStorage.removeItem(RECEIPT_STORAGE_KEY); } catch { /* Storage may be unavailable. */ }
  }, []);

  function changeQuantity(id: ProductId, quantity: number) {
    setDraft((previous) => ({ ...previous, quantities: { ...previous.quantities, [id]: Math.max(0, Math.min(store.maxQuantityPerProduct, quantity)) } }));
    setErrors((previous) => ({ ...previous, items: undefined }));
  }

  function changeCustomer(field: keyof Customer, value: string) {
    setDraft((previous) => ({ ...previous, customer: { ...previous.customer, [field]: value } }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateDraft(draft);
    setErrors(nextErrors);
    const firstError = (Object.keys(nextErrors) as (keyof FieldErrors)[])[0];
    if (firstError) {
      requestAnimationFrame(() => document.getElementById(firstError === "items" ? "mask-selection" : firstError)?.focus());
      return;
    }
    saveNow();
    router.push("/payment");
  }

  return <div className="checkout-page" id="top"><SiteHeader />
    <main id="main" className="checkout-main"><div className="shell">
      <Link href="/#collection" className="checkout-back"><ArrowLeft size={17} /> BACK TO THE COLLECTION</Link>
      <div className="checkout-topline"><div><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> THE MYTHORIA EXPERIENCE / 001</div><h1>MAKE IT <span>YOURS.</span></h1><p>Two icons. Your call. Build the collection your way.</p></div><div className="checkout-steps" aria-label="Checkout progress"><span className="checkout-steps__active"><strong>01</strong> YOUR ORDER</span><span className="checkout-steps__connector" /><span><strong>02</strong> PAYMENT</span></div></div>
      <div className="checkout-grid">
        <form id="order-form" className="checkout-form" noValidate onSubmit={handleContinue}>
          <section className="checkout-panel mask-selector" aria-labelledby="mask-selection"><div className="panel-heading"><span className="panel-heading__number">01 /</span><div><h2 id="mask-selection" tabIndex={-1}>CHOOSE YOUR MASKS</h2><p>Select one or both. Set your quantity.</p></div></div>
            <div className="order-products">{products.map((product) => {
              const quantity = draft.quantities[product.id];
              return <div className={`order-product order-product--${product.artDirection}${quantity ? " order-product--selected" : ""}`} key={product.id}>
                <div className="order-product__art-wrap"><ProductArtwork imageBase={product.imageBase} alt={product.imageAlt} sizes="(max-width: 600px) 104px, 152px" className="order-product__art" /></div>
                <div className="order-product__details"><div className="order-product__label">{product.editionLabel}</div><h3>{product.name}</h3><p>{product.shortDescription}</p><strong className="order-product__price">{formatBdt(product.priceBdt)}</strong>
                  <div className="order-product__controls"><button type="button" className="select-mask" aria-pressed={quantity > 0} onClick={() => changeQuantity(product.id, quantity ? 0 : 1)} disabled={!ready || !product.inStock} aria-label={`${quantity ? "Remove" : "Add"} ${product.name} ${quantity ? "from" : "to"} order`}><span className="select-mask__box">{quantity > 0 && <CheckIcon size={13} />}</span>{product.inStock ? (quantity ? "ADDED" : "ADD TO ORDER") : "SOLD OUT"}</button>
                    {quantity > 0 && <div className="quantity-stepper" role="group" aria-label={`${product.name} quantity`}><button type="button" disabled={!ready || quantity <= 1} onClick={() => changeQuantity(product.id, quantity - 1)} aria-label={`Decrease ${product.name} quantity`}><MinusIcon size={15} /></button><output aria-live="polite" aria-label={`${quantity} selected`}>{quantity}</output><button type="button" disabled={!ready || quantity >= store.maxQuantityPerProduct} onClick={() => changeQuantity(product.id, quantity + 1)} aria-label={`Increase ${product.name} quantity`}><PlusIcon size={15} /></button></div>}
                  </div>
                </div>
              </div>;
            })}</div>
            {errors.items && <p className="form-error panel-error" role="alert">{errors.items}</p>}
          </section>

          <section className="checkout-panel delivery-panel" aria-labelledby="delivery-heading"><div className="panel-heading"><span className="panel-heading__number">02 /</span><div><h2 id="delivery-heading">WHERE TO?</h2><p>A few details to complete your order.</p></div></div>
            <div className="form-grid">
              <div className="field field--full"><label htmlFor="fullName">FULL NAME <span aria-hidden="true">*</span></label><input id="fullName" name="name" type="text" autoComplete="name" value={draft.customer.fullName} onChange={(event) => changeCustomer("fullName", event.target.value)} placeholder="Your full name" maxLength={100} required aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} />{errors.fullName && <span id="fullName-error" className="field-error" role="alert">{errors.fullName}</span>}</div>
              <div className="field"><label htmlFor="phone">PHONE NUMBER <span aria-hidden="true">*</span></label><input id="phone" name="tel" type="tel" inputMode="tel" autoComplete="tel" value={draft.customer.phone} onChange={(event) => changeCustomer("phone", event.target.value)} placeholder="01XXXXXXXXX" maxLength={30} required aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : "phone-help"} /><span id="phone-help" className="field-help">Bangladesh number, e.g. 01712345678</span>{errors.phone && <span id="phone-error" className="field-error" role="alert">{errors.phone}</span>}</div>
              <div className="field"><label htmlFor="district">DISTRICT <span aria-hidden="true">*</span></label><div className="select-wrap"><select id="district" name="address-level1" autoComplete="address-level1" value={draft.customer.district} onChange={(event) => changeCustomer("district", event.target.value)} required aria-invalid={!!errors.district} aria-describedby={errors.district ? "district-error" : undefined}><option value="">Select district</option>{districts.map((district) => <option key={district} value={district}>{district}</option>)}</select></div>{errors.district && <span id="district-error" className="field-error" role="alert">{errors.district}</span>}</div>
              <div className="field field--full"><label htmlFor="address">FULL DELIVERY ADDRESS <span aria-hidden="true">*</span></label><textarea id="address" name="street-address" autoComplete="street-address" rows={3} value={draft.customer.address} onChange={(event) => changeCustomer("address", event.target.value)} placeholder="House, road, area, and any helpful directions" maxLength={500} required aria-invalid={!!errors.address} aria-describedby={errors.address ? "address-error" : undefined} />{errors.address && <span id="address-error" className="field-error" role="alert">{errors.address}</span>}</div>
              <div className="field field--full"><label htmlFor="note">ORDER NOTE <span className="field-optional">OPTIONAL</span></label><textarea id="note" name="note" rows={2} value={draft.customer.note} onChange={(event) => changeCustomer("note", event.target.value)} placeholder="Anything we should know?" maxLength={500} aria-invalid={!!errors.note} aria-describedby={errors.note ? "note-error" : undefined} />{errors.note && <span id="note-error" className="field-error" role="alert">{errors.note}</span>}</div>
            </div>
          </section>
          <div className="delivery-note"><span className="delivery-note__icon"><CheckIcon size={18} /></span><div><strong>ONE SIMPLE DELIVERY OPTION</strong><p>{delivery.label} · {formatBdt(delivery.feeBdt)} per order. No surprises at payment.</p></div></div>
          <SupportLinks heading="NEED HELP BUILDING YOUR ORDER?" />
        </form>
        <aside className="checkout-aside" aria-label="Order summary"><div className="summary-panel"><div className="summary-panel__header"><span className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> YOUR SELECTION</span><h2>THE RUNNING<br />TOTAL.</h2></div><CheckoutSummary draft={draft} /><button type="submit" form="order-form" className="button button--white summary-panel__cta" disabled={!ready}>CONTINUE TO PAYMENT <ArrowRight size={20} /></button><p className="summary-panel__assurance"><LockIcon size={15} /> No account needed. Review total before transferring.</p></div></aside>
      </div>
    </div></main>
    <SiteFooter />
    <div className="checkout-mobile-bar" aria-label="Order total and continue"><div><span>{itemCount ? `${itemCount} ${itemCount === 1 ? "MASK" : "MASKS"} · TOTAL` : "YOUR TOTAL"}</span><strong>{formatBdt(total)}</strong></div><button type="submit" form="order-form" className="checkout-mobile-bar__button" disabled={!ready}>CONTINUE <ArrowRight size={18} /></button></div>
  </div>;
}
