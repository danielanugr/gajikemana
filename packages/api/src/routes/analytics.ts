import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { receipts, items, categories } from "../db/schema.js";
import { eq, and, sql, gte, lte, desc } from "drizzle-orm";
import { buildApiSuccess, getCurrentMonthYear } from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";
import type { AnalyticsPeriod } from "@gajikemana/shared";

export const analyticsRoutes = new Elysia({ prefix: "/analytics" })
  .use(authMiddleware)
  .get("/trends", async ({ userId, query }) => {
    const period = (query.period as AnalyticsPeriod) ?? "monthly";
    const { month, year } = getCurrentMonthYear();

    let startDate: string;
    let endDate: string;
    let dateFormat: string;

    if (period === "daily") {
      // Last 30 days
      const start = new Date();
      start.setDate(start.getDate() - 30);
      startDate = start.toISOString().split("T")[0] as string;
      endDate = new Date().toISOString().split("T")[0] as string;
      dateFormat = "YYYY-MM-DD";
    } else if (period === "weekly") {
      // Last 12 weeks
      const start = new Date();
      start.setDate(start.getDate() - 84);
      startDate = start.toISOString().split("T")[0] as string;
      endDate = new Date().toISOString().split("T")[0] as string;
      dateFormat = "IYYY-IW";
    } else {
      // Last 12 months
      const start = new Date(year - 1, month - 1, 1);
      startDate = start.toISOString().split("T")[0] as string;
      endDate = new Date().toISOString().split("T")[0] as string;
      dateFormat = "YYYY-MM";
    }

    const result = await db
      .select({
        date: sql<string>`TO_CHAR(${receipts.receiptDate}, ${dateFormat})`,
        amount: sql<number>`SUM(${receipts.totalAmount})`,
      })
      .from(receipts)
      .where(
        and(
          eq(receipts.userId, userId),
          eq(receipts.status, "confirmed"),
          gte(receipts.receiptDate, startDate),
          lte(receipts.receiptDate, endDate),
        ),
      )
      .groupBy(sql`TO_CHAR(${receipts.receiptDate}, ${dateFormat})`)
      .orderBy(sql`TO_CHAR(${receipts.receiptDate}, ${dateFormat})`);

    const totalAmount = result.reduce((sum, r) => sum + (r.amount ?? 0), 0);

    return buildApiSuccess({
      period,
      dataPoints: result.map((r) => ({ date: r.date, amount: r.amount ?? 0 })),
      totalAmount,
    });
  })
  .get("/breakdown", async ({ userId, query }) => {
    const { month, year } = getCurrentMonthYear();
    const targetMonth = query.month ? Number(query.month) : month;
    const targetYear = query.year ? Number(query.year) : year;

    const startDate = `${targetYear}-${String(targetMonth).padStart(2, "0")}-01`;
    const lastDay = new Date(targetYear, targetMonth, 0).getDate();
    const endDate = `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const result = await db
      .select({
        categoryId: categories.id,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        totalAmount: sql<number>`COALESCE(SUM(${items.price} * ${items.quantity}), 0)`,
      })
      .from(items)
      .innerJoin(receipts, eq(items.receiptId, receipts.id))
      .innerJoin(categories, eq(items.categoryId, categories.id))
      .where(
        and(
          eq(receipts.userId, userId),
          eq(receipts.status, "confirmed"),
          gte(receipts.receiptDate, startDate),
          lte(receipts.receiptDate, endDate),
        ),
      )
      .groupBy(
        categories.id,
        categories.name,
        categories.icon,
        categories.color,
      )
      .orderBy(desc(sql`SUM(${items.price} * ${items.quantity})`));

    const grandTotal = result.reduce((sum, r) => sum + (r.totalAmount ?? 0), 0);

    return buildApiSuccess(
      result.map((r) => ({
        categoryId: r.categoryId,
        categoryName: r.categoryName,
        categoryIcon: r.categoryIcon,
        categoryColor: r.categoryColor,
        totalAmount: r.totalAmount ?? 0,
        percentage:
          grandTotal > 0
            ? Math.round(((r.totalAmount ?? 0) / grandTotal) * 100)
            : 0,
      })),
    );
  })
  .get("/comparison", async ({ userId, query }) => {
    const { month, year } = getCurrentMonthYear();
    const currentMonth = query.month ? Number(query.month) : month;
    const currentYear = query.year ? Number(query.year) : year;

    const prevDate = new Date(currentYear, currentMonth - 2, 1);
    const prevMonth = prevDate.getMonth() + 1;
    const prevYear = prevDate.getFullYear();

    const makeRange = (m: number, y: number) => ({
      start: `${y}-${String(m).padStart(2, "0")}-01`,
      end: `${y}-${String(m).padStart(2, "0")}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`,
    });

    const current = makeRange(currentMonth, currentYear);
    const previous = makeRange(prevMonth, prevYear);

    const [currentResult, previousResult] = await Promise.all([
      db
        .select({
          total: sql<number>`COALESCE(SUM(${receipts.totalAmount}), 0)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, current.start),
            lte(receipts.receiptDate, current.end),
          ),
        ),
      db
        .select({
          total: sql<number>`COALESCE(SUM(${receipts.totalAmount}), 0)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, previous.start),
            lte(receipts.receiptDate, previous.end),
          ),
        ),
    ]);

    const currentTotal = currentResult[0]?.total ?? 0;
    const previousTotal = previousResult[0]?.total ?? 0;
    const changeAmount = currentTotal - previousTotal;
    const changePercentage =
      previousTotal > 0
        ? Math.round((changeAmount / previousTotal) * 100)
        : currentTotal > 0
          ? 100
          : 0;

    return buildApiSuccess({
      currentMonth: {
        month: currentMonth,
        year: currentYear,
        total: currentTotal,
      },
      previousMonth: { month: prevMonth, year: prevYear, total: previousTotal },
      changeAmount,
      changePercentage,
    });
  });
