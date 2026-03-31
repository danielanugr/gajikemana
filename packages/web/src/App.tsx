import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./stores/auth.js";
import { useTheme } from "./hooks/useTheme.js";
import LoginPage from "./pages/LoginPage.js";
import RegisterPage from "./pages/RegisterPage.js";
import DashboardPage from "./pages/DashboardPage.js";
import ReceiptsPage from "./pages/ReceiptsPage.js";
import BudgetsPage from "./pages/BudgetsPage.js";
import AnalyticsPage from "./pages/AnalyticsPage.js";
import SettingsPage from "./pages/SettingsPage.js";
import AppLayout from "./components/layout/AppLayout.js";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to='/login' replace />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? (
    <Navigate to='/dashboard' replace />
  ) : (
    <>{children}</>
  );
}

export default function App() {
  useTheme();

  return (
    <Routes>
      <Route
        path='/login'
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path='/register'
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />
      <Route
        path='/'
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to='/dashboard' replace />} />
        <Route path='dashboard' element={<DashboardPage />} />
        <Route path='receipts' element={<ReceiptsPage />} />
        <Route path='budgets' element={<BudgetsPage />} />
        <Route path='analytics' element={<AnalyticsPage />} />
        <Route path='settings' element={<SettingsPage />} />
      </Route>
      <Route path='*' element={<Navigate to='/dashboard' replace />} />
    </Routes>
  );
}
