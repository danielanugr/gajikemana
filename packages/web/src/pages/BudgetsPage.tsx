import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api.js";
import { API_ROUTES, formatCurrency } from "@gajikemana/shared";
import type { BudgetWithSpending } from "@gajikemana/shared";

export default function BudgetsPage() {
  const { t } = useTranslation();
  const [budgets, setBudgets] = useState<BudgetWithSpending[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<BudgetWithSpending[]>(API_ROUTES.BUDGETS.STATUS).then((result) => {
      if (result.success) setBudgets(result.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>{t("budget.title")}</h1>
      </div>

      {loading ? (
        <div className='flex h-32 items-center justify-center text-gray-400'>
          {t("common.loading")}
        </div>
      ) : budgets.length > 0 ? (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          {budgets.map((budget) => (
            <div key={budget.id} className='card p-5'>
              <div className='mb-3 flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <span className='text-2xl'>{budget.categoryIcon}</span>
                  <span className='font-semibold'>{budget.categoryName}</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    budget.alertLevel === "exceeded"
                      ? "text-red-600"
                      : budget.alertLevel === "warning"
                        ? "text-yellow-600"
                        : "text-gray-500"
                  }`}
                >
                  {budget.percentage}%
                </span>
              </div>
              <div className='mb-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700'>
                <div
                  className={`h-2 rounded-full transition-all ${
                    budget.alertLevel === "exceeded"
                      ? "bg-red-500"
                      : budget.alertLevel === "warning"
                        ? "bg-yellow-500"
                        : "bg-primary-500"
                  }`}
                  style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                />
              </div>
              <div className='flex justify-between text-sm text-gray-500 dark:text-gray-400'>
                <span>{formatCurrency(budget.spent)} dipakai</span>
                <span>{formatCurrency(Number(budget.amount))} budget</span>
              </div>
              {budget.alertLevel === "exceeded" && (
                <p className='mt-2 text-xs font-medium text-red-600'>
                  ⚠️ {t("budget.exceeded")}
                </p>
              )}
              {budget.alertLevel === "warning" && (
                <p className='mt-2 text-xs font-medium text-yellow-600'>
                  ⚠️ {t("budget.warning")}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className='flex h-32 items-center justify-center text-gray-400'>
          {t("budget.nobudgets")}
        </div>
      )}
    </div>
  );
}
