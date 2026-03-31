import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { recurringExpenses, categories } from "../db/schema.js";
import { eq, and } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  createRecurringExpenseSchema,
  updateRecurringExpenseSchema,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const recurringRoutes = new Elysia({ prefix: "/recurring-expenses" })
  .use(authMiddleware)
  .get("/", async ({ userId }) => {
    const result = await db
      .select()
      .from(recurringExpenses)
      .where(eq(recurringExpenses.userId, userId))
      .orderBy(recurringExpenses.nextDate);

    return buildApiSuccess(result);
  })
  .post(
    "/",
    async ({ body, userId, set }) => {
      const parsed = createRecurringExpenseSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      if (parsed.data.categoryId) {
        const [category] = await db
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.id, parsed.data.categoryId),
              eq(categories.userId, userId),
            ),
          )
          .limit(1);

        if (!category) {
          set.status = 404;
          return buildApiError("Category not found", "NOT_FOUND");
        }
      }

      const [created] = await db
        .insert(recurringExpenses)
        .values({
          userId,
          name: parsed.data.name,
          amount: String(parsed.data.amount),
          frequency: parsed.data.frequency,
          categoryId: parsed.data.categoryId ?? null,
          nextDate: parsed.data.nextDate,
          isActive: true,
        })
        .returning();

      set.status = 201;
      return buildApiSuccess(created);
    },
    {
      body: t.Object({
        name: t.String(),
        amount: t.Number(),
        frequency: t.String(),
        categoryId: t.Optional(t.String()),
        nextDate: t.String(),
      }),
    },
  )
  .patch(
    "/:id",
    async ({ params, body, userId, set }) => {
      const parsed = updateRecurringExpenseSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const [existing] = await db
        .select({ id: recurringExpenses.id })
        .from(recurringExpenses)
        .where(
          and(
            eq(recurringExpenses.id, params.id),
            eq(recurringExpenses.userId, userId),
          ),
        )
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Recurring expense not found", "NOT_FOUND");
      }

      const updateData: Record<string, unknown> = { updatedAt: new Date() };
      if (parsed.data.name !== undefined) updateData["name"] = parsed.data.name;
      if (parsed.data.amount !== undefined)
        updateData["amount"] = String(parsed.data.amount);
      if (parsed.data.frequency !== undefined)
        updateData["frequency"] = parsed.data.frequency;
      if (parsed.data.categoryId !== undefined)
        updateData["categoryId"] = parsed.data.categoryId;
      if (parsed.data.nextDate !== undefined)
        updateData["nextDate"] = parsed.data.nextDate;
      if (parsed.data.isActive !== undefined)
        updateData["isActive"] = parsed.data.isActive;

      const [updated] = await db
        .update(recurringExpenses)
        .set(updateData)
        .where(
          and(
            eq(recurringExpenses.id, params.id),
            eq(recurringExpenses.userId, userId),
          ),
        )
        .returning();

      return buildApiSuccess(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        name: t.Optional(t.String()),
        amount: t.Optional(t.Number()),
        frequency: t.Optional(t.String()),
        categoryId: t.Optional(t.Nullable(t.String())),
        nextDate: t.Optional(t.String()),
        isActive: t.Optional(t.Boolean()),
      }),
    },
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      const [existing] = await db
        .select({ id: recurringExpenses.id })
        .from(recurringExpenses)
        .where(
          and(
            eq(recurringExpenses.id, params.id),
            eq(recurringExpenses.userId, userId),
          ),
        )
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Recurring expense not found", "NOT_FOUND");
      }

      await db
        .delete(recurringExpenses)
        .where(
          and(
            eq(recurringExpenses.id, params.id),
            eq(recurringExpenses.userId, userId),
          ),
        );

      return buildApiSuccess({ deleted: true });
    },
    { params: t.Object({ id: t.String() }) },
  );
