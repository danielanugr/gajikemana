import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api.js";
import { API_ROUTES, formatCurrency, formatDate } from "@gajikemana/shared";
import type { PaginatedData, ReceiptWithItems } from "@gajikemana/shared";

export default function ReceiptsPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<PaginatedData<ReceiptWithItems> | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchReceipts = (searchTerm = "") => {
    setLoading(true);
    const query = searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : "";
    api
      .get<
        PaginatedData<ReceiptWithItems>
      >(`${API_ROUTES.RECEIPTS.LIST}${query}`)
      .then((result) => {
        if (result.success) setData(result.data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReceipts();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReceipts(search);
  };

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>{t("nav.receipts")}</h1>
      </div>

      {/* Search */}
      <form onSubmit={handleSearchSubmit} className='flex gap-2'>
        <input
          type='text'
          className='input max-w-sm'
          placeholder={t("common.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type='submit' className='btn-secondary'>
          {t("common.search")}
        </button>
      </form>

      {/* Receipt list */}
      {loading ? (
        <div className='flex h-32 items-center justify-center text-gray-400'>
          {t("common.loading")}
        </div>
      ) : data && data.items.length > 0 ? (
        <div className='card divide-y divide-gray-100 dark:divide-gray-800'>
          {data.items.map((receipt) => (
            <div
              key={receipt.id}
              className='flex items-center justify-between p-4'
            >
              <div>
                <p className='font-medium'>{receipt.storeName ?? "—"}</p>
                <p className='text-xs text-gray-400'>
                  {receipt.receiptDate ? formatDate(receipt.receiptDate) : "—"}
                </p>
              </div>
              <div className='text-right'>
                <p className='font-semibold'>
                  {formatCurrency(Number(receipt.totalAmount))}
                </p>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    receipt.status === "confirmed"
                      ? "bg-green-100 text-green-700"
                      : receipt.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {receipt.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className='flex h-32 items-center justify-center text-gray-400'>
          {t("receipt.noReceipts")}
        </div>
      )}
    </div>
  );
}
