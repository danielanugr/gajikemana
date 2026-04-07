/**
 * Integration tests for auth routes.
 * Requires TEST_DATABASE_URL env to be set.
 * Skipped automatically when no test database is available.
 */
import { describe, it, expect, beforeAll } from "bun:test";
import type { App } from "../app.js";

const TEST_DB_URL = process.env["TEST_DATABASE_URL"];
const RUN = Boolean(TEST_DB_URL);

function itdb(name: string, fn: () => Promise<void>) {
  if (RUN) {
    it(name, fn);
  } else {
    it.skip(`[no TEST_DATABASE_URL] ${name}`, () => {});
  }
}

describe("Auth routes (integration)", () => {
  let app: App;
  let sessionCookie: string = "";

  beforeAll(async () => {
    if (!RUN) return;
    process.env["DATABASE_URL"] = TEST_DB_URL!;
    const { createApp } = await import("../app.js");
    app = createApp();
  });

  itdb("POST /api/v1/auth/register creates a new user", async () => {
    const email = `test-${Date.now()}@example.com`;
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: "Password1",
          displayName: "Test User",
        }),
      }),
    );

    expect(response.status).toBe(201);
    const body = (await response.json()) as {
      success: boolean;
      data: { email: string };
    };
    expect(body.success).toBe(true);
    expect(body.data.email).toBe(email);

    sessionCookie = response.headers.get("set-cookie") ?? "";
  });

  itdb("POST /api/v1/auth/register rejects duplicate email", async () => {
    const email = `dup-${Date.now()}@example.com`;
    const payload = JSON.stringify({
      email,
      password: "Password1",
      displayName: "Dup User",
    });

    const first = await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
    );
    expect(first.status).toBe(201);

    const second = await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
    );
    expect(second.status).toBe(409);
    const body = (await second.json()) as { code: string };
    expect(body.code).toBe("EMAIL_TAKEN");
  });

  itdb("POST /api/v1/auth/login succeeds with valid credentials", async () => {
    const email = `login-${Date.now()}@example.com`;

    await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: "Password1",
          displayName: "Login Test",
        }),
      }),
    );

    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "Password1" }),
      }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      success: boolean;
      data: { email: string };
    };
    expect(body.success).toBe(true);
    expect(body.data.email).toBe(email);
  });

  itdb("POST /api/v1/auth/login fails with wrong password", async () => {
    const email = `wrong-pw-${Date.now()}@example.com`;

    await app.handle(
      new Request("http://localhost/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: "Password1",
          displayName: "Wrong PW",
        }),
      }),
    );

    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "WrongPassword1" }),
      }),
    );
    expect(response.status).toBe(401);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("INVALID_CREDENTIALS");
  });

  itdb("GET /api/v1/auth/me returns 401 without session", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/me"),
    );
    expect(response.status).toBe(401);
  });

  itdb("POST /api/v1/auth/logout returns 204", async () => {
    const response = await app.handle(
      new Request("http://localhost/api/v1/auth/logout", {
        method: "POST",
        headers: { Cookie: sessionCookie },
      }),
    );
    expect(response.status).toBe(204);
  });
});
