import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./routes/auth.js";
import { categoryRoutes } from "./routes/categories.js";
import { receiptRoutes } from "./routes/receipts.js";
import { budgetRoutes } from "./routes/budgets.js";
import { recurringRoutes } from "./routes/recurring.js";
import { dashboardRoutes } from "./routes/dashboard.js";
import { analyticsRoutes } from "./routes/analytics.js";
import { userRoutes } from "./routes/users.js";
import { rateLimitMiddleware } from "./middleware/rate-limit.js";
import { buildApiError } from "@gajikemana/shared";

const PORT = Number(process.env["PORT"] ?? 3000);
const NODE_ENV = process.env["NODE_ENV"] ?? "development";

const app = new Elysia()
  .use(
    cors({
      origin:
        NODE_ENV === "production"
          ? ["https://gajikemana.app", "https://www.gajikemana.app"]
          : true,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  )
  .use(rateLimitMiddleware)
  // Health check
  .get("/health", () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "0.0.1",
  }))
  // API v1 routes
  .group("/api/v1", (app) =>
    app
      .use(authRoutes)
      .use(categoryRoutes)
      .use(receiptRoutes)
      .use(budgetRoutes)
      .use(recurringRoutes)
      .use(dashboardRoutes)
      .use(analyticsRoutes)
      .use(userRoutes),
  )
  // Global error handler
  .onError(({ code, error, set }) => {
    console.error(`[${code}]`, error);

    if (code === "NOT_FOUND") {
      set.status = 404;
      return buildApiError("Resource not found", "NOT_FOUND");
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return buildApiError("Validation failed", "VALIDATION_ERROR");
    }

    set.status = 500;
    return buildApiError("Internal server error", "INTERNAL_ERROR");
  })
  .listen(PORT);

console.log(
  `🚀 Gajikemana API running at http://localhost:${PORT} (${NODE_ENV})`,
);

export type App = typeof app;
