import { describe, expect, test } from "bun:test";
import {
  registerSchema,
  loginSchema,
  createReceiptSchema,
  createBudgetSchema,
} from "../validators/index.js";

describe("registerSchema", () => {
  test("accepts valid registration data", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      password: "Password1",
      displayName: "Test User",
    });
    expect(result.success).toBe(true);
  });

  test("rejects invalid email", () => {
    const result = registerSchema.safeParse({
      email: "not-an-email",
      password: "Password1",
      displayName: "Test User",
    });
    expect(result.success).toBe(false);
  });

  test("rejects weak password (no uppercase)", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      password: "password1",
      displayName: "Test User",
    });
    expect(result.success).toBe(false);
  });

  test("rejects password shorter than 8 chars", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      password: "Pw1",
      displayName: "Test User",
    });
    expect(result.success).toBe(false);
  });

  test("rejects empty display name", () => {
    const result = registerSchema.safeParse({
      email: "user@example.com",
      password: "Password1",
      displayName: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  test("accepts valid login data", () => {
    const result = loginSchema.safeParse({
      email: "user@example.com",
      password: "anypassword",
    });
    expect(result.success).toBe(true);
  });

  test("rejects empty password", () => {
    const result = loginSchema.safeParse({
      email: "user@example.com",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("createReceiptSchema", () => {
  test("accepts valid receipt with items", () => {
    const result = createReceiptSchema.safeParse({
      storeName: "Indomaret",
      receiptDate: "2026-03-01",
      totalAmount: 50000,
      items: [{ name: "Aqua 600ml", price: 5000, quantity: 2 }],
    });
    expect(result.success).toBe(true);
  });

  test("accepts receipt with no items (manual total)", () => {
    const result = createReceiptSchema.safeParse({
      totalAmount: 100000,
      items: [],
    });
    expect(result.success).toBe(true);
  });

  test("rejects negative total amount", () => {
    const result = createReceiptSchema.safeParse({
      totalAmount: -1000,
      items: [],
    });
    expect(result.success).toBe(false);
  });

  test("rejects invalid date format", () => {
    const result = createReceiptSchema.safeParse({
      receiptDate: "01/03/2026",
      totalAmount: 50000,
      items: [],
    });
    expect(result.success).toBe(false);
  });
});

describe("createBudgetSchema", () => {
  test("accepts valid budget", () => {
    const result = createBudgetSchema.safeParse({
      categoryId: "123e4567-e89b-12d3-a456-426614174000",
      amount: 500000,
      month: 3,
      year: 2026,
    });
    expect(result.success).toBe(true);
  });

  test("rejects invalid month (0)", () => {
    const result = createBudgetSchema.safeParse({
      categoryId: "123e4567-e89b-12d3-a456-426614174000",
      amount: 500000,
      month: 0,
      year: 2026,
    });
    expect(result.success).toBe(false);
  });

  test("rejects zero amount", () => {
    const result = createBudgetSchema.safeParse({
      categoryId: "123e4567-e89b-12d3-a456-426614174000",
      amount: 0,
      month: 3,
      year: 2026,
    });
    expect(result.success).toBe(false);
  });
});
