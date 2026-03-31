import { View, Text, ScrollView } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DashboardScreen() {
  const { t } = useTranslation();

  return (
    <SafeAreaView className='flex-1 bg-gray-50 dark:bg-gray-950'>
      <ScrollView className='flex-1 p-4'>
        <Text className='mb-4 text-2xl font-bold text-gray-900 dark:text-white'>
          {t("dashboard.title")}
        </Text>
        <Text className='text-gray-500 dark:text-gray-400'>
          {t("common.loading")}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
