import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { categories } from "../db/schema.js";
import { eq, and } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  createCategorySchema,
  updateCategorySchema,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const categoryRoutes = new Elysia({ prefix: "/categories" })
  .use(authMiddleware)
  .get("/", async ({ userId }) => {
    const result = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(categories.isDefault, categories.name);

    return buildApiSuccess(result);
  })
  .post(
    "/",
    async ({ body, userId, set }) => {
      const parsed = createCategorySchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const [created] = await db
        .insert(categories)
        .values({
          userId,
          name: parsed.data.name,
          icon: parsed.data.icon,
          color: parsed.data.color,
          isDefault: false,
        })
        .returning();

      set.status = 201;
      return buildApiSuccess(created);
    },
    {
      body: t.Object({
        name: t.String(),
        icon: t.String(),
        color: t.String(),
      }),
    },
  )
  .patch(
    "/:id",
    async ({ params, body, userId, set }) => {
      const parsed = updateCategorySchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const [existing] = await db
        .select()
        .from(categories)
        .where(and(eq(categories.id, params.id), eq(categories.userId, userId)))
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Category not found", "NOT_FOUND");
      }

      if (existing.isDefault) {
        set.status = 403;
        return buildApiError("Cannot edit default categories", "FORBIDDEN");
      }

      const updateFields: Record<string, string> = {};
      if (parsed.data.name !== undefined)
        updateFields["name"] = parsed.data.name;
      if (parsed.data.icon !== undefined)
        updateFields["icon"] = parsed.data.icon;
      if (parsed.data.color !== undefined)
        updateFields["color"] = parsed.data.color;

      const [updated] = await db
        .update(categories)
        .set(updateFields)
        .where(and(eq(categories.id, params.id), eq(categories.userId, userId)))
        .returning();

      return buildApiSuccess(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        name: t.Optional(t.String()),
        icon: t.Optional(t.String()),
        color: t.Optional(t.String()),
      }),
    },
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      const [existing] = await db
        .select()
        .from(categories)
        .where(and(eq(categories.id, params.id), eq(categories.userId, userId)))
        .limit(1);

      if (!existing) {
        set.status = 404;
        return buildApiError("Category not found", "NOT_FOUND");
      }

      if (existing.isDefault) {
        set.status = 403;
        return buildApiError("Cannot delete default categories", "FORBIDDEN");
      }

      await db
        .delete(categories)
        .where(
          and(eq(categories.id, params.id), eq(categories.userId, userId)),
        );

      return buildApiSuccess({ deleted: true });
    },
    {
      params: t.Object({ id: t.String() }),
    },
  );
