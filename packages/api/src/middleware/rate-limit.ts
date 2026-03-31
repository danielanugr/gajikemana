import Elysia from "elysia";

// Sliding window rate limiter (in-memory, per IP)
// 100 req/min for authenticated, 30 req/min for anonymous
const AUTHENTICATED_LIMIT = 100;
const ANONYMOUS_LIMIT = 30;
const WINDOW_MS = 60 * 1000;

interface WindowEntry {
  timestamps: number[];
}

const store = new Map<string, WindowEntry>();

function isRateLimited(key: string, limit: number): boolean {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const entry = store.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((t) => t > windowStart);
  recent.push(now);
  store.set(key, { timestamps: recent });

  return recent.length > limit;
}

export const rateLimitMiddleware = new Elysia({ name: "rate-limit" }).onBeforeHandle(
  ({ request, set, cookie }) => {
    const ip =
      request.headers.get("x-forwarded-for") ??
      request.headers.get("x-real-ip") ??
      "unknown";

    const isAuthenticated = Boolean(cookie["session_token"]?.value);
    const limit = isAuthenticated ? AUTHENTICATED_LIMIT : ANONYMOUS_LIMIT;
    const key = `${ip}:${isAuthenticated ? "auth" : "anon"}`;

    if (isRateLimited(key, limit)) {
      set.status = 429;
      set.headers["Retry-After"] = "60";
      return {
        success: false,
        error: "Rate limit exceeded. Try again in 60 seconds.",
        code: "RATE_LIMIT_EXCEEDED",
      };
    }

    return;
  },
);
