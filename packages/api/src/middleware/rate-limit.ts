import Elysia from "elysia";

// Sliding window rate limiter (in-memory, per IP)
// 100 req/min for authenticated, 30 req/min for anonymous
const AUTHENTICATED_LIMIT = 100;
const ANONYMOUS_LIMIT = 30;
const WINDOW_MS = 60 * 1000;
// Prune entries that haven't been touched in 2 windows
const PRUNE_AFTER_MS = WINDOW_MS * 2;

interface WindowEntry {
  timestamps: number[];
  lastSeen: number;
}

const store = new Map<string, WindowEntry>();

// Prune stale keys periodically to prevent unbounded growth
function pruneStore(): void {
  const cutoff = Date.now() - PRUNE_AFTER_MS;
  for (const [key, entry] of store) {
    if (entry.lastSeen < cutoff) {
      store.delete(key);
    }
  }
}

let lastPrune = Date.now();

function getRateLimitState(
  key: string,
  limit: number,
): { limited: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const entry = store.get(key) ?? { timestamps: [], lastSeen: now };
  const recent = entry.timestamps.filter((t) => t > windowStart);
  recent.push(now);
  store.set(key, { timestamps: recent, lastSeen: now });

  // Prune every minute
  if (now - lastPrune > WINDOW_MS) {
    lastPrune = now;
    pruneStore();
  }

  const oldest = recent[0] ?? now;
  const resetAt = Math.ceil((oldest + WINDOW_MS) / 1000);
  const remaining = Math.max(0, limit - recent.length);

  return { limited: recent.length > limit, remaining, resetAt };
}

export const rateLimitMiddleware = new Elysia({
  name: "rate-limit",
}).onBeforeHandle(({ request, set, cookie }) => {
  const ip =
    request.headers.get("x-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const isAuthenticated = Boolean(cookie["session_token"]?.value);
  const limit = isAuthenticated ? AUTHENTICATED_LIMIT : ANONYMOUS_LIMIT;
  const key = `${ip}:${isAuthenticated ? "auth" : "anon"}`;

  const { limited, remaining, resetAt } = getRateLimitState(key, limit);

  set.headers["X-RateLimit-Limit"] = String(limit);
  set.headers["X-RateLimit-Remaining"] = String(remaining);
  set.headers["X-RateLimit-Reset"] = String(resetAt);

  if (limited) {
    set.status = 429;
    set.headers["Retry-After"] = "60";
    return {
      success: false,
      error: "Rate limit exceeded. Try again in 60 seconds.",
      code: "RATE_LIMIT_EXCEEDED",
    };
  }

  return;
});
