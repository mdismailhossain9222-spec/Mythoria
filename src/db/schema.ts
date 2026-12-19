import { integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { OrderReceipt } from "@/lib/order";

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderNumber: varchar("order_number", { length: 28 }).notNull().unique(),
  customerName: varchar("customer_name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 16 }).notNull(),
  district: varchar("district", { length: 60 }).notNull(),
  address: text("address").notNull(),
  note: text("note").notNull().default(""),
  items: jsonb("items").$type<OrderReceipt["items"]>().notNull(),
  subtotalBdt: integer("subtotal_bdt").notNull(),
  deliveryFeeBdt: integer("delivery_fee_bdt").notNull(),
  totalBdt: integer("total_bdt").notNull(),
  paymentMethod: varchar("payment_method", { length: 24 }).notNull(),
  senderWallet: varchar("sender_wallet", { length: 16 }).notNull().default(""),
  transactionId: varchar("transaction_id", { length: 32 }).notNull().default(""),
  status: varchar("status", { length: 32 }).notNull().default("payment_pending_verification"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("orders_payment_trx_unique").on(table.paymentMethod, table.transactionId).where(sql`${table.transactionId} <> ''`),
]);
