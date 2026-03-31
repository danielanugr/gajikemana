import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { users, sessions } from "../db/schema.js";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import {
  buildApiSuccess,
  buildApiError,
  registerSchema,
  loginSchema,
} from "@gajikemana/shared";
import { DEFAULT_CATEGORIES } from "@gajikemana/shared";
import { categories } from "../db/schema.js";
import { SESSION_DURATION_DAYS } from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;

function generateSessionToken(): string {
  return randomBytes(48).toString("hex");
}

function makeSessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DURATION_MS);
}

export const authRoutes = new Elysia({ prefix: "/auth" })
  .post(
    "/register",
    async ({ body, set, cookie }) => {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const { email, password, displayName } = parsed.data;

      // Check if email is already taken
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
          preferredLanguage: "id",
          themePreference: "system",
        })
        .returning();

      if (!newUser) {
        set.status = 500;
        return buildApiError("Failed to create user", "INTERNAL_ERROR");
      }

      // Seed default categories for the new user
      await db.insert(categories).values(
        DEFAULT_CATEGORIES.map((cat) => ({
          userId: newUser.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
        })),
      );

      // Create session
      const token = generateSessionToken();
      const expiresAt = makeSessionExpiry();

      await db.insert(sessions).values({
        userId: newUser.id,
        token,
        expiresAt,
      });

      const regCookie = cookie["session_token"];
      if (regCookie) {
        regCookie.set({
          value: token,
          httpOnly: true,
          secure: process.env["NODE_ENV"] === "production",
          sameSite: "lax",
          expires: expiresAt,
          path: "/",
        });
      }

      set.status = 201;
      return buildApiSuccess({
        user: {
          id: newUser.id,
          email: newUser.email,
          displayName: newUser.displayName,
          preferredLanguage: newUser.preferredLanguage,
          themePreference: newUser.themePreference,
        },
      });
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
        displayName: t.String(),
      }),
    },
  )
  .post(
    "/login",
    async ({ body, set, cookie }) => {
      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const { email, password } = parsed.data;

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

      if (!user) {
        set.status = 401;
        return buildApiError("Invalid credentials", "INVALID_CREDENTIALS");
      }

      const passwordValid = await bcrypt.compare(password, user.passwordHash);
      if (!passwordValid) {
        set.status = 401;
        return buildApiError("Invalid credentials", "INVALID_CREDENTIALS");
      }

      const token = generateSessionToken();
      const expiresAt = makeSessionExpiry();

      await db.insert(sessions).values({
        userId: user.id,
        token,
        expiresAt,
      });

      const loginCookie = cookie["session_token"];
      if (loginCookie) {
        loginCookie.set({
          value: token,
          httpOnly: true,
          secure: process.env["NODE_ENV"] === "production",
          sameSite: "lax",
          expires: expiresAt,
          path: "/",
        });
      }

      return buildApiSuccess({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          preferredLanguage: user.preferredLanguage,
          themePreference: user.themePreference,
        },
      });
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
      }),
    },
  )
  .use(authMiddleware)
  .get("/me", async ({ user }) => {
    return buildApiSuccess({ user });
  })
  .post("/logout", async ({ cookie, userId }) => {
    const token = cookie["session_token"]?.value;
    if (token) {
      await db
        .delete(sessions)
        .where(and(eq(sessions.token, token), eq(sessions.userId, userId)));
    }

    cookie["session_token"].remove();
    return buildApiSuccess({ message: "Logged out successfully" });
  });
