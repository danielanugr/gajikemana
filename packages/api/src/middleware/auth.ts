import Elysia, { status } from "elysia";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { and, eq, gt } from "drizzle-orm";
import { buildApiError } from "@gajikemana/shared";

export const authMiddleware = new Elysia({ name: "auth" }).derive(
  { as: "scoped" },
  async ({ cookie }) => {
    const token = cookie["session_token"]?.value;

    if (!token) {
      throw status(
        401,
        buildApiError("Authentication required", "UNAUTHORIZED"),
      );
    }

    const [row] = await db
      .select({
        sessionId: sessions.id,
        userId: sessions.userId,
        email: users.email,
        displayName: users.displayName,
        preferredLanguage: users.preferredLanguage,
        themePreference: users.themePreference,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.token, String(token)),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!row) {
      throw status(
        401,
        buildApiError("Session expired or invalid", "SESSION_INVALID"),
      );
    }

    return {
      userId: row.userId,
      user: {
        email: row.email,
        displayName: row.displayName,
        preferredLanguage: row.preferredLanguage,
        themePreference: row.themePreference,
      },
    };
  },
);
