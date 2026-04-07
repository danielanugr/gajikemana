import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { eq, sql } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  updateUserSettingsSchema,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const userRoutes = new Elysia({ prefix: "/users" })
  .use(authMiddleware)

  // PATCH /api/v1/users/settings
  .patch("/settings", async ({ body, userId, set }) => {
    const parsed = updateUserSettingsSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
        "VALIDATION_ERROR",
      );
    }

    const updateFields: Record<string, unknown> = {};
    if (parsed.data.displayName !== undefined)
      updateFields["displayName"] = parsed.data.displayName;
    if (parsed.data.preferredLanguage !== undefined)
      updateFields["preferredLanguage"] = parsed.data.preferredLanguage;
    if (parsed.data.themePreference !== undefined)
      updateFields["themePreference"] = parsed.data.themePreference;

    if (Object.keys(updateFields).length === 0) {
      set.status = 422;
      return buildApiError(
        "At least one field must be provided",
        "VALIDATION_ERROR",
      );
    }

    updateFields["updatedAt"] = sql`now()`;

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
        updatedAt: users.updatedAt,
      });

    if (!updated) {
      set.status = 404;
      return buildApiError("User not found", "NOT_FOUND");
    }

    return buildApiSuccess(updated);
  })

  // DELETE /api/v1/users/me
  // Deletes the authenticated user's account and all associated data (cascade)
  .delete("/me", async ({ userId, set, cookie }) => {
    await db.delete(users).where(eq(users.id, userId));

    const sessionCookie = cookie["session_token"];
    if (sessionCookie) {
      sessionCookie.set({
        value: "",
        expires: new Date(0),
        path: "/",
        httpOnly: true,
      });
    }

    set.status = 204;
    return;
  });
