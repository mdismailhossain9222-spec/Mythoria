import { delivery, districts, paymentMethods, products, store, type PaymentMethodId, type ProductId } from "@/config/store";

export type Customer = {
  fullName: string;
  phone: string;
  district: string;
  address: string;
  note: string;
};

export type PaymentDetails = { senderWallet: string; trxId: string };

export type OrderDraft = {
  quantities: Record<ProductId, number>;
  customer: Customer;
  paymentMethod: PaymentMethodId;
  paymentDetails: PaymentDetails;
};

export type FieldErrors = Partial<Record<keyof Customer | "items", string>>;
export type PaymentErrors = Partial<Record<keyof PaymentDetails, string>>;
export const ORDER_STORAGE_KEY = "mythoria-order-v1";
export const RECEIPT_STORAGE_KEY = "mythoria-submitted-confirmation-v1";

export function createEmptyDraft(): OrderDraft {
  return {
    quantities: { "spider-man-mask": 0, "doctor-doom-mask": 0 },
    customer: { fullName: "", phone: "", district: "", address: "", note: "" },
    paymentMethod: paymentMethods[0].id,
    paymentDetails: { senderWallet: "", trxId: "" },
  };
}

export function isProductId(value: unknown): value is ProductId {
  return typeof value === "string" && products.some((product) => product.id === value);
}

export function isPaymentMethod(value: unknown): value is PaymentMethodId {
  return typeof value === "string" && paymentMethods.some((method) => method.id === value);
}

function safeString(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function sanitizeDraft(value: unknown): OrderDraft {
  const draft = createEmptyDraft();
  if (!value || typeof value !== "object") return draft;
  const raw = value as Record<string, unknown>;
  const quantities = raw.quantities && typeof raw.quantities === "object" ? raw.quantities as Record<string, unknown> : {};
  for (const product of products) {
    const quantity = quantities[product.id];
    draft.quantities[product.id] = product.inStock && typeof quantity === "number" && Number.isInteger(quantity)
      ? Math.max(0, Math.min(store.maxQuantityPerProduct, quantity))
      : 0;
  }
  const customer = raw.customer && typeof raw.customer === "object" ? raw.customer as Record<string, unknown> : {};
  draft.customer = {
    fullName: safeString(customer.fullName, 100),
    phone: safeString(customer.phone, 30),
    district: safeString(customer.district, 60),
    address: safeString(customer.address, 500),
    note: safeString(customer.note, 500),
  };
  const paymentDetails = raw.paymentDetails && typeof raw.paymentDetails === "object" ? raw.paymentDetails as Record<string, unknown> : {};
  draft.paymentDetails = {
    senderWallet: safeString(paymentDetails.senderWallet, 30),
    trxId: safeString(paymentDetails.trxId, 32),
  };
  if (isPaymentMethod(raw.paymentMethod)) draft.paymentMethod = raw.paymentMethod;
  return draft;
}

export function getOrderLines(draft: OrderDraft) {
  return products.filter((product) => draft.quantities[product.id] > 0).map((product) => ({
    product,
    quantity: draft.quantities[product.id],
    lineTotal: product.priceBdt * draft.quantities[product.id],
  }));
}

export function getTotals(draft: OrderDraft) {
  const lines = getOrderLines(draft);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const deliveryFee = lines.length ? delivery.feeBdt : 0;
  return { lines, subtotal, deliveryFee, total: subtotal + deliveryFee, itemCount: lines.reduce((sum, line) => sum + line.quantity, 0) };
}

export function formatBdt(amount: number): string {
  return `৳${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function normalizePhone(phone: string): string {
  const asciiDigits = phone.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  return asciiDigits.replace(/[\s()\-]/g, "").replace(/^(?:\+?88)(?=01)/, "");
}

export function validateCustomer(customer: Customer): FieldErrors {
  const errors: FieldErrors = {};
  const name = customer.fullName.trim();
  if (name.length < 2 || name.length > 100) errors.fullName = "Enter your full name (2–100 characters).";
  const phone = normalizePhone(customer.phone);
  if (!/^01[3-9]\d{8}$/.test(phone)) errors.phone = "Enter a valid Bangladesh number, e.g. 01712345678.";
  if (!districts.some((district) => district === customer.district)) errors.district = "Select your district.";
  const address = customer.address.trim();
  if (address.length < 10 || address.length > 500) errors.address = "Enter your full delivery address (at least 10 characters).";
  if (customer.note.length > 500) errors.note = "Keep your note under 500 characters.";
  return errors;
}

export function validatePayment(details: PaymentDetails, paymentMethod?: PaymentMethodId): PaymentErrors {
  const errors: PaymentErrors = {};
  // Cash on delivery needs no sender wallet or transaction ID.
  if (paymentMethod === "cod") return errors;
  if (!/^01[3-9]\d{8}$/.test(normalizePhone(details.senderWallet))) {
    errors.senderWallet = "Enter a valid 11-digit Bangladesh sender wallet number.";
  }
  const trxId = details.trxId.trim();
  if (!/^(?=.*\d)[a-zA-Z0-9]{6,32}$/.test(trxId)) {
    errors.trxId = "Enter a 6–32 character TrxID with letters or numbers and at least one digit.";
  }
  return errors;
}

export function validateDraft(draft: OrderDraft): FieldErrors {
  return {
    ...(getOrderLines(draft).length ? {} : { items: "Choose at least one mask to continue." }),
    ...validateCustomer(draft.customer),
  };
}

export type OrderReceipt = {
  orderId: string;
  createdAt: string;
  items: { id: ProductId; name: string; quantity: number; unitPriceBdt: number }[];
  subtotalBdt: number;
  deliveryFeeBdt: number;
  totalBdt: number;
  paymentMethod: PaymentMethodId;
  paymentDetails: PaymentDetails;
  status: "payment_pending_verification" | "cod_pending";
  customer: Customer;
};
