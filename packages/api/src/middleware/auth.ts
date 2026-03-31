import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { eq, and, gt } from "drizzle-orm";
import { buildApiError } from "@gajikemana/shared";

/**
 * Auth middleware — validates session cookie and injects `userId` into context.
 * Returns 401 if session is missing, expired, or invalid.
 */
export const authMiddleware = new Elysia({ name: "authMiddleware" }).derive(
  { as: "scoped" },
  async ({ cookie, set }) => {
    const token = cookie["session_token"]?.value;

    if (!token) {
      set.status = 401;
      throw new Error(
        JSON.stringify(buildApiError("Unauthorized", "UNAUTHORIZED")),
      );
    }

    const [session] = await db
      .select({
        sessionId: sessions.id,
        userId: sessions.userId,
        expiresAt: sessions.expiresAt,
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

    if (!session) {
      set.status = 401;
      throw new Error(
        JSON.stringify(
          buildApiError("Session expired or invalid", "UNAUTHORIZED"),
        ),
      );
    }

    return {
      userId: session.userId,
      user: {
        id: session.userId,
        email: session.email,
        displayName: session.displayName,
        preferredLanguage: session.preferredLanguage,
        themePreference: session.themePreference,
      },
    };
  },
);
