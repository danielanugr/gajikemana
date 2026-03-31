// ─── Core Domain Types ────────────────────────────────────────────────────────

export type UUID = string;

export type Language = "id" | "en";
export type Theme = "light" | "dark" | "system";
export type ReceiptStatus = "pending" | "confirmed" | "rejected";
export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";
export type BudgetAlertLevel = "none" | "warning" | "exceeded";

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: UUID;
  email: string;
  displayName: string;
  preferredLanguage: Language;
  themePreference: Theme;
  createdAt: string;
  updatedAt: string;
}

export interface UserPublic {
  id: UUID;
  email: string;
  displayName: string;
  preferredLanguage: Language;
  themePreference: Theme;
}

// ─── Category ─────────────────────────────────────────────────────────────────

export interface Category {
  id: UUID;
  userId: UUID;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CreateCategoryDto {
  name: string;
  icon: string;
  color: string;
}

export interface UpdateCategoryDto {
  name?: string;
  icon?: string;
  color?: string;
}

// ─── Receipt ──────────────────────────────────────────────────────────────────

export interface ReceiptItem {
  id: UUID;
  receiptId: UUID;
  name: string;
  price: number;
  quantity: number;
  categoryId: UUID | null;
  createdAt: string;
}

export interface Receipt {
  id: UUID;
  userId: UUID;
  localImagePath: string | null;
  ocrRawText: string | null;
  storeName: string | null;
  receiptDate: string | null;
  totalAmount: number;
  status: ReceiptStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReceiptWithItems extends Receipt {
  items: ReceiptItem[];
}

export interface CreateReceiptItemDto {
  name: string;
  price: number;
  quantity: number;
  categoryId?: UUID;
}

export interface CreateReceiptDto {
  localImagePath?: string;
  ocrRawText?: string;
  storeName?: string;
  receiptDate?: string;
  totalAmount: number;
  items: CreateReceiptItemDto[];
}

export interface UpdateReceiptDto {
  storeName?: string;
  receiptDate?: string;
  totalAmount?: number;
  status?: ReceiptStatus;
}

// ─── Budget ───────────────────────────────────────────────────────────────────

export interface Budget {
  id: UUID;
  userId: UUID;
  categoryId: UUID;
  amount: number;
  month: number;
  year: number;
  createdAt: string;
}

export interface BudgetWithSpending extends Budget {
  spent: number;
  percentage: number;
  alertLevel: BudgetAlertLevel;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
}

export interface CreateBudgetDto {
  categoryId: UUID;
  amount: number;
  month: number;
  year: number;
}

export interface UpdateBudgetDto {
  amount: number;
}

// ─── Recurring Expense ────────────────────────────────────────────────────────

export interface RecurringExpense {
  id: UUID;
  userId: UUID;
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  categoryId: UUID | null;
  nextDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringSuggestion {
  storeName: string;
  avgAmount: number;
  frequency: RecurringFrequency;
  confidence: number;
  occurrenceCount: number;
}

export interface CreateRecurringExpenseDto {
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  categoryId?: UUID;
  nextDate: string;
}

export interface UpdateRecurringExpenseDto {
  name?: string;
  amount?: number;
  frequency?: RecurringFrequency;
  categoryId?: UUID;
  nextDate?: string;
  isActive?: boolean;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface RegisterDto {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface Session {
  id: UUID;
  userId: UUID;
  token: string;
  expiresAt: string;
  createdAt: string;
}

export interface AuthResponse {
  user: UserPublic;
}

// ─── OCR & AI ─────────────────────────────────────────────────────────────────

export interface OCRResult {
  success: boolean;
  rawText: string | null;
  error?: string;
}

export interface CategorizedItem {
  name: string;
  price: number;
  quantity: number;
  suggestedCategoryId: UUID | null;
  suggestedCategoryName: string | null;
}

export interface CategorizedReceipt {
  storeName: string | null;
  receiptDate: string | null;
  totalAmount: number | null;
  items: CategorizedItem[];
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardSummary {
  todayTotal: number;
  weekTotal: number;
  monthTotal: number;
  recentReceipts: ReceiptWithItems[];
  budgetStatus: BudgetWithSpending[];
  topStores: TopStore[];
}

export interface TopStore {
  storeName: string;
  totalAmount: number;
  visitCount: number;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export type AnalyticsPeriod = "daily" | "weekly" | "monthly";

export interface TrendDataPoint {
  date: string;
  amount: number;
}

export interface CategoryBreakdown {
  categoryId: UUID;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  totalAmount: number;
  percentage: number;
}

export interface AnalyticsTrend {
  period: AnalyticsPeriod;
  dataPoints: TrendDataPoint[];
  totalAmount: number;
}

export interface MonthComparison {
  currentMonth: { month: number; year: number; total: number };
  previousMonth: { month: number; year: number; total: number };
  changeAmount: number;
  changePercentage: number;
}

// ─── API Envelope ─────────────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ─── Export ───────────────────────────────────────────────────────────────────

export interface ExportPeriod {
  type: "monthly" | "custom";
  month?: number;
  year?: number;
  startDate?: string;
  endDate?: string;
}

// ─── Filters ──────────────────────────────────────────────────────────────────

export interface ReceiptFilters {
  categoryId?: UUID;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  status?: ReceiptStatus;
  search?: string;
  page?: number;
  limit?: number;
}
