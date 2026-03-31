import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../stores/auth.js";
import { api } from "../../lib/api.js";
import { API_ROUTES } from "@gajikemana/shared";

const navItems = [
  { to: "/dashboard", label: "nav.dashboard", icon: "📊" },
  { to: "/receipts", label: "nav.receipts", icon: "🧾" },
  { to: "/budgets", label: "nav.budgets", icon: "💰" },
  { to: "/analytics", label: "nav.analytics", icon: "📈" },
  { to: "/settings", label: "nav.settings", icon: "⚙️" },
] as const;

export default function AppLayout() {
  const { t } = useTranslation();
  const clearUser = useAuthStore((s) => s.clearUser);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await api.post(API_ROUTES.AUTH.LOGOUT, {});
    clearUser();
    navigate("/login");
  };

  return (
    <div className='flex min-h-screen'>
      {/* Sidebar */}
      <aside className='hidden w-64 flex-shrink-0 border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 md:flex md:flex-col'>
        <div className='flex h-16 items-center border-b border-gray-200 px-6 dark:border-gray-800'>
          <span className='text-xl font-bold text-primary-600'>Gajikemana</span>
        </div>
        <nav className='flex flex-1 flex-col gap-1 p-4'>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{t(item.label)}</span>
            </NavLink>
          ))}
        </nav>
        <div className='border-t border-gray-200 p-4 dark:border-gray-800'>
          <button
            onClick={handleLogout}
            className='flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          >
            <span>🚪</span>
            <span>{t("nav.logout")}</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className='flex flex-1 flex-col overflow-hidden'>
        <main className='flex-1 overflow-auto p-6'>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
