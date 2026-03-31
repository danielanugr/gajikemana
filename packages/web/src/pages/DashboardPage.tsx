import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api.js";
import { API_ROUTES, formatCurrency } from "@gajikemana/shared";
import type { DashboardSummary } from "@gajikemana/shared";

function StatCard({ label, amount }: { label: string; amount: number }) {
  return (
    <div className='card p-5'>
      <p className='text-sm font-medium text-gray-500 dark:text-gray-400'>
        {label}
      </p>
      <p className='mt-1 text-2xl font-bold text-gray-900 dark:text-white'>
        {formatCurrency(amount)}
      </p>
    </div>
  );
}

function BudgetBar({
  label,
  percentage,
  alertLevel,
  icon,
}: {
  label: string;
  percentage: number;
  alertLevel: string;
  icon: string;
}) {
  const barColor =
    alertLevel === "exceeded"
      ? "bg-red-500"
      : alertLevel === "warning"
        ? "bg-yellow-500"
        : "bg-primary-500";

  return (
    <div>
      <div className='mb-1 flex items-center justify-between text-sm'>
        <span className='flex items-center gap-1.5 font-medium'>
          <span>{icon}</span>
          {label}
        </span>
        <span
          className={
            alertLevel === "exceeded"
              ? "text-red-600"
              : alertLevel === "warning"
                ? "text-yellow-600"
                : "text-gray-600 dark:text-gray-400"
          }
        >
          {percentage}%
        </span>
      </div>
      <div className='h-2 rounded-full bg-gray-200 dark:bg-gray-700'>
        <div
          className={`h-2 rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<DashboardSummary>(API_ROUTES.DASHBOARD.SUMMARY).then((result) => {
      if (result.success) setSummary(result.data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className='flex h-64 items-center justify-center text-gray-400'>
        {t("common.loading")}
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <h1 className='text-2xl font-bold'>{t("dashboard.title")}</h1>

      {/* Stats */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <StatCard
          label={t("dashboard.today")}
          amount={summary?.todayTotal ?? 0}
        />
        <StatCard
          label={t("dashboard.thisWeek")}
          amount={summary?.weekTotal ?? 0}
        />
        <StatCard
          label={t("dashboard.thisMonth")}
          amount={summary?.monthTotal ?? 0}
        />
      </div>

      <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
        {/* Budget Status */}
        <div className='card p-5'>
          <h2 className='mb-4 font-semibold'>{t("dashboard.budgetStatus")}</h2>
          {summary?.budgetStatus && summary.budgetStatus.length > 0 ? (
            <div className='space-y-4'>
              {summary.budgetStatus.map((b) => (
                <BudgetBar
                  key={b.id}
                  label={(b as any).categoryName ?? ""}
                  percentage={(b as any).percentage ?? 0}
                  alertLevel={(b as any).alertLevel ?? "none"}
                  icon={(b as any).categoryIcon ?? ""}
                />
              ))}
            </div>
          ) : (
            <p className='text-sm text-gray-400'>{t("budget.nobudgets")}</p>
          )}
        </div>

        {/* Top Stores */}
        <div className='card p-5'>
          <h2 className='mb-4 font-semibold'>{t("dashboard.topStores")}</h2>
          {summary?.topStores && summary.topStores.length > 0 ? (
            <div className='space-y-3'>
              {summary.topStores.map((store, i) => (
                <div
                  key={i}
                  className='flex items-center justify-between text-sm'
                >
                  <span className='font-medium'>{store.storeName}</span>
                  <span className='text-gray-500 dark:text-gray-400'>
                    {formatCurrency(store.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className='text-sm text-gray-400'>{t("dashboard.noReceipts")}</p>
          )}
        </div>
      </div>

      {/* Recent Receipts */}
      <div className='card p-5'>
        <h2 className='mb-4 font-semibold'>{t("dashboard.recentReceipts")}</h2>
        {summary?.recentReceipts && summary.recentReceipts.length > 0 ? (
          <div className='divide-y divide-gray-100 dark:divide-gray-800'>
            {summary.recentReceipts.map((receipt) => (
              <div
                key={receipt.id}
                className='flex items-center justify-between py-3'
              >
                <div>
                  <p className='font-medium'>{receipt.storeName ?? "—"}</p>
                  <p className='text-xs text-gray-400'>
                    {receipt.receiptDate ?? "—"}
                  </p>
                </div>
                <span className='font-semibold'>
                  {formatCurrency(Number(receipt.totalAmount))}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className='text-sm text-gray-400'>{t("dashboard.noReceipts")}</p>
        )}
      </div>
    </div>
  );
}
