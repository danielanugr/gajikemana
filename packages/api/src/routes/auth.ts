import { Elysia } from "elysia";
import { db } from "../db/index.js";
import { users, sessions, categories } from "../db/schema.js";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import {
  buildApiSuccess,
  buildApiError,
  registerSchema,
  loginSchema,
  DEFAULT_CATEGORIES,
  SESSION_DURATION_DAYS,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

function generateSessionToken(): string {
  return randomBytes(48).toString("hex");
}

function makeSessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DURATION_MS);
}

function setCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export const authRoutes = new Elysia({ prefix: "/auth" })
  // POST /api/v1/auth/register
  .post("/register", async ({ body, set, cookie }) => {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(parsed.error.issues[0]?.message ?? "Validation failed", "VALIDATION_ERROR");
    }

    const { email, password, displayName } = parsed.data;

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (existing) {
      set.status = 409;
      return buildApiError("Email already registered", "EMAIL_TAKEN");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [newUser] = await db
      .insert(users)
      .values({
        email: email.toLowerCase(),
        passwordHash,
        displayName,
      })
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        preferredLanguage: users.preferredLanguage,
        themePreference: users.themePreference,
        createdAt: users.createdAt,
      });

    if (!newUser) {
      set.status = 500;
      return buildApiError("Failed to create account", "INTERNAL_ERROR");
    }

    // Seed default categories for the new user
    await db.insert(categories).values(
      DEFAULT_CATEGORIES.map((cat) => ({ ...cat, userId: newUser.id })),
    );

    const token = generateSessionToken();
    const expiresAt = makeSessionExpiry();

    await db.insert(sessions).values({
      userId: newUser.id,
      token,
      expiresAt,
    });

    const sessionCookie = cookie["session_token"];
    if (sessionCookie) {
      sessionCookie.set({ value: token, ...setCookieOptions(expiresAt) });
    }

    set.status = 201;
    set.headers["Location"] = `/api/v1/auth/me`;
    return buildApiSuccess(newUser);
  })

  // POST /api/v1/auth/login
  .post("/login", async ({ body, set, cookie }) => {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(parsed.error.issues[0]?.message ?? "Validation failed", "VALIDATION_ERROR");
    }

    const { email, password } = parsed.data;

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (!existing) {
      set.status = 401;
      return buildApiError("Invalid email or password", "INVALID_CREDENTIALS");
    }

    const passwordMatch = await bcrypt.compare(password, existing.passwordHash);
    if (!passwordMatch) {
      set.status = 401;
      return buildApiError("Invalid email or password", "INVALID_CREDENTIALS");
    }

    const token = generateSessionToken();
    const expiresAt = makeSessionExpiry();

    await db.insert(sessions).values({
      userId: existing.id,
      token,
      expiresAt,
    });

    const sessionCookie = cookie["session_token"];
    if (sessionCookie) {
      sessionCookie.set({ value: token, ...setCookieOptions(expiresAt) });
    }

    return buildApiSuccess({
      id: existing.id,
      email: existing.email,
      displayName: existing.displayName,
      preferredLanguage: existing.preferredLanguage,
      themePreference: existing.themePreference,
      createdAt: existing.createdAt,
    });
  })

  // POST /api/v1/auth/logout
  .post("/logout", async ({ set, cookie }) => {
    const token = cookie["session_token"]?.value;

    if (token) {
      await db
        .delete(sessions)
        .where(eq(sessions.token, String(token)));

      const sessionCookie = cookie["session_token"];
      if (sessionCookie) {
        sessionCookie.set({
          value: "",
          expires: new Date(0),
          path: "/",
          httpOnly: true,
        });
      }
    }

    set.status = 204;
    return;
  })

  // GET /api/v1/auth/me
  .get("/me", async ({ set, cookie }) => {
    const token = cookie["session_token"]?.value;

    if (!token) {
      set.status = 401;
      return buildApiError("Authentication required", "UNAUTHORIZED");
    }

    const [row] = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        preferredLanguage: users.preferredLanguage,
        themePreference: users.themePreference,
        createdAt: users.createdAt,
        sessionExpiry: sessions.expiresAt,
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
      set.status = 401;
      return buildApiError("Session expired or invalid", "SESSION_INVALID");
    }

    const { sessionExpiry: _, ...userData } = row;
    return buildApiSuccess(userData);
  });
