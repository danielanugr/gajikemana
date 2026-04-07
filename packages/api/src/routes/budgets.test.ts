/**
 * Integration tests for budgets routes.
 * Authentication guard tests run without a database.
 * Full CRUD tests require TEST_DATABASE_URL.
 */
import { describe, it, expect, beforeAll } from "bun:test";
import { createApp } from "../app.js";
import type { App } from "../app.js";

describe("Budgets routes — authentication guards (no DB required)", () => {
  let app: App;

  beforeAll(() => {
    app = createApp();
  });

  it("GET /api/v1/budgets?month=4&year=2026 returns 401 without session", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/budgets?month=4&year=2026"),
    );
    expect(response.status).toBe(401);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("UNAUTHORIZED");
  });

  it("GET /api/v1/budgets/status?month=4&year=2026 returns 401 without session", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/budgets/status?month=4&year=2026"),
    );
    expect(response.status).toBe(401);
  });

  it("POST /api/v1/budgets returns 401 without session", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: "123e4567-e89b-12d3-a456-426614174000",
          amount: 500000,
          month: 4,
          year: 2026,
        }),
      }),
    );
    expect(response.status).toBe(401);
  });

  it("PATCH /api/v1/budgets/:id returns 401 without session", async () => {
    const response = await app.handle(
      new Request(
        "http://localhost/api/v1/budgets/123e4567-e89b-12d3-a456-426614174000",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: 600000 }),
        },
      ),
    );
    expect(response.status).toBe(401);
  });

  it("DELETE /api/v1/budgets/:id returns 401 without session", async () => {
    const response = await app.handle(
      new Request(
        "http://localhost/api/v1/budgets/123e4567-e89b-12d3-a456-426614174000",
        { method: "DELETE" },
      ),
    );
    expect(response.status).toBe(401);
  });
});
