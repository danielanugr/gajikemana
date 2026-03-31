import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

export default function ReceiptsScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className='flex-1 bg-gray-50 dark:bg-gray-950'>
      <View className='flex-1 p-4'>
        <Text className='text-2xl font-bold text-gray-900 dark:text-white'>
          {t("nav.receipts")}
        </Text>
        <Text className='mt-4 text-gray-400'>{t("receipt.noReceipts")}</Text>
      </View>
    </SafeAreaView>
  );
}
