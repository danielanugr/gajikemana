import type { Category } from "../types/index.js";

// ─── API ──────────────────────────────────────────────────────────────────────

export const API_BASE_PATH = "/api/v1";

export const API_ROUTES = {
  AUTH: {
    REGISTER: `${API_BASE_PATH}/auth/register`,
    LOGIN: `${API_BASE_PATH}/auth/login`,
    LOGOUT: `${API_BASE_PATH}/auth/logout`,
    ME: `${API_BASE_PATH}/auth/me`,
  },
  USERS: {
    SETTINGS: `${API_BASE_PATH}/users/settings`,
  },
  CATEGORIES: {
    LIST: `${API_BASE_PATH}/categories`,
    CREATE: `${API_BASE_PATH}/categories`,
    UPDATE: (id: string) => `${API_BASE_PATH}/categories/${id}`,
    DELETE: (id: string) => `${API_BASE_PATH}/categories/${id}`,
  },
  RECEIPTS: {
    LIST: `${API_BASE_PATH}/receipts`,
    CREATE: `${API_BASE_PATH}/receipts`,
    GET: (id: string) => `${API_BASE_PATH}/receipts/${id}`,
    UPDATE: (id: string) => `${API_BASE_PATH}/receipts/${id}`,
    DELETE: (id: string) => `${API_BASE_PATH}/receipts/${id}`,
    SUMMARY: `${API_BASE_PATH}/receipts/summary`,
  },
  BUDGETS: {
    LIST: `${API_BASE_PATH}/budgets`,
    CREATE: `${API_BASE_PATH}/budgets`,
    UPDATE: (id: string) => `${API_BASE_PATH}/budgets/${id}`,
    DELETE: (id: string) => `${API_BASE_PATH}/budgets/${id}`,
    STATUS: `${API_BASE_PATH}/budgets/status`,
  },
  RECURRING: {
    LIST: `${API_BASE_PATH}/recurring-expenses`,
    CREATE: `${API_BASE_PATH}/recurring-expenses`,
    UPDATE: (id: string) => `${API_BASE_PATH}/recurring-expenses/${id}`,
    DELETE: (id: string) => `${API_BASE_PATH}/recurring-expenses/${id}`,
  },
  ANALYTICS: {
    TRENDS: `${API_BASE_PATH}/analytics/trends`,
    BREAKDOWN: `${API_BASE_PATH}/analytics/breakdown`,
    COMPARISON: `${API_BASE_PATH}/analytics/comparison`,
  },
  DASHBOARD: {
    SUMMARY: `${API_BASE_PATH}/dashboard/summary`,
  },
  EXPORT: {
    PDF: `${API_BASE_PATH}/export/pdf`,
  },
} as const;

// ─── Budget Alert Thresholds ──────────────────────────────────────────────────

export const BUDGET_WARNING_THRESHOLD = 80;
export const BUDGET_EXCEEDED_THRESHOLD = 100;

// ─── Pagination ───────────────────────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// ─── OCR / Image ─────────────────────────────────────────────────────────────

export const MAX_IMAGE_SIZE_BYTES = 500 * 1024; // 500KB
export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

// ─── Session ──────────────────────────────────────────────────────────────────

export const SESSION_DURATION_DAYS = 30;

// ─── Recurring Detection ──────────────────────────────────────────────────────

export const RECURRING_MIN_OCCURRENCES = 3;
export const RECURRING_AMOUNT_TOLERANCE = 0.1; // ±10%
export const RECURRING_MIN_CONFIDENCE = 0.7;

// ─── Currency ─────────────────────────────────────────────────────────────────

export const CURRENCY = "IDR" as const;
export const CURRENCY_LOCALE = "id-ID" as const;

// ─── Default Categories ───────────────────────────────────────────────────────

export const DEFAULT_CATEGORIES: Omit<
  Category,
  "id" | "userId" | "createdAt"
>[] = [
  { name: "Makanan & Minuman", icon: "🍽️", color: "#F97316", isDefault: true },
  { name: "Transportasi", icon: "🚗", color: "#3B82F6", isDefault: true },
  { name: "Belanja", icon: "🛍️", color: "#EC4899", isDefault: true },
  { name: "Hiburan", icon: "🎮", color: "#8B5CF6", isDefault: true },
  { name: "Tagihan", icon: "📄", color: "#EF4444", isDefault: true },
  { name: "Kesehatan", icon: "💊", color: "#10B981", isDefault: true },
  { name: "Pendidikan", icon: "📚", color: "#06B6D4", isDefault: true },
  { name: "Lainnya", icon: "📦", color: "#6B7280", isDefault: true },
];

// ─── i18n Keys ────────────────────────────────────────────────────────────────

export const I18N_KEYS = {
  AUTH: {
    LOGIN: "auth.login",
    REGISTER: "auth.register",
    LOGOUT: "auth.logout",
    EMAIL: "auth.email",
    PASSWORD: "auth.password",
    DISPLAY_NAME: "auth.displayName",
    INVALID_CREDENTIALS: "auth.invalidCredentials",
    EMAIL_TAKEN: "auth.emailTaken",
  },
  DASHBOARD: {
    TITLE: "dashboard.title",
    TODAY: "dashboard.today",
    THIS_WEEK: "dashboard.thisWeek",
    THIS_MONTH: "dashboard.thisMonth",
    RECENT_RECEIPTS: "dashboard.recentReceipts",
  },
  RECEIPT: {
    SCAN: "receipt.scan",
    CONFIRM: "receipt.confirm",
    CANCEL: "receipt.cancel",
    STORE_NAME: "receipt.storeName",
    DATE: "receipt.date",
    TOTAL: "receipt.total",
    ITEMS: "receipt.items",
    CATEGORY: "receipt.category",
    OCR_PROCESSING: "receipt.ocrProcessing",
    OCR_FAILED: "receipt.ocrFailed",
    MANUAL_INPUT: "receipt.manualInput",
  },
  BUDGET: {
    TITLE: "budget.title",
    SET_BUDGET: "budget.setBudget",
    MONTHLY_BUDGET: "budget.monthlyBudget",
    WARNING: "budget.warning",
    EXCEEDED: "budget.exceeded",
  },
  ERRORS: {
    GENERIC: "errors.generic",
    NETWORK: "errors.network",
    UNAUTHORIZED: "errors.unauthorized",
    NOT_FOUND: "errors.notFound",
    VALIDATION: "errors.validation",
  },
} as const;
