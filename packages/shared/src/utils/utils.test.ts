import { describe, expect, test } from "bun:test";
import {
  formatCurrency,
  getBudgetAlertLevel,
  calculateBudgetPercentage,
  calculateNextDate,
  toISODate,
  buildApiSuccess,
  buildApiError,
} from "../utils/index.js";

describe("formatCurrency", () => {
  test("formats IDR currency correctly", () => {
    const result = formatCurrency(1500000);
    expect(result).toContain("1.500.000");
  });

  test("formats zero", () => {
    const result = formatCurrency(0);
    expect(result).toContain("0");
  });
});

describe("getBudgetAlertLevel", () => {
  test("returns none for < 80%", () => {
    expect(getBudgetAlertLevel(79)).toBe("none");
    expect(getBudgetAlertLevel(0)).toBe("none");
  });

  test("returns warning for 80-99%", () => {
    expect(getBudgetAlertLevel(80)).toBe("warning");
    expect(getBudgetAlertLevel(99)).toBe("warning");
  });

  test("returns exceeded for >= 100%", () => {
    expect(getBudgetAlertLevel(100)).toBe("exceeded");
    expect(getBudgetAlertLevel(150)).toBe("exceeded");
  });
});

describe("calculateBudgetPercentage", () => {
  test("calculates percentage correctly", () => {
    expect(calculateBudgetPercentage(800000, 1000000)).toBe(80);
    expect(calculateBudgetPercentage(500000, 1000000)).toBe(50);
    expect(calculateBudgetPercentage(1100000, 1000000)).toBe(110);
  });

  test("returns 0 when budget is 0", () => {
    expect(calculateBudgetPercentage(1000, 0)).toBe(0);
  });
});

describe("calculateNextDate", () => {
  test("adds 1 day for daily frequency", () => {
    const base = new Date("2026-03-01");
    const next = calculateNextDate(base, "daily");
    expect(toISODate(next)).toBe("2026-03-02");
  });

  test("adds 7 days for weekly frequency", () => {
    const base = new Date("2026-03-01");
    const next = calculateNextDate(base, "weekly");
    expect(toISODate(next)).toBe("2026-03-08");
  });

  test("adds 1 month for monthly frequency", () => {
    const base = new Date("2026-03-01");
    const next = calculateNextDate(base, "monthly");
    expect(toISODate(next)).toBe("2026-04-01");
  });

  test("adds 1 year for yearly frequency", () => {
    const base = new Date("2026-03-01");
    const next = calculateNextDate(base, "yearly");
    expect(toISODate(next)).toBe("2027-03-01");
  });
});

describe("buildApiSuccess", () => {
  test("wraps data in success envelope", () => {
    const result = buildApiSuccess({ id: "123" });
    expect(result).toEqual({ success: true, data: { id: "123" } });
  });
});

describe("buildApiError", () => {
  test("creates error response without code", () => {
    const result = buildApiError("Something went wrong");
    expect(result).toEqual({ success: false, error: "Something went wrong" });
  });

  test("creates error response with code", () => {
    const result = buildApiError("Not found", "NOT_FOUND");
    expect(result).toEqual({
      success: false,
      error: "Not found",
      code: "NOT_FOUND",
    });
  });
});
