import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { eq } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  updateUserSettingsSchema,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const userRoutes = new Elysia({ prefix: "/users" })
  .use(authMiddleware)
  .patch("/settings", async ({ body, userId, set }) => {
    const parsed = updateUserSettingsSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 400;
      return buildApiError(parsed.error.message, "VALIDATION_ERROR");
    }

    const updateFields: Record<string, string> = {};
    if (parsed.data.displayName !== undefined) {
      updateFields["displayName"] = parsed.data.displayName;
    }
    if (parsed.data.preferredLanguage !== undefined) {
      updateFields["preferredLanguage"] = parsed.data.preferredLanguage;
    }
    if (parsed.data.themePreference !== undefined) {
      updateFields["themePreference"] = parsed.data.themePreference;
    }

    if (Object.keys(updateFields).length === 0) {
      set.status = 400;
      return buildApiError("No fields to update", "VALIDATION_ERROR");
    }

    const [updated] = await db
      .update(users)
      .set(updateFields)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        preferredLanguage: users.preferredLanguage,
        themePreference: users.themePreference,
        createdAt: users.createdAt,
      });

    if (!updated) {
      set.status = 404;
      return buildApiError("User not found", "NOT_FOUND");
    }

    return buildApiSuccess(updated);
  });
