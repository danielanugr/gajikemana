import type { BudgetAlertLevel } from "../types/index.js";
import {
  BUDGET_EXCEEDED_THRESHOLD,
  BUDGET_WARNING_THRESHOLD,
  CURRENCY_LOCALE,
} from "../constants/index.js";

// ─── Currency ─────────────────────────────────────────────────────────────────

export function formatCurrency(
  amount: number,
  locale: string = CURRENCY_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── Date ─────────────────────────────────────────────────────────────────────

export function formatDate(
  dateString: string,
  locale: string = CURRENCY_LOCALE,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
  },
): string {
  return new Intl.DateTimeFormat(locale, options).format(new Date(dateString));
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthYear(): { month: number; year: number } {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

// ─── Budget ───────────────────────────────────────────────────────────────────

export function getBudgetAlertLevel(percentage: number): BudgetAlertLevel {
  if (percentage >= BUDGET_EXCEEDED_THRESHOLD) return "exceeded";
  if (percentage >= BUDGET_WARNING_THRESHOLD) return "warning";
  return "none";
}

export function calculateBudgetPercentage(
  spent: number,
  budget: number,
): number {
  if (budget <= 0) return 0;
  return Math.round((spent / budget) * 100);
}

// ─── Recurring Detection ─────────────────────────────────────────────────────

export function calculateNextDate(
  fromDate: Date,
  frequency: "daily" | "weekly" | "monthly" | "yearly",
): Date {
  const next = new Date(fromDate);
  switch (frequency) {
    case "daily":
      next.setDate(next.getDate() + 1);
      break;
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "monthly":
      next.setMonth(next.getMonth() + 1);
      break;
    case "yearly":
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  return next;
}

// ─── String ───────────────────────────────────────────────────────────────────

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

// ─── API ──────────────────────────────────────────────────────────────────────

export function buildApiSuccess<T>(data: T): { success: true; data: T } {
  return { success: true, data };
}

export function buildApiError(
  error: string,
  code?: string,
): { success: false; error: string; code?: string } {
  return { success: false, error, ...(code !== undefined ? { code } : {}) };
}
