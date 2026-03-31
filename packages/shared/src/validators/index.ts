import { z } from "zod";

// ─── Auth Validators ───────────────────────────────────────────────────────────

export const registerSchema = z.object({
  email: z.string().email("Invalid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password too long")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase and a number"
    ),
  displayName: z.string().min(1, "Display name required").max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password required"),
});

// ─── Category Validators ───────────────────────────────────────────────────────

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name required").max(50),
  icon: z.string().min(1, "Icon required").max(10),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex color"),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(50).optional(),
  icon: z.string().min(1).max(10).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex color")
    .optional(),
});

// ─── Receipt Validators ────────────────────────────────────────────────────────

export const createReceiptItemSchema = z.object({
  name: z.string().min(1, "Item name required").max(200),
  price: z.number().min(0, "Price must be non-negative"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  categoryId: z.string().uuid("Invalid category ID").optional(),
});

export const createReceiptSchema = z.object({
  localImagePath: z.string().optional(),
  ocrRawText: z.string().optional(),
  storeName: z.string().max(200).optional(),
  receiptDate: z.string().date("Invalid date format (YYYY-MM-DD)").optional(),
  totalAmount: z.number().min(0, "Total amount must be non-negative"),
  items: z.array(createReceiptItemSchema).max(100, "Too many items"),
});

export const updateReceiptSchema = z.object({
  storeName: z.string().max(200).optional(),
  receiptDate: z.string().date().optional(),
  totalAmount: z.number().min(0).optional(),
  status: z.enum(["pending", "confirmed", "rejected"]).optional(),
});

export const receiptFiltersSchema = z.object({
  categoryId: z.string().uuid().optional(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  minAmount: z.number().min(0).optional(),
  maxAmount: z.number().min(0).optional(),
  status: z.enum(["pending", "confirmed", "rejected"]).optional(),
  search: z.string().max(100).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

// ─── Budget Validators ─────────────────────────────────────────────────────────

export const createBudgetSchema = z.object({
  categoryId: z.string().uuid("Invalid category ID"),
  amount: z.number().min(1, "Budget amount must be positive"),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
});

export const updateBudgetSchema = z.object({
  amount: z.number().min(1, "Budget amount must be positive"),
});

// ─── Recurring Expense Validators ─────────────────────────────────────────────

export const createRecurringExpenseSchema = z.object({
  name: z.string().min(1, "Name required").max(200),
  amount: z.number().min(0, "Amount must be non-negative"),
  frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
  categoryId: z.string().uuid().optional(),
  nextDate: z.string().date("Invalid date format (YYYY-MM-DD)"),
});

export const updateRecurringExpenseSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  amount: z.number().min(0).optional(),
  frequency: z.enum(["daily", "weekly", "monthly", "yearly"]).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  nextDate: z.string().date().optional(),
  isActive: z.boolean().optional(),
});

// ─── User Settings Validators ─────────────────────────────────────────────────

export const updateUserSettingsSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  preferredLanguage: z.enum(["id", "en"]).optional(),
  themePreference: z.enum(["light", "dark", "system"]).optional(),
});

// ─── Export Validators ─────────────────────────────────────────────────────────

export const exportPeriodSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("monthly"),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2020).max(2100),
  }),
  z.object({
    type: z.literal("custom"),
    startDate: z.string().date(),
    endDate: z.string().date(),
  }),
]);

// ─── Pagination ────────────────────────────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateReceiptInput = z.infer<typeof createReceiptSchema>;
export type UpdateReceiptInput = z.infer<typeof updateReceiptSchema>;
export type ReceiptFiltersInput = z.infer<typeof receiptFiltersSchema>;
export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type CreateRecurringExpenseInput = z.infer<typeof createRecurringExpenseSchema>;
export type UpdateRecurringExpenseInput = z.infer<typeof updateRecurringExpenseSchema>;
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
export type ExportPeriodInput = z.infer<typeof exportPeriodSchema>;
