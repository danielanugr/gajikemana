import { View, Text, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../store/auth";

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { user, clearUser } = useAuthStore();

  const handleLogout = () => {
    Alert.alert("Keluar", "Apakah Anda yakin ingin keluar?", [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("nav.logout"),
        style: "destructive",
        onPress: () => clearUser(),
      },
    ]);
  };

  return (
    <SafeAreaView className='flex-1 bg-gray-50 dark:bg-gray-950'>
      <View className='flex-1 p-4'>
        <Text className='mb-4 text-2xl font-bold text-gray-900 dark:text-white'>
          {t("settings.title")}
        </Text>

        {user && (
          <View className='mb-6 rounded-xl bg-white p-4 shadow-sm dark:bg-gray-900'>
            <Text className='font-semibold text-gray-900 dark:text-white'>
              {user.displayName}
            </Text>
            <Text className='text-sm text-gray-500'>{user.email}</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleLogout}
          className='rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950'
        >
          <Text className='text-center font-semibold text-red-600 dark:text-red-400'>
            🚪 {t("nav.logout")}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
