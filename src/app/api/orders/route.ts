import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { delivery, products, store, type ProductId } from "@/config/store";
import { isPaymentMethod, isProductId, normalizePhone, validateCustomer, validatePayment, type Customer, type OrderReceipt, type PaymentDetails } from "@/lib/order";

export const runtime = "nodejs";

function badRequest(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  // Manual transfer only. No card fields or automatic payment verification.
  if (process.env.NEXT_PUBLIC_MANUAL_CHECKOUT === "false") {
    return badRequest("Order submission is temporarily unavailable. Please contact MYTHORIA.", 503);
  }
  if (Number(request.headers.get("content-length") || 0) > 12_000) return badRequest("This order is too large to process.", 413);

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return badRequest("Invalid order details.");
    payload = parsed as Record<string, unknown>;
  } catch {
    return badRequest("Invalid order details.");
  }

  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > products.length) {
    return badRequest("Choose one or both masks before submitting your order.");
  }
  const seen = new Set<ProductId>();
  const items: OrderReceipt["items"] = [];
  for (const rawItem of payload.items) {
    if (!rawItem || typeof rawItem !== "object") return badRequest("Invalid mask selection.");
    const item = rawItem as Record<string, unknown>;
    if (!isProductId(item.id) || !Number.isInteger(item.quantity) ||
      (item.quantity as number) < 1 || (item.quantity as number) > store.maxQuantityPerProduct || seen.has(item.id)) {
      return badRequest("Invalid mask or quantity. Please edit your order.");
    }
    const product = products.find((candidate) => candidate.id === item.id);
    if (!product || !product.inStock) return badRequest("A selected mask is unavailable. Please edit your order.");
    seen.add(item.id);
    items.push({ id: product.id, name: product.name, quantity: item.quantity as number, unitPriceBdt: product.priceBdt });
  }

  if (!payload.customer || typeof payload.customer !== "object" || Array.isArray(payload.customer)) {
    return badRequest("Enter your delivery details before submitting your order.");
  }
  const rawCustomer = payload.customer as Record<string, unknown>;
  const customer: Customer = {
    fullName: typeof rawCustomer.fullName === "string" ? rawCustomer.fullName.trim() : "",
    phone: typeof rawCustomer.phone === "string" ? rawCustomer.phone.trim() : "",
    district: typeof rawCustomer.district === "string" ? rawCustomer.district : "",
    address: typeof rawCustomer.address === "string" ? rawCustomer.address.trim() : "",
    note: typeof rawCustomer.note === "string" ? rawCustomer.note.trim() : "",
  };
  if (Object.keys(validateCustomer(customer)).length) return badRequest("Please check your delivery details and try again.");
  if (!isPaymentMethod(payload.paymentMethod)) return badRequest("Choose a payment method to continue.");

  const isCod = payload.paymentMethod === "cod";
  // COD is paid to the courier on delivery: no wallet or TrxID required.
  if (!isCod && (!payload.paymentDetails || typeof payload.paymentDetails !== "object" || Array.isArray(payload.paymentDetails))) {
    return badRequest("Enter your sender wallet number and transaction ID.");
  }
  const rawPayment = (!isCod && payload.paymentDetails && typeof payload.paymentDetails === "object" && !Array.isArray(payload.paymentDetails))
    ? payload.paymentDetails as Record<string, unknown>
    : {};
  const paymentDetails: PaymentDetails = {
    senderWallet: typeof rawPayment.senderWallet === "string" ? rawPayment.senderWallet.trim() : "",
    trxId: typeof rawPayment.trxId === "string" ? rawPayment.trxId.trim() : "",
  };
  if (Object.keys(validatePayment(paymentDetails, payload.paymentMethod)).length) return badRequest("Check your sender wallet number and transaction ID.");
  paymentDetails.senderWallet = normalizePhone(paymentDetails.senderWallet);
  paymentDetails.trxId = paymentDetails.trxId.toUpperCase();
  customer.phone = normalizePhone(customer.phone);

  const subtotalBdt = items.reduce((sum, item) => sum + item.quantity * item.unitPriceBdt, 0);
  const deliveryFeeBdt = delivery.feeBdt;
  const totalBdt = subtotalBdt + deliveryFeeBdt;
  const orderId = `MYT-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const status = isCod ? "cod_pending" : "payment_pending_verification";

  try {
    const [saved] = await db.insert(orders).values({
      orderNumber: orderId,
      customerName: customer.fullName,
      phone: customer.phone,
      district: customer.district,
      address: customer.address,
      note: customer.note,
      items,
      subtotalBdt,
      deliveryFeeBdt,
      totalBdt,
      paymentMethod: payload.paymentMethod,
      senderWallet: paymentDetails.senderWallet,
      transactionId: isCod ? "" : paymentDetails.trxId,
      status,
    }).returning({ createdAt: orders.createdAt });

    const receipt: OrderReceipt = {
      orderId,
      createdAt: saved.createdAt.toISOString(),
      items,
      subtotalBdt,
      deliveryFeeBdt,
      totalBdt,
      paymentMethod: payload.paymentMethod,
      paymentDetails,
      status: status as "payment_pending_verification" | "cod_pending",
      customer,
    };
    return Response.json(receipt, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Drizzle may wrap the PostgreSQL unique-index error in one or more causes.
    // Inspect only its code; never log payment or customer information.
    let failure: unknown = error;
    for (let depth = 0; depth < 4; depth++) {
      if (!failure || typeof failure !== "object") break;
      if ("code" in failure && failure.code === "23505") {
        return badRequest("This transaction ID was already submitted for this payment method. Contact us if you need help.", 409);
      }
      failure = "cause" in failure ? failure.cause : null;
    }
    return badRequest("We couldn't submit your order. Please try again.", 500);
  }
}
