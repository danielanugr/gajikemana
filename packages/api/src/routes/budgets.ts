import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { budgets, categories, receipts, items } from "../db/schema.js";
import { eq, and, sql } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  createBudgetSchema,
  updateBudgetSchema,
  getBudgetAlertLevel,
  calculateBudgetPercentage,
  getCurrentMonthYear,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const budgetRoutes = new Elysia({ prefix: "/budgets" })
  .use(authMiddleware)
  .get(
    "/",
    async ({ userId, query }) => {
      const now = getCurrentMonthYear();
      const month = query.month ? Number(query.month) : now.month;
      const year = query.year ? Number(query.year) : now.year;

      const result = await db
        .select()
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .where(
          and(
            eq(budgets.userId, userId),
            eq(budgets.month, month),
            eq(budgets.year, year),
          ),
        );

      return buildApiSuccess(
        result.map((r) => ({
          ...r.budgets,
          categoryName: r.categories.name,
          categoryIcon: r.categories.icon,
          categoryColor: r.categories.color,
        })),
      );
    },
    {
      query: t.Object({
        month: t.Optional(t.String()),
        year: t.Optional(t.String()),
      }),
    },
  )
  .get(
    "/status",
    async ({ userId, query }) => {
      const now = getCurrentMonthYear();
      const month = query.month ? Number(query.month) : now.month;
      const year = query.year ? Number(query.year) : now.year;

      // Get all budgets for the period with their categories
      const budgetList = await db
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
        );

      // For each budget, calculate spending
      const statusList = await Promise.all(
        budgetList.map(async ({ budget, category }) => {
          const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
          const lastDay = new Date(year, month, 0).getDate();
          const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

          const [spending] = await db
            .select({
              total: sql<number>`COALESCE(SUM(${items.price} * ${items.quantity}), 0)`,
            })
            .from(items)
            .innerJoin(receipts, eq(items.receiptId, receipts.id))
            .where(
              and(
                eq(receipts.userId, userId),
                eq(receipts.status, "confirmed"),
                eq(items.categoryId, budget.categoryId),
                sql`${receipts.receiptDate} >= ${startDate}`,
                sql`${receipts.receiptDate} <= ${endDate}`,
              ),
            );

          const spent = spending?.total ?? 0;
          const budgetAmount = Number(budget.amount);
          const percentage = calculateBudgetPercentage(spent, budgetAmount);
          const alertLevel = getBudgetAlertLevel(percentage);

          return {
            ...budget,
            categoryName: category.name,
            categoryIcon: category.icon,
            categoryColor: category.color,
            spent,
            percentage,
            alertLevel,
          };
        }),
      );

      return buildApiSuccess(statusList);
    },
    {
      query: t.Object({
        month: t.Optional(t.String()),
        year: t.Optional(t.String()),
      }),
    },
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const parsed = createBudgetSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const { categoryId, amount, month, year } = parsed.data;

      // Verify category belongs to user
      const [category] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(eq(categories.id, categoryId), eq(categories.userId, userId)),
        )
        .limit(1);

      if (!category) {
        set.status = 404;
        return buildApiError("Category not found", "NOT_FOUND");
      }

      // Upsert budget (one budget per user+category+month+year)
      const [upserted] = await db
        .insert(budgets)
        .values({
          userId,
          categoryId,
          amount: String(amount),
          month,
          year,
        })
        .onConflictDoUpdate({
          target: [
            budgets.userId,
            budgets.categoryId,
            budgets.month,
            budgets.year,
          ],
          set: { amount: String(amount) },
        })
        .returning();

      set.status = 201;
      return buildApiSuccess(upserted);
    },
    {
      body: t.Object({
        categoryId: t.String(),
        amount: t.Number(),
        month: t.Number(),
        year: t.Number(),
      }),
    },
  )
  .patch(
    "/:id",
    async ({ params, body, userId, set }) => {
      const parsed = updateBudgetSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const [existing] = await db
        .select({ id: budgets.id })
        .from(budgets)
        .where(and(eq(budgets.id, params.id), eq(budgets.userId, userId)))
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Budget not found", "NOT_FOUND");
      }

      const [updated] = await db
        .update(budgets)
        .set({ amount: String(parsed.data.amount) })
        .where(and(eq(budgets.id, params.id), eq(budgets.userId, userId)))
        .returning();

      return buildApiSuccess(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({ amount: t.Number() }),
    },
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      const [existing] = await db
        .select({ id: budgets.id })
        .from(budgets)
        .where(and(eq(budgets.id, params.id), eq(budgets.userId, userId)))
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Budget not found", "NOT_FOUND");
      }

      await db
        .delete(budgets)
        .where(and(eq(budgets.id, params.id), eq(budgets.userId, userId)));

      return buildApiSuccess({ deleted: true });
    },
    { params: t.Object({ id: t.String() }) },
  );
