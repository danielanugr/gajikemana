import { describe, it, expect } from "bun:test";
import { createApp } from "./app.js";

// Use the app factory so we don't start a real server or require DATABASE_URL
const app = createApp();

describe("Health endpoint", () => {
  it("returns 200 with status ok", async () => {
    const response = await app.handle(new Request("http://localhost/health"));
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      status: string;
      version: string;
      timestamp: string;
    };
    expect(body.status).toBe("ok");
    expect(body.version).toBe("0.1.0");
    expect(typeof body.timestamp).toBe("string");
  });
});

describe("404 handling", () => {
  it("returns 404 for unknown routes", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/nonexistent-route-xyz"),
    );
    expect(response.status).toBe(404);
    const body = (await response.json()) as { success: boolean; code: string };
    expect(body.success).toBe(false);
    expect(body.code).toBe("NOT_FOUND");
  });
});

describe("Unauthenticated route access", () => {
  it("GET /api/v1/receipts returns 401 without session cookie", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/receipts"),
    );
    expect(response.status).toBe(401);
  });

  it("GET /api/v1/categories returns 401 without session cookie", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/categories"),
    );
    expect(response.status).toBe(401);
  });

  it("GET /api/v1/budgets?month=4&year=2026 returns 401 without session cookie", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/budgets?month=4&year=2026"),
    );
    expect(response.status).toBe(401);
  });

  it("GET /api/v1/budgets/status?month=4&year=2026 returns 401 without session cookie", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/budgets/status?month=4&year=2026"),
    );
    expect(response.status).toBe(401);
  });

  it("PATCH /api/v1/users/settings returns 401 without session cookie", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/users/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: "New Name" }),
      }),
    );
    expect(response.status).toBe(401);
  });
});

describe("Auth input validation", () => {
  it("POST /api/v1/auth/register returns 422 for invalid email", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "not-an-email",
          password: "Password1",
          displayName: "User",
        }),
      }),
    );
    expect(response.status).toBe(422);
  });

  it("POST /api/v1/auth/register returns 422 for weak password", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "user@example.com",
          password: "weak",
          displayName: "User",
        }),
      }),
    );
    expect(response.status).toBe(422);
  });

  it("POST /api/v1/auth/login returns 422 for missing password", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@example.com" }),
      }),
    );
    expect(response.status).toBe(422);
  });
});
