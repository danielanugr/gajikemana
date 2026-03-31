import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { receipts, items, categories, budgets } from "../db/schema.js";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";
import { buildApiSuccess, getCurrentMonthYear } from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const dashboardRoutes = new Elysia({ prefix: "/dashboard" })
  .use(authMiddleware)
  .get("/summary", async ({ userId }) => {
    const now = new Date();
    const { month, year } = getCurrentMonthYear();

    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    )
      .toISOString()
      .split("T")[0] as string;

    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0] as string;

    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const monthEnd = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const [
      todayResult,
      weekResult,
      monthResult,
      recentReceipts,
      budgetStatus,
      topStores,
    ] = await Promise.all([
      // Today total
      db
        .select({
          total: sql<number>`COALESCE(SUM(${receipts.totalAmount}), 0)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, todayStart),
          ),
        ),
      // Week total
      db
        .select({
          total: sql<number>`COALESCE(SUM(${receipts.totalAmount}), 0)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, weekStart),
          ),
        ),
      // Month total
      db
        .select({
          total: sql<number>`COALESCE(SUM(${receipts.totalAmount}), 0)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, monthStart),
            lte(receipts.receiptDate, monthEnd),
          ),
        ),
      // Recent receipts (last 5)
      db
        .select()
        .from(receipts)
        .where(
          and(eq(receipts.userId, userId), eq(receipts.status, "confirmed")),
        )
        .orderBy(desc(receipts.createdAt))
        .limit(5),
      // Budget status for current month
      db
        .select({
          budget: budgets,
          category: categories,
        })
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .where(
          and(
            eq(budgets.userId, userId),
            eq(budgets.month, month),
            eq(budgets.year, year),
          ),
        ),
      // Top 5 stores
      db
        .select({
          storeName: receipts.storeName,
          totalAmount: sql<number>`SUM(${receipts.totalAmount})`,
          visitCount: sql<number>`COUNT(*)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, monthStart),
            lte(receipts.receiptDate, monthEnd),
          ),
        )
        .groupBy(receipts.storeName)
        .orderBy(desc(sql`SUM(${receipts.totalAmount})`))
        .limit(5),
    ]);

    return buildApiSuccess({
      todayTotal: todayResult[0]?.total ?? 0,
      weekTotal: weekResult[0]?.total ?? 0,
      monthTotal: monthResult[0]?.total ?? 0,
      recentReceipts,
      budgetStatus: budgetStatus.map(({ budget, category }) => ({
        ...budget,
        categoryName: category.name,
        categoryIcon: category.icon,
        categoryColor: category.color,
      })),
      topStores: topStores
        .filter((s) => s.storeName !== null)
        .map((s) => ({
          storeName: s.storeName as string,
          totalAmount: s.totalAmount,
          visitCount: s.visitCount,
        })),
    });
  });
