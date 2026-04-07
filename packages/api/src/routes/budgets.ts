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
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const budgetRoutes = new Elysia({ prefix: "/budgets" })
  .use(authMiddleware)

  // GET /api/v1/budgets?month=&year=
  .get(
    "/",
    async ({ userId, query }) => {
      const { month, year } = query;

      const rows = await db
        .select({
          id: budgets.id,
          categoryId: budgets.categoryId,
          amount: budgets.amount,
          month: budgets.month,
          year: budgets.year,
          createdAt: budgets.createdAt,
          categoryName: categories.name,
          categoryIcon: categories.icon,
          categoryColor: categories.color,
        })
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .where(
          and(
            eq(budgets.userId, userId),
            eq(budgets.month, month),
            eq(budgets.year, year),
          ),
        )
        .orderBy(categories.name);

      return buildApiSuccess(
        rows.map((row) => ({
          ...row,
          amount: parseFloat(row.amount),
        })),
      );
    },
    {
      query: t.Object({
        month: t.Numeric({ minimum: 1, maximum: 12 }),
        year: t.Numeric({ minimum: 2020, maximum: 2100 }),
      }),
    },
  )

  // GET /api/v1/budgets/status?month=&year=
  // Returns each budget with calculated spending, percentage use, and alert level
  .get(
    "/status",
    async ({ userId, query }) => {
      const { month, year } = query;

      const rows = await db
        .select({
          id: budgets.id,
          categoryId: budgets.categoryId,
          amount: budgets.amount,
          month: budgets.month,
          year: budgets.year,
          createdAt: budgets.createdAt,
          categoryName: categories.name,
          categoryIcon: categories.icon,
          categoryColor: categories.color,
          spent: sql<string>`coalesce(sum(${items.price}::numeric * ${items.quantity}), 0)`,
        })
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .leftJoin(
          receipts,
          and(
            eq(receipts.userId, userId),
            sql`extract(month from ${receipts.receiptDate}) = ${month}`,
            sql`extract(year from ${receipts.receiptDate}) = ${year}`,
            eq(receipts.status, "confirmed"),
          ),
        )
        .leftJoin(
          items,
          and(
            eq(items.receiptId, receipts.id),
            eq(items.categoryId, budgets.categoryId),
          ),
        )
        .where(
          and(
            eq(budgets.userId, userId),
            eq(budgets.month, month),
            eq(budgets.year, year),
          ),
        )
        .groupBy(budgets.id, categories.id);

      const result = rows.map((row) => {
        const spentNum = parseFloat(row.spent ?? "0");
        const amountNum = parseFloat(row.amount);
        const percentage = calculateBudgetPercentage(spentNum, amountNum);
        const alertLevel = getBudgetAlertLevel(percentage);

        return {
          id: row.id,
          categoryId: row.categoryId,
          amount: amountNum,
          month: row.month,
          year: row.year,
          createdAt: row.createdAt,
          categoryName: row.categoryName,
          categoryIcon: row.categoryIcon,
          categoryColor: row.categoryColor,
          spent: spentNum,
          percentage,
          alertLevel,
        };
      });

      return buildApiSuccess(result);
    },
    {
      query: t.Object({
        month: t.Numeric({ minimum: 1, maximum: 12 }),
        year: t.Numeric({ minimum: 2020, maximum: 2100 }),
      }),
    },
  )

  // POST /api/v1/budgets
  // Upserts: if a budget for categoryId + month + year already exists, updates its amount
  .post("/", async ({ body, userId, set }) => {
    const parsed = createBudgetSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
        "VALIDATION_ERROR",
      );
    }

    // Verify the category belongs to this user
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.id, parsed.data.categoryId),
          eq(categories.userId, userId),
        ),
      )
      .limit(1);

    if (!cat) {
      set.status = 404;
      return buildApiError("Category not found", "NOT_FOUND");
    }

    // Check if a budget already exists for this category/month/year
    const [existing] = await db
      .select({ id: budgets.id })
      .from(budgets)
      .where(
        and(
          eq(budgets.userId, userId),
          eq(budgets.categoryId, parsed.data.categoryId),
          eq(budgets.month, parsed.data.month),
          eq(budgets.year, parsed.data.year),
        ),
      )
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(budgets)
        .set({ amount: String(parsed.data.amount) })
        .where(eq(budgets.id, existing.id))
        .returning();

      return buildApiSuccess(
        updated ? { ...updated, amount: parseFloat(updated.amount) } : null,
      );
    }

    const [created] = await db
      .insert(budgets)
      .values({
        userId,
        categoryId: parsed.data.categoryId,
        amount: String(parsed.data.amount),
        month: parsed.data.month,
        year: parsed.data.year,
      })
      .returning();

    if (!created) {
      set.status = 500;
      return buildApiError("Failed to create budget", "INTERNAL_ERROR");
    }

    set.status = 201;
    set.headers["Location"] = `/api/v1/budgets/${created.id}`;
    return buildApiSuccess({ ...created, amount: parseFloat(created.amount) });
  })

  // PATCH /api/v1/budgets/:id
  .patch("/:id", async ({ params, body, userId, set }) => {
    const parsed = updateBudgetSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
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

    return buildApiSuccess(
      updated ? { ...updated, amount: parseFloat(updated.amount) } : null,
    );
  })

  // DELETE /api/v1/budgets/:id
  .delete("/:id", async ({ params, userId, set }) => {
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

    set.status = 204;
    return;
  });
