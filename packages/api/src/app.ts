import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { rateLimitMiddleware } from "./middleware/rate-limit.js";
import { authRoutes } from "./routes/auth.js";
import { categoryRoutes } from "./routes/categories.js";
import { receiptRoutes } from "./routes/receipts.js";
import { budgetRoutes } from "./routes/budgets.js";
import { userRoutes } from "./routes/users.js";
import { buildApiError } from "@gajikemana/shared";

const NODE_ENV = process.env["NODE_ENV"] ?? "development";
const COOKIE_SECRET =
  process.env["COOKIE_SECRET"] ?? "change-me-in-production-use-32-chars-min";

export function createApp() {
  return new Elysia({
    cookie: {
      secrets: COOKIE_SECRET,
      sign: ["session_token"],
    },
  })
    .use(
      cors({
        origin:
          NODE_ENV === "production"
            ? ["https://gajikemana.app", "https://www.gajikemana.app"]
            : true,
        credentials: true,
        allowedHeaders: ["Content-Type"],
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      }),
    )
    .use(rateLimitMiddleware)
    .get("/health", () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "0.1.0",
    }))
    .group("/api/v1", (app) =>
      app
        .use(authRoutes)
        .use(categoryRoutes)
        .use(receiptRoutes)
        .use(budgetRoutes)
        .use(userRoutes),
    )
    .onError(({ code, error, set }) => {
      if (code === "NOT_FOUND") {
        set.status = 404;
        return buildApiError("Route not found", "NOT_FOUND");
      }

      if (code === "VALIDATION") {
        set.status = 422;
        return buildApiError(error.message, "VALIDATION_ERROR");
      }

      const message =
        NODE_ENV === "development" && "message" in error
          ? (error as { message: string }).message
          : "Internal server error";
      set.status = 500;
      return buildApiError(message, "INTERNAL_ERROR");
    });
}

export type App = ReturnType<typeof createApp>;
