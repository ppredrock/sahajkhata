import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

// ─── contacts ────────────────────────────────────────────────────────────────
// Suppliers, customers, or both.
export const contacts = sqliteTable("contacts", {
  id: text("id").primaryKey(), // UUID
  name: text("name").notNull(),
  phone: text("phone"),
  type: text("type", { enum: ["supplier", "customer", "both"] }).notNull(),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
  isDeleted: integer("is_deleted", { mode: "boolean" }).default(false),
});

// ─── gallaTransactions ───────────────────────────────────────────────────────
// Cash book entries – every inflow / outflow through the galla (cash register).
export const gallaTransactions = sqliteTable("galla_transactions", {
  id: text("id").primaryKey(), // UUID
  date: text("date").notNull(), // YYYY-MM-DD
  type: text("type", { enum: ["inflow", "outflow"] }).notNull(),
  amount: real("amount").notNull(),
  category: text("category", {
    enum: ["sale", "purchase", "expense", "other"],
  }),
  description: text("description"),
  contactId: text("contact_id").references(() => contacts.id),
  paymentMode: text("payment_mode").default("cash"),
  linkedUdharId: text("linked_udhar_id"),
  voiceRaw: text("voice_raw"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
  isDeleted: integer("is_deleted", { mode: "boolean" }).default(false),
});

// ─── udharTransactions ───────────────────────────────────────────────────────
// Credit book entries – money given on credit or received against credit.
export const udharTransactions = sqliteTable("udhar_transactions", {
  id: text("id").primaryKey(), // UUID
  date: text("date").notNull(), // YYYY-MM-DD
  type: text("type", { enum: ["given", "received"] }).notNull(),
  amount: real("amount").notNull(),
  contactId: text("contact_id")
    .notNull()
    .references(() => contacts.id),
  description: text("description"),
  dueDate: text("due_date"),
  linkedGallaId: text("linked_galla_id"),
  settled: integer("settled", { mode: "boolean" }).default(false),
  settledDate: text("settled_date"),
  voiceRaw: text("voice_raw"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
  isDeleted: integer("is_deleted", { mode: "boolean" }).default(false),
});

// ─── dailyClosings ───────────────────────────────────────────────────────────
// End-of-day cash reconciliation – one record per date.
export const dailyClosings = sqliteTable("daily_closings", {
  id: text("id").primaryKey(), // UUID
  date: text("date").notNull().unique(),
  openingBalance: real("opening_balance").notNull(),
  totalInflow: real("total_inflow").notNull(),
  totalOutflow: real("total_outflow").notNull(),
  expectedBalance: real("expected_balance").notNull(),
  actualBalance: real("actual_balance"),
  mismatch: real("mismatch"),
  mismatchNote: text("mismatch_note"),
  closedAt: integer("closed_at", { mode: "timestamp" }),
  status: text("status", { enum: ["open", "closed"] }).default("open"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
});

// ─── reminders ───────────────────────────────────────────────────────────────
// Payment-due, follow-up, or custom reminders linked to contacts / udhar.
export const reminders = sqliteTable("reminders", {
  id: text("id").primaryKey(), // UUID
  contactId: text("contact_id")
    .notNull()
    .references(() => contacts.id),
  udharId: text("udhar_id").references(() => udharTransactions.id),
  type: text("type", {
    enum: ["payment_due", "follow_up", "custom"],
  }).notNull(),
  scheduledDate: text("scheduled_date").notNull(), // YYYY-MM-DD
  scheduledTime: text("scheduled_time"), // HH:mm
  message: text("message"),
  status: text("status", {
    enum: ["pending", "sent", "dismissed"],
  }).default("pending"),
  notificationId: text("notification_id"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
});

// ─── syncOutbox ──────────────────────────────────────────────────────────────
// Offline-first queue – mutations are queued here until synced with the server.
export const syncOutbox = sqliteTable("sync_outbox", {
  id: text("id").primaryKey(), // UUID
  tableName: text("table_name").notNull(),
  recordId: text("record_id").notNull(),
  operation: text("operation", {
    enum: ["create", "update", "delete"],
  }).notNull(),
  payload: text("payload").notNull(), // JSON string
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  syncedAt: integer("synced_at", { mode: "timestamp" }),
  status: text("status", {
    enum: ["pending", "synced", "failed"],
  }).default("pending"),
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
});

// ─── appSettings ─────────────────────────────────────────────────────────────
// Simple key/value store for user preferences and app state.
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
