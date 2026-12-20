"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { delivery, paymentMethods, whatsappHref } from "@/config/store";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckIcon, CopyIcon, LockIcon, MapPinIcon, ShieldIcon, WhatsAppIcon } from "@/components/Icons";
import { CheckoutSummary, PriceBreakdown } from "@/components/CheckoutSummary";
import { SiteFooter, SiteHeader, SupportLinks } from "@/components/SiteChrome";
import { formatBdt, getOrderLines, getTotals, RECEIPT_STORAGE_KEY, validateDraft, validatePayment, type OrderReceipt, type PaymentDetails, type PaymentErrors } from "@/lib/order";
import { useOrderDraft } from "@/hooks/useOrderDraft";

const manualEnabled = process.env.NEXT_PUBLIC_MANUAL_CHECKOUT !== "false";

function Confirmation({ receipt }: { receipt: OrderReceipt }) {
  const method = paymentMethods.find((item) => item.id === receipt.paymentMethod);
  const isCod = receipt.paymentMethod === "cod";
  const whatsappMessage = [
    isCod ? "Hello MYTHORIA, I\'ve placed a Cash on Delivery order." : "Hello MYTHORIA, please confirm my manual payment.",
    `Order ID: ${receipt.orderId}`,
    `Items: ${receipt.items.map((item) => `${item.name} x${item.quantity}`).join(", ")}`,
    `Total: ${formatBdt(receipt.totalBdt)}`,
    `Method: ${method?.label ?? receipt.paymentMethod}`,
    ...(isCod ? [] : [`Sender wallet: ${receipt.paymentDetails.senderWallet}`, `TrxID: ${receipt.paymentDetails.trxId}`]),
  ].join("\n");

  return <section className="confirmation shell" aria-labelledby="confirmation-title" aria-live="polite">
    <div className="confirmation__symbol"><CheckIcon size={38} strokeWidth={2} /></div>
    <div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> {isCod ? "COD PENDING COURIER" : "PAYMENT PENDING VERIFICATION"}</div>
    <h1 id="confirmation-title">IT&apos;S IN YOUR<br /><span>UNIVERSE.</span></h1>
    <p className="confirmation__intro"><strong>{isCod ? "Order submitted — Cash on Delivery." : "Order submitted — payment pending verification."}</strong>{isCod ? "You\'ll pay cash to the courier when your order arrives. Please keep your reference below." : "We&apos;ll check your transfer details before confirming payment. Please keep your reference below; your order has not been marked as paid."}</p>
    <div className="confirmation__id"><span>YOUR ORDER REFERENCE</span><strong>{receipt.orderId}</strong><span>SUBMITTED {new Date(receipt.createdAt).toLocaleDateString("en-BD", { day: "numeric", month: "long", year: "numeric" })}</span></div>
    <div className="confirmation__details">
      <div><h2>YOUR SELECTION</h2>{receipt.items.map((item) => <div className="confirmation__line" key={item.id}><span>{item.name} <small>× {item.quantity}</small></span><strong>{formatBdt(item.quantity * item.unitPriceBdt)}</strong></div>)}<PriceBreakdown subtotal={receipt.subtotalBdt} deliveryFee={receipt.deliveryFeeBdt} total={receipt.totalBdt} /></div>
      <div><h2>{isCod ? "DELIVERY & PAYMENT" : "DELIVERY & TRANSFER"}</h2><p><strong>{receipt.customer.fullName}</strong><br />{receipt.customer.phone}<br />{receipt.customer.address}<br />{receipt.customer.district}, Bangladesh</p><div className="confirmation__method">METHOD <strong>{method?.label ?? receipt.paymentMethod}</strong></div><div className="confirmation__method">AMOUNT DUE <strong>{formatBdt(receipt.totalBdt)}</strong></div>{isCod ? <div className="confirmation__method">PAYMENT <strong>Cash to courier on delivery</strong></div> : <div className="confirmation__method">SENDER / TRXID <strong>{receipt.paymentDetails.senderWallet} / {receipt.paymentDetails.trxId}</strong></div>}</div>
    </div>
    <div className="confirmation__actions"><a href={whatsappHref(whatsappMessage)} target="_blank" rel="noopener noreferrer" className="button button--white"><WhatsAppIcon size={20} /> CONFIRM ON WHATSAPP <ArrowUpRight size={20} /></a><Link href="/" className="text-link text-link--light">BACK TO THE COLLECTION <ArrowRight size={18} /></Link></div>
    <SupportLinks heading="QUESTIONS ABOUT THIS SUBMISSION?" />
  </section>;
}

function EmptyPayment() {
  return <section className="payment-empty shell" aria-labelledby="payment-empty-title"><span className="payment-empty__emblem" aria-hidden="true">◇</span><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> NO ORDER TO REVIEW</div><h1 id="payment-empty-title">THE STORY<br /><span>STARTS HERE.</span></h1><p>There&apos;s no complete order to review yet. Pick your mask and add your delivery details first — we&apos;ll keep your draft while you move through checkout.</p><Link href="/order" className="button button--white">BUILD YOUR ORDER <ArrowUpRight size={19} /></Link><Link href="/#collection" className="text-link text-link--light">EXPLORE THE COLLECTION <ArrowRight size={17} /></Link><SupportLinks heading="NEED HELP GETTING STARTED?" /></section>;
}

async function copyToClipboard(value: string) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(value); return; } catch { /* Try the selection fallback. */ }
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Copy unavailable. Select the number above instead.");
}

export default function PaymentClient() {
  const router = useRouter();
  const { draft, setDraft, ready, clearDraft } = useOrderDraft();
  const [receiptReady, setReceiptReady] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentErrors, setPaymentErrors] = useState<PaymentErrors>({});
  const [copyFeedback, setCopyFeedback] = useState("");
  const { total } = getTotals(draft);
  const hasCompleteOrder = getOrderLines(draft).length > 0 && Object.keys(validateDraft(draft)).length === 0;
  const method = paymentMethods.find((item) => item.id === draft.paymentMethod) ?? paymentMethods[0];
  const isCod = draft.paymentMethod === "cod";

  useEffect(() => {
    let cancelled = false;
    let stored: OrderReceipt | null = null;
    try {
      const raw = window.sessionStorage.getItem(RECEIPT_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && "orderId" in parsed && typeof parsed.orderId === "string" && "status" in parsed && parsed.status === "payment_pending_verification") stored = parsed as OrderReceipt;
      }
    } catch { /* A blocked storage API should not block checkout. */ }
    queueMicrotask(() => { if (!cancelled) { setReceipt(stored); setReceiptReady(true); } });
    return () => { cancelled = true; };
  }, []);

  function changePayment(field: keyof PaymentDetails, value: string) {
    setDraft((previous) => ({ ...previous, paymentDetails: { ...previous.paymentDetails, [field]: value } }));
    setPaymentErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  async function copyValue(value: string, label: string) {
    try { await copyToClipboard(value); setCopyFeedback(`${label} copied.`); }
    catch { setCopyFeedback("Copy unavailable. Select the value shown above instead."); }
  }

  async function placeOrder() {
    if (!manualEnabled || !ready || loading || receipt) return;
    if (Object.keys(validateDraft(draft)).length) { router.push("/order"); return; }
    const nextErrors = validatePayment(draft.paymentDetails, draft.paymentMethod);
    setPaymentErrors(nextErrors);
    const firstError = (Object.keys(nextErrors) as (keyof PaymentErrors)[])[0];
    if (firstError) { requestAnimationFrame(() => document.getElementById(firstError)?.focus()); return; }

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: getOrderLines(draft).map(({ product, quantity }) => ({ id: product.id, quantity })),
          customer: draft.customer,
          paymentMethod: draft.paymentMethod,
          paymentDetails: draft.paymentDetails,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && typeof result.error === "string" ? result.error : "Something went wrong. Please try again.";
        throw new Error(message);
      }
      if (!result || typeof result !== "object" || !("orderId" in result) || typeof result.orderId !== "string" || !("status" in result) || (result.status !== "payment_pending_verification" && result.status !== "cod_pending")) {
        throw new Error("We couldn't confirm your submission. Please contact us before retrying.");
      }
      const confirmation = result as OrderReceipt;
      try { window.sessionStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(confirmation)); } catch { /* Keep in memory. */ }
      setReceipt(confirmation);
      clearDraft();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn't submit your order. Please try again.");
      requestAnimationFrame(() => document.getElementById("payment-error")?.scrollIntoView({ block: "center" }));
    } finally {
      setLoading(false);
    }
  }

  return <div className={`checkout-page payment-page${!receipt && hasCompleteOrder ? " payment-page--review" : ""}`} id="top"><SiteHeader />
    <main id="main" className="checkout-main">
      {receipt ? <Confirmation receipt={receipt} /> : !ready || !receiptReady ? <div className="payment-loading shell" role="status"><div className="loading-spinner" /> PREPARING YOUR ORDER...</div> : !hasCompleteOrder ? <EmptyPayment /> : <div className="shell">
        <Link href="/order" className="checkout-back"><ArrowLeft size={17} /> BACK TO EDIT ORDER</Link>
        <div className="checkout-topline"><div><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> ALMOST IN YOUR UNIVERSE / 002</div><h1>ONE LAST <span>LOOK.</span></h1><p>Check the transfer details, then submit for verification.</p></div><div className="checkout-steps" aria-label="Checkout progress"><span className="checkout-steps__done"><CheckIcon size={16} /> YOUR ORDER</span><span className="checkout-steps__connector" /><span className="checkout-steps__active"><strong>02</strong> PAYMENT</span></div></div>
        <div className="checkout-grid">
          <div className="checkout-form">
            <section className="checkout-panel payment-method-panel" aria-labelledby="method-title"><div className="panel-heading"><span className="panel-heading__number">01 /</span><div><h2 id="method-title">CHOOSE YOUR WALLET</h2><p>Manual payment via bKash or Nagad only.</p></div></div>
              <fieldset className="payment-methods"><legend className="sr-only">Payment method</legend>{paymentMethods.map((option) => <label className={`payment-method${draft.paymentMethod === option.id ? " payment-method--selected" : ""}`} key={option.id}><input type="radio" name="payment-method" value={option.id} checked={draft.paymentMethod === option.id} onChange={() => { setDraft((previous) => ({ ...previous, paymentMethod: option.id })); setCopyFeedback(""); }} /><span className="payment-method__icon" aria-hidden="true">{option.initials}</span><span className="payment-method__copy"><strong>{option.label}</strong><small>{option.description}</small></span><span className="payment-method__radio" aria-hidden="true" /></label>)}</fieldset>
              <div className="manual-payment"><span className="manual-payment__step">01 / {isCod ? "YOUR TOTAL" : "SEND THE EXACT AMOUNT"}</span><p>{isCod ? "Cash on Delivery. No transfer needed." : `Use Send Money in your ${method.label} app. Check the receive number carefully before transferring.`}</p><div className="transfer-values">
                {!isCod && <><div className="transfer-value"><span>EXACT AMOUNT TO PAY</span><strong>{formatBdt(total)}</strong><button type="button" onClick={() => copyValue(String(total), "Amount")} aria-label={`Copy amount ${total} BDT`}><CopyIcon size={17} /> COPY AMOUNT</button></div>
                <div className="transfer-value"><span>{method.label.toUpperCase()} RECEIVE NUMBER</span><strong>{method.receiveNumber}</strong><button type="button" onClick={() => copyValue(method.receiveNumber, "Receive number")} aria-label={`Copy ${method.label} receive number ${method.receiveNumber}`}><CopyIcon size={17} /> COPY NUMBER</button></div></>}
              </div><span className="copy-feedback" role="status" aria-live="polite">{copyFeedback}</span></div>
              <div className="wallet-proof"><span className="manual-payment__step">02 / {isCod ? "CONFIRM YOUR DELIVERY" : "ENTER YOUR TRANSFER DETAILS"}</span>{isCod ? <div className="cod-note"><MapPinIcon size={21} /><p><strong>Pay cash to the courier on delivery.</strong> No wallet or TrxID is needed. You&apos;ll pay the total shown above when the courier arrives.</p></div> : <div className="form-grid">
                <div className="field"><label htmlFor="senderWallet">SENDER WALLET NUMBER <span aria-hidden="true">*</span></label><input id="senderWallet" type="tel" inputMode="tel" autoComplete="tel" value={draft.paymentDetails.senderWallet} onChange={(event) => changePayment("senderWallet", event.target.value)} placeholder="01XXXXXXXXX" maxLength={30} required aria-invalid={!!paymentErrors.senderWallet} aria-describedby={paymentErrors.senderWallet ? "senderWallet-error" : "senderWallet-help"} /><span id="senderWallet-help" className="field-help">The number you transferred from.</span>{paymentErrors.senderWallet && <span id="senderWallet-error" className="field-error" role="alert">{paymentErrors.senderWallet}</span>}</div>
                <div className="field"><label htmlFor="trxId">TRANSACTION ID (TRXID) <span aria-hidden="true">*</span></label><input id="trxId" type="text" autoComplete="off" autoCapitalize="characters" value={draft.paymentDetails.trxId} onChange={(event) => changePayment("trxId", event.target.value)} placeholder="Enter your TrxID" maxLength={32} required aria-invalid={!!paymentErrors.trxId} aria-describedby={paymentErrors.trxId ? "trxId-error" : "trxId-help"} /><span id="trxId-help" className="field-help">Found in your bKash or Nagad receipt.</span>{paymentErrors.trxId && <span id="trxId-error" className="field-error" role="alert">{paymentErrors.trxId}</span>}</div>
              </div>}</div>
              <div className="demo-notice"><ShieldIcon size={23} /><div><strong>{isCod ? "NO TRANSFER NEEDED" : "PAYMENT IS NOT VERIFIED AUTOMATICALLY"}</strong><p>{isCod ? "Your order is confirmed and payment is collected by the courier on delivery. Nothing else is required." : "Submitting shares your transfer details for manual review. We will only mark payment confirmed after checking the transaction. Never share your wallet PIN or OTP."}</p></div></div>
              {!manualEnabled && !isCod && <div className="payment-error" role="alert">Order submission is temporarily unavailable. Contact us below for help.</div>}
              {error && <div id="payment-error" className="payment-error" role="alert" tabIndex={-1}>{error}</div>}
            </section>
            <section className="checkout-panel delivery-review" aria-labelledby="delivery-review-title"><div className="panel-heading"><span className="panel-heading__number">02 /</span><div><h2 id="delivery-review-title">YOUR DETAILS</h2><p>Where your order would go.</p></div></div><div className="delivery-review__body"><MapPinIcon size={21} /><div><strong>{draft.customer.fullName}</strong><span>{draft.customer.phone}</span><p>{draft.customer.address}<br />{draft.customer.district}, Bangladesh</p>{draft.customer.note && <p className="delivery-review__note">NOTE: {draft.customer.note}</p>}</div></div><Link href="/order" className="edit-link">EDIT DELIVERY DETAILS <ArrowUpRight size={16} /></Link></section>
            <div className="payment-fineprint"><LockIcon size={17} /><p>The {delivery.label.toLowerCase()} fee is included in your total. No card details, wallet PIN, or OTP are collected.</p></div>
            <SupportLinks heading="QUESTIONS BEFORE YOU SUBMIT?" />
          </div>
          <aside className="checkout-aside" aria-label="Complete order summary"><div className="summary-panel"><div className="summary-panel__header"><span className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> FINAL CHECK</span><h2>YOUR<br />UNIVERSE.</h2></div><CheckoutSummary draft={draft} /><button type="button" onClick={placeOrder} className="button button--white summary-panel__cta" disabled={loading || (isCod ? false : !manualEnabled)} aria-busy={loading}>{loading ? <><span className="loading-spinner" /> SUBMITTING...</> : isCod ? <>CONFIRM COD ORDER <ArrowRight size={20} /></> : manualEnabled ? <>SUBMIT FOR VERIFICATION <ArrowRight size={20} /></> : "SUBMISSION UNAVAILABLE"}</button><p className="summary-panel__assurance"><LockIcon size={15} /> Payment remains pending until manually checked.</p></div></aside>
        </div>
      </div>}
    </main>
    <SiteFooter />
    {!receipt && ready && hasCompleteOrder && <div className="checkout-mobile-bar" aria-label="Final total and submit order"><div><span>FINAL TOTAL</span><strong>{formatBdt(total)}</strong></div><button type="button" onClick={placeOrder} className="checkout-mobile-bar__button" disabled={loading || (isCod ? false : !manualEnabled)} aria-busy={loading}>{loading ? <><span className="loading-spinner" /> SENDING...</> : isCod ? <>CONFIRM COD <ArrowRight size={17} /></> : manualEnabled ? <>SUBMIT ORDER <ArrowRight size={17} /></> : "UNAVAILABLE"}</button></div>}
  </div>;
}
