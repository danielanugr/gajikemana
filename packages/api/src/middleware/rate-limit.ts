import { Elysia } from "elysia";

/**
 * Rate limiting middleware.
 * Uses a simple in-memory sliding window per IP.
 * For production, replace with Redis-backed rate limiter.
 */

const REQUEST_LIMIT = 100;
const WINDOW_MS = 60_000; // 1 minute

const ipMap = new Map<string, { count: number; resetAt: number }>();

export const rateLimitMiddleware = new Elysia({
  name: "rateLimitMiddleware",
}).onBeforeHandle({ as: "global" }, ({ request, set }) => {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const now = Date.now();
  const entry = ipMap.get(ip);

  if (!entry || now > entry.resetAt) {
    ipMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  entry.count += 1;

  if (entry.count > REQUEST_LIMIT) {
    set.status = 429;
    return { success: false, error: "Too many requests", code: "RATE_LIMITED" };
  }

  return;
});
