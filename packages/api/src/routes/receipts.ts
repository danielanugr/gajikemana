import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { receipts, items } from "../db/schema.js";
import { eq, and, gte, lte, ilike, sql, desc, count } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  createReceiptSchema,
  updateReceiptSchema,
  toISODate,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const receiptRoutes = new Elysia({ prefix: "/receipts" })
  .use(authMiddleware)

  // GET /api/v1/receipts?page=1&limit=20&status=&startDate=&endDate=&search=
  .get(
    "/",
    async ({ userId, query }) => {
      const { page, limit, status, startDate, endDate, search } = query;
      const offset = (page - 1) * limit;

      const conditions = [eq(receipts.userId, userId)];
      if (status) conditions.push(eq(receipts.status, status));
      if (startDate) conditions.push(gte(receipts.receiptDate, startDate));
      if (endDate) conditions.push(lte(receipts.receiptDate, endDate));
      if (search) conditions.push(ilike(receipts.storeName, `%${search}%`));

      const where = and(...conditions);

      const [totalResult, rows] = await Promise.all([
        db.select({ total: count() }).from(receipts).where(where),
        db
          .select()
          .from(receipts)
          .where(where)
          .orderBy(desc(receipts.receiptDate), desc(receipts.createdAt))
          .limit(limit)
          .offset(offset),
      ]);

      const total = totalResult[0]?.total ?? 0;
      const totalPages = Math.ceil(total / limit);

      return buildApiSuccess({
        data: rows,
        meta: { total, page, limit, totalPages },
      });
    },
    {
      query: t.Object({
        page: t.Numeric({ default: 1, minimum: 1 }),
        limit: t.Numeric({ default: 20, minimum: 1, maximum: 100 }),
        status: t.Optional(
          t.Union([
            t.Literal("pending"),
            t.Literal("confirmed"),
            t.Literal("rejected"),
          ]),
        ),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        search: t.Optional(t.String()),
      }),
    },
  )

  // GET /api/v1/receipts/summary?period=daily|weekly|monthly
  // Returns aggregate spending totals for the given period (confirmed receipts only)
  .get(
    "/summary",
    async ({ userId, query }) => {
      const { period } = query;
      const now = new Date();

      let startDate: Date;
      if (period === "daily") {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (period === "weekly") {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
      } else {
        // monthly — first day of current month
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      const startDateStr = toISODate(startDate);
      const endDateStr = toISODate(now);

      const [result] = await db
        .select({
          totalAmount: sql<string>`coalesce(sum(${receipts.totalAmount}::numeric), 0)`,
          receiptCount: sql<number>`cast(count(${receipts.id}) as int)`,
        })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, startDateStr),
            lte(receipts.receiptDate, endDateStr),
          ),
        );

      return buildApiSuccess({
        period,
        totalAmount: parseFloat(result?.totalAmount ?? "0"),
        receiptCount: result?.receiptCount ?? 0,
        startDate: startDateStr,
        endDate: endDateStr,
      });
    },
    {
      query: t.Object({
        period: t.Union([
          t.Literal("daily"),
          t.Literal("weekly"),
          t.Literal("monthly"),
        ]),
      }),
    },
  )

  // GET /api/v1/receipts/:id
  .get("/:id", async ({ params, userId, set }) => {
    const [receipt] = await db
      .select()
      .from(receipts)
      .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)))
      .limit(1);

    if (!receipt) {
      set.status = 404;
      return buildApiError("Receipt not found", "NOT_FOUND");
    }

    const receiptItems = await db
      .select()
      .from(items)
      .where(eq(items.receiptId, receipt.id))
      .orderBy(items.createdAt);

    return buildApiSuccess({ ...receipt, items: receiptItems });
  })

  // POST /api/v1/receipts
  .post("/", async ({ body, userId, set }) => {
    const parsed = createReceiptSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
        "VALIDATION_ERROR",
      );
    }

    const { items: itemsData, ...receiptData } = parsed.data;

    const [newReceipt] = await db
      .insert(receipts)
      .values({
        userId,
        localImagePath: receiptData.localImagePath ?? null,
        ocrRawText: receiptData.ocrRawText ?? null,
        storeName: receiptData.storeName ?? null,
        receiptDate: receiptData.receiptDate ?? null,
        totalAmount: String(receiptData.totalAmount),
        status: "pending",
      })
      .returning();

    if (!newReceipt) {
      set.status = 500;
      return buildApiError("Failed to create receipt", "INTERNAL_ERROR");
    }

    const savedItems =
      itemsData.length > 0
        ? await db
            .insert(items)
            .values(
              itemsData.map((item) => ({
                receiptId: newReceipt.id,
                name: item.name,
                price: String(item.price),
                quantity: item.quantity,
                categoryId: item.categoryId ?? null,
              })),
            )
            .returning()
        : [];

    set.status = 201;
    set.headers["Location"] = `/api/v1/receipts/${newReceipt.id}`;
    return buildApiSuccess({ ...newReceipt, items: savedItems });
  })

  // PATCH /api/v1/receipts/:id
  .patch("/:id", async ({ params, body, userId, set }) => {
    const parsed = updateReceiptSchema.safeParse(body);
    if (!parsed.success) {
      set.status = 422;
      return buildApiError(
        parsed.error.issues[0]?.message ?? "Validation failed",
        "VALIDATION_ERROR",
      );
    }

    const [existing] = await db
      .select({ id: receipts.id })
      .from(receipts)
      .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)))
      .limit(1);

    if (!existing) {
      set.status = 404;
      return buildApiError("Receipt not found", "NOT_FOUND");
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: sql`now()`,
    };
    if (parsed.data.storeName !== undefined)
      updateFields["storeName"] = parsed.data.storeName;
    if (parsed.data.receiptDate !== undefined)
      updateFields["receiptDate"] = parsed.data.receiptDate;
    if (parsed.data.totalAmount !== undefined)
      updateFields["totalAmount"] = String(parsed.data.totalAmount);
    if (parsed.data.status !== undefined)
      updateFields["status"] = parsed.data.status;

    const [updated] = await db
      .update(receipts)
      .set(updateFields)
      .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)))
      .returning();

    return buildApiSuccess(updated);
  })

  // DELETE /api/v1/receipts/:id
  .delete("/:id", async ({ params, userId, set }) => {
    const [existing] = await db
      .select({ id: receipts.id })
      .from(receipts)
      .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)))
      .limit(1);

    if (!existing) {
      set.status = 404;
      return buildApiError("Receipt not found", "NOT_FOUND");
    }

    await db
      .delete(receipts)
      .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)));

    set.status = 204;
    return;
  });
