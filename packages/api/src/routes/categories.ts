import { Elysia } from "elysia";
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

  // GET /api/v1/categories
  .get("/", async ({ userId }) => {
    const rows = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(categories.isDefault, categories.name);

    return buildApiSuccess(rows);
  })

  // POST /api/v1/categories
  .post("/", async ({ body, userId, set }) => {
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
        "VALIDATION_ERROR",
      );
    }

    const [created] = await db
      .insert(categories)
      .values({ ...parsed.data, userId, isDefault: false })
      .returning();

    if (!created) {
      set.status = 500;
      return buildApiError("Failed to create category", "INTERNAL_ERROR");
    }

    set.status = 201;
    set.headers["Location"] = `/api/v1/categories/${created.id}`;
    return buildApiSuccess(created);
  })

  // PATCH /api/v1/categories/:id
  .patch("/:id", async ({ params, body, userId, set }) => {
    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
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
      return buildApiError(
        "Default categories cannot be modified",
        "FORBIDDEN",
      );
    }

    const updateFields: Record<string, string> = {};
    if (parsed.data.name !== undefined) updateFields["name"] = parsed.data.name;
    if (parsed.data.icon !== undefined) updateFields["icon"] = parsed.data.icon;
    if (parsed.data.color !== undefined)
      updateFields["color"] = parsed.data.color;

    if (Object.keys(updateFields).length === 0) {
      return buildApiSuccess(existing);
    }

    const [updated] = await db
      .update(categories)
      .set(updateFields)
      .where(and(eq(categories.id, params.id), eq(categories.userId, userId)))
      .returning();

    return buildApiSuccess(updated);
  })

  // DELETE /api/v1/categories/:id
  .delete("/:id", async ({ params, userId, set }) => {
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
      return buildApiError("Default categories cannot be deleted", "FORBIDDEN");
    }

    await db
      .delete(categories)
      .where(and(eq(categories.id, params.id), eq(categories.userId, userId)));

    set.status = 204;
    return;
  });
