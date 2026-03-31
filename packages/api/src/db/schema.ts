import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  date,
  integer,
  decimal,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const languageEnum = pgEnum("language", ["id", "en"]);
export const themeEnum = pgEnum("theme", ["light", "dark", "system"]);
export const receiptStatusEnum = pgEnum("receipt_status", [
  "pending",
  "confirmed",
  "rejected",
]);
export const recurringFrequencyEnum = pgEnum("recurring_frequency", [
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  preferredLanguage: languageEnum("preferred_language").notNull().default("id"),
  themePreference: themeEnum("theme_preference").notNull().default("system"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Sessions ─────────────────────────────────────────────────────────────────

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    tokenIdx: index("sessions_token_idx").on(table.token),
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
  }),
);

// ─── Categories ───────────────────────────────────────────────────────────────

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 50 }).notNull(),
    icon: varchar("icon", { length: 10 }).notNull(),
    color: varchar("color", { length: 7 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdIdx: index("categories_user_id_idx").on(table.userId),
  }),
);

// ─── Receipts ─────────────────────────────────────────────────────────────────

export const receipts = pgTable(
  "receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    localImagePath: text("local_image_path"),
    ocrRawText: text("ocr_raw_text"),
    storeName: varchar("store_name", { length: 200 }),
    receiptDate: date("receipt_date"),
    totalAmount: decimal("total_amount", { precision: 15, scale: 2 })
      .notNull()
      .default("0"),
    status: receiptStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdIdx: index("receipts_user_id_idx").on(table.userId),
    receiptDateIdx: index("receipts_receipt_date_idx").on(table.receiptDate),
    userDateIdx: index("receipts_user_date_idx").on(
      table.userId,
      table.receiptDate,
    ),
  }),
);

// ─── Items ────────────────────────────────────────────────────────────────────

export const items = pgTable(
  "items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    receiptId: uuid("receipt_id")
      .notNull()
      .references(() => receipts.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    price: decimal("price", { precision: 15, scale: 2 }).notNull().default("0"),
    quantity: integer("quantity").notNull().default(1),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    receiptIdIdx: index("items_receipt_id_idx").on(table.receiptId),
    categoryIdIdx: index("items_category_id_idx").on(table.categoryId),
  }),
);

// ─── Budgets ──────────────────────────────────────────────────────────────────

export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
    month: integer("month").notNull(),
    year: integer("year").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userMonthYearIdx: index("budgets_user_month_year_idx").on(
      table.userId,
      table.month,
      table.year,
    ),
  }),
);

// ─── Recurring Expenses ───────────────────────────────────────────────────────

export const recurringExpenses = pgTable(
  "recurring_expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
    frequency: recurringFrequencyEnum("frequency").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    nextDate: date("next_date").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    userIdIdx: index("recurring_expenses_user_id_idx").on(table.userId),
  }),
);

// ─── Relations ────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  categories: many(categories),
  receipts: many(receipts),
  budgets: many(budgets),
  recurringExpenses: many(recurringExpenses),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  user: one(users, { fields: [categories.userId], references: [users.id] }),
  items: many(items),
  budgets: many(budgets),
  recurringExpenses: many(recurringExpenses),
}));

export const receiptsRelations = relations(receipts, ({ one, many }) => ({
  user: one(users, { fields: [receipts.userId], references: [users.id] }),
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one }) => ({
  receipt: one(receipts, {
    fields: [items.receiptId],
    references: [receipts.id],
  }),
  category: one(categories, {
    fields: [items.categoryId],
    references: [categories.id],
  }),
}));

export const budgetsRelations = relations(budgets, ({ one }) => ({
  user: one(users, { fields: [budgets.userId], references: [users.id] }),
  category: one(categories, {
    fields: [budgets.categoryId],
    references: [categories.id],
  }),
}));

export const recurringExpensesRelations = relations(
  recurringExpenses,
  ({ one }) => ({
    user: one(users, {
      fields: [recurringExpenses.userId],
      references: [users.id],
    }),
    category: one(categories, {
      fields: [recurringExpenses.categoryId],
      references: [categories.id],
    }),
  }),
);

// ─── Type Exports ─────────────────────────────────────────────────────────────

export type DbUser = typeof users.$inferSelect;
export type DbUserInsert = typeof users.$inferInsert;
export type DbSession = typeof sessions.$inferSelect;
export type DbSessionInsert = typeof sessions.$inferInsert;
export type DbCategory = typeof categories.$inferSelect;
export type DbCategoryInsert = typeof categories.$inferInsert;
export type DbReceipt = typeof receipts.$inferSelect;
export type DbReceiptInsert = typeof receipts.$inferInsert;
export type DbItem = typeof items.$inferSelect;
export type DbItemInsert = typeof items.$inferInsert;
export type DbBudget = typeof budgets.$inferSelect;
export type DbBudgetInsert = typeof budgets.$inferInsert;
export type DbRecurringExpense = typeof recurringExpenses.$inferSelect;
export type DbRecurringExpenseInsert = typeof recurringExpenses.$inferInsert;
