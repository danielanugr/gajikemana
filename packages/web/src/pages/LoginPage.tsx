import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/auth.js";
import { api } from "../lib/api.js";
import { API_ROUTES } from "@gajikemana/shared";
import type { AuthResponse } from "@gajikemana/shared";

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await api.post<AuthResponse>(API_ROUTES.AUTH.LOGIN, {
      email,
      password,
    });

    setLoading(false);

    if (!result.success) {
      setError(
        result.error === "INVALID_CREDENTIALS"
          ? t("auth.invalidCredentials")
          : t("errors.generic"),
      );
      return;
    }

    setUser(result.data.user);
    navigate("/dashboard");
  };

  return (
    <div className='flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950'>
      <div className='w-full max-w-md'>
        <div className='mb-8 text-center'>
          <h1 className='text-3xl font-bold text-primary-600'>Gajikemana</h1>
          <p className='mt-2 text-sm text-gray-500 dark:text-gray-400'>
            Smart Receipt & Budget Tracker
          </p>
        </div>

        <div className='card p-8'>
          <h2 className='mb-6 text-xl font-semibold'>{t("auth.login")}</h2>

          {error && (
            <div className='mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-400'>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300'>
                {t("auth.email")}
              </label>
              <input
                type='email'
                className='input'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete='email'
              />
            </div>

            <div>
              <label className='mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300'>
                {t("auth.password")}
              </label>
              <input
                type='password'
                className='input'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete='current-password'
              />
            </div>

            <button
              type='submit'
              disabled={loading}
              className='btn-primary w-full'
            >
              {loading ? t("common.loading") : t("auth.login")}
            </button>
          </form>

          <p className='mt-4 text-center text-sm text-gray-500 dark:text-gray-400'>
            {t("auth.noAccount")}{" "}
            <Link
              to='/register'
              className='font-medium text-primary-600 hover:underline'
            >
              {t("auth.registerHere")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
