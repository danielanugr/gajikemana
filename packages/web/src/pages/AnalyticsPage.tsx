import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api.js";
import { API_ROUTES, formatCurrency } from "@gajikemana/shared";
import type {
  AnalyticsTrend,
  CategoryBreakdown,
  MonthComparison,
} from "@gajikemana/shared";

export default function AnalyticsPage() {
  const { t } = useTranslation();
  const [breakdown, setBreakdown] = useState<CategoryBreakdown[]>([]);
  const [comparison, setComparison] = useState<MonthComparison | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<CategoryBreakdown[]>(API_ROUTES.ANALYTICS.BREAKDOWN),
      api.get<MonthComparison>(API_ROUTES.ANALYTICS.COMPARISON),
    ]).then(([breakdownResult, comparisonResult]) => {
      if (breakdownResult.success) setBreakdown(breakdownResult.data);
      if (comparisonResult.success) setComparison(comparisonResult.data);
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
      <h1 className='text-2xl font-bold'>{t("analytics.title")}</h1>

      {/* Month comparison */}
      {comparison && (
        <div className='card p-5'>
          <h2 className='mb-4 font-semibold'>{t("analytics.comparison")}</h2>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <p className='text-sm text-gray-500'>Bulan Ini</p>
              <p className='text-xl font-bold'>
                {formatCurrency(comparison.currentMonth.total)}
              </p>
            </div>
            <div>
              <p className='text-sm text-gray-500'>Bulan Lalu</p>
              <p className='text-xl font-bold'>
                {formatCurrency(comparison.previousMonth.total)}
              </p>
            </div>
          </div>
          <div className='mt-3'>
            <span
              className={`text-sm font-semibold ${
                comparison.changeAmount > 0 ? "text-red-600" : "text-green-600"
              }`}
            >
              {comparison.changeAmount > 0 ? "▲" : "▼"}{" "}
              {formatCurrency(Math.abs(comparison.changeAmount))} (
              {Math.abs(comparison.changePercentage)}%)
            </span>
          </div>
        </div>
      )}

      {/* Category breakdown */}
      <div className='card p-5'>
        <h2 className='mb-4 font-semibold'>{t("analytics.breakdown")}</h2>
        {breakdown.length > 0 ? (
          <div className='space-y-3'>
            {breakdown.map((cat) => (
              <div key={cat.categoryId}>
                <div className='mb-1 flex items-center justify-between text-sm'>
                  <span className='flex items-center gap-1.5 font-medium'>
                    <span>{cat.categoryIcon}</span>
                    {cat.categoryName}
                  </span>
                  <span className='text-gray-500'>
                    {formatCurrency(cat.totalAmount)} · {cat.percentage}%
                  </span>
                </div>
                <div className='h-1.5 rounded-full bg-gray-200 dark:bg-gray-700'>
                  <div
                    className='h-1.5 rounded-full'
                    style={{
                      width: `${cat.percentage}%`,
                      backgroundColor: cat.categoryColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className='text-sm text-gray-400'>{t("common.noData")}</p>
        )}
      </div>
    </div>
  );
}
