import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/auth.js";
import { api } from "../lib/api.js";
import { API_ROUTES } from "@gajikemana/shared";
import i18n from "../lib/i18n.js";
import type { UserPublic } from "@gajikemana/shared";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { user, setUser } = useAuthStore();

  const [language, setLanguage] = useState<"id" | "en">(
    user?.preferredLanguage ?? "id",
  );
  const [theme, setTheme] = useState<"light" | "dark" | "system">(
    user?.themePreference ?? "system",
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const result = await api.patch<UserPublic>(API_ROUTES.USERS.SETTINGS, {
      preferredLanguage: language,
      themePreference: theme,
    });

    if (result.success) {
      setUser(result.data);
      i18n.changeLanguage(language);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  };

  return (
    <div className='max-w-lg space-y-6'>
      <h1 className='text-2xl font-bold'>{t("settings.title")}</h1>

      <div className='card p-5 space-y-5'>
        {/* Language */}
        <div>
          <label className='mb-2 block text-sm font-medium'>
            {t("settings.language")}
          </label>
          <select
            className='input'
            value={language}
            onChange={(e) => setLanguage(e.target.value as "id" | "en")}
          >
            <option value='id'>Bahasa Indonesia</option>
            <option value='en'>English</option>
          </select>
        </div>

        {/* Theme */}
        <div>
          <label className='mb-2 block text-sm font-medium'>
            {t("settings.theme")}
          </label>
          <div className='flex gap-3'>
            {(["light", "dark", "system"] as const).map((t_) => (
              <button
                key={t_}
                onClick={() => setTheme(t_)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  theme === t_
                    ? "border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400"
                    : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                }`}
              >
                {t(`settings.theme${t_.charAt(0).toUpperCase()}${t_.slice(1)}`)}
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleSave} disabled={saving} className='btn-primary'>
          {saved
            ? "✓ Tersimpan"
            : saving
              ? t("common.loading")
              : t("settings.save")}
        </button>
      </div>

      {/* User info */}
      {user && (
        <div className='card p-5'>
          <h2 className='mb-3 font-semibold'>Akun</h2>
          <div className='space-y-2 text-sm text-gray-600 dark:text-gray-400'>
            <p>
              <span className='font-medium text-gray-900 dark:text-white'>
                {user.displayName}
              </span>
            </p>
            <p>{user.email}</p>
          </div>
        </div>
      )}
    </div>
  );
}
