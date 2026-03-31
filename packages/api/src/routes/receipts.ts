import { Elysia, t } from "elysia";
import { db } from "../db/index.js";
import { receipts, items, categories } from "../db/schema.js";
import { eq, and, desc, gte, lte, like, sql, count } from "drizzle-orm";
import {
  buildApiSuccess,
  buildApiError,
  createReceiptSchema,
  updateReceiptSchema,
  receiptFiltersSchema,
} from "@gajikemana/shared";
import { authMiddleware } from "../middleware/auth.js";

export const receiptRoutes = new Elysia({ prefix: "/receipts" })
  .use(authMiddleware)
  .get(
    "/",
    async ({ userId, query }) => {
      const filters = receiptFiltersSchema.parse({
        ...query,
        page: query.page ? Number(query.page) : 1,
        limit: query.limit ? Number(query.limit) : 20,
        minAmount: query.minAmount ? Number(query.minAmount) : undefined,
        maxAmount: query.maxAmount ? Number(query.maxAmount) : undefined,
      });

      const conditions = [eq(receipts.userId, userId)];

      if (filters.startDate) {
        conditions.push(gte(receipts.receiptDate, filters.startDate));
      }
      if (filters.endDate) {
        conditions.push(lte(receipts.receiptDate, filters.endDate));
      }
      if (filters.status) {
        conditions.push(eq(receipts.status, filters.status));
      }
      if (filters.search) {
        conditions.push(like(receipts.storeName, `%${filters.search}%`));
      }

      const offset = (filters.page - 1) * filters.limit;

      const [totalResult, receiptList] = await Promise.all([
        db
          .select({ count: count() })
          .from(receipts)
          .where(and(...conditions)),
        db
          .select()
          .from(receipts)
          .where(and(...conditions))
          .orderBy(desc(receipts.receiptDate), desc(receipts.createdAt))
          .limit(filters.limit)
          .offset(offset),
      ]);

      const total = totalResult[0]?.count ?? 0;

      return buildApiSuccess({
        items: receiptList,
        total,
        page: filters.page,
        limit: filters.limit,
        hasMore: offset + receiptList.length < total,
      });
    },
    {
      query: t.Object({
        categoryId: t.Optional(t.String()),
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
        minAmount: t.Optional(t.String()),
        maxAmount: t.Optional(t.String()),
        status: t.Optional(t.String()),
        search: t.Optional(t.String()),
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
    },
  )
  .get(
    "/summary",
    async ({ userId, query }) => {
      const period = (query.period as "daily" | "weekly") ?? "daily";

      const now = new Date();
      const startDate =
        period === "weekly"
          ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          : new Date(now.setHours(0, 0, 0, 0));

      const startDateStr = startDate.toISOString().split("T")[0] as string;

      const result = await db
        .select({ total: sql<number>`SUM(${receipts.totalAmount})` })
        .from(receipts)
        .where(
          and(
            eq(receipts.userId, userId),
            eq(receipts.status, "confirmed"),
            gte(receipts.receiptDate, startDateStr),
          ),
        );

      return buildApiSuccess({
        period,
        total: result[0]?.total ?? 0,
        startDate: startDateStr,
      });
    },
    {
      query: t.Object({ period: t.Optional(t.String()) }),
    },
  )
  .get(
    "/:id",
    async ({ params, userId, set }) => {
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
        .where(eq(items.receiptId, receipt.id));

      return buildApiSuccess({ ...receipt, items: receiptItems });
    },
    { params: t.Object({ id: t.String() }) },
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const parsed = createReceiptSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
          "VALIDATION_ERROR",
        );
      }

      const {
        localImagePath,
        ocrRawText,
        storeName,
        receiptDate,
        totalAmount,
        items: receiptItems,
      } = parsed.data;

      const [receipt] = await db
        .insert(receipts)
        .values({
          userId,
          localImagePath: localImagePath ?? null,
          ocrRawText: ocrRawText ?? null,
          storeName: storeName ?? null,
          receiptDate: receiptDate ?? null,
          totalAmount: String(totalAmount),
          status: "confirmed",
        })
        .returning();

      if (!receipt) {
        set.status = 500;
        return buildApiError("Failed to create receipt", "INTERNAL_ERROR");
      }

      if (receiptItems.length > 0) {
        await db.insert(items).values(
          receiptItems.map((item) => ({
            receiptId: receipt.id,
            name: item.name,
            price: String(item.price),
            quantity: item.quantity,
            categoryId: item.categoryId ?? null,
          })),
        );
      }

      const savedItems = await db
        .select()
        .from(items)
        .where(eq(items.receiptId, receipt.id));

      set.status = 201;
      return buildApiSuccess({ ...receipt, items: savedItems });
    },
    {
      body: t.Object({
        localImagePath: t.Optional(t.String()),
        ocrRawText: t.Optional(t.String()),
        storeName: t.Optional(t.String()),
        receiptDate: t.Optional(t.String()),
        totalAmount: t.Number(),
        items: t.Array(
          t.Object({
            name: t.String(),
            price: t.Number(),
            quantity: t.Number(),
            categoryId: t.Optional(t.String()),
          }),
        ),
      }),
    },
  )
  .patch(
    "/:id",
    async ({ params, body, userId, set }) => {
      const parsed = updateReceiptSchema.safeParse(body);
      if (!parsed.success) {
        set.status = 400;
        return buildApiError(
          parsed.error.errors[0]?.message ?? "Validation error",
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

      const updateData: Record<string, unknown> = {
        updatedAt: new Date(),
      };
      if (parsed.data.storeName !== undefined)
        updateData["storeName"] = parsed.data.storeName;
      if (parsed.data.receiptDate !== undefined)
        updateData["receiptDate"] = parsed.data.receiptDate;
      if (parsed.data.totalAmount !== undefined)
        updateData["totalAmount"] = String(parsed.data.totalAmount);
      if (parsed.data.status !== undefined)
        updateData["status"] = parsed.data.status;

      const [updated] = await db
        .update(receipts)
        .set(updateData)
        .where(and(eq(receipts.id, params.id), eq(receipts.userId, userId)))
        .returning();

      return buildApiSuccess(updated);
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        storeName: t.Optional(t.String()),
        receiptDate: t.Optional(t.String()),
        totalAmount: t.Optional(t.Number()),
        status: t.Optional(t.String()),
      }),
    },
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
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

      return buildApiSuccess({ deleted: true });
    },
    { params: t.Object({ id: t.String() }) },
  );
