import { View, Text, TouchableOpacity, Alert } from "react-native";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";

export default function ScanScreen() {
  const { t } = useTranslation();

  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Camera permission is required to scan receipts.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // TODO: Phase 2 - Pass to OCR worker
      Alert.alert("Receipt captured!", "OCR processing coming in Phase 2.");
    }
  };

  const handleGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      // TODO: Phase 2 - Pass to OCR worker
      Alert.alert("Image selected!", "OCR processing coming in Phase 2.");
    }
  };

  return (
    <SafeAreaView className='flex-1 bg-gray-50 dark:bg-gray-950'>
      <View className='flex-1 items-center justify-center p-6 gap-4'>
        <Text className='mb-2 text-2xl font-bold text-gray-900 dark:text-white'>
          {t("receipt.scan")}
        </Text>
        <Text className='mb-8 text-center text-gray-500 dark:text-gray-400'>
          Foto struk belanja Anda untuk mencatat pengeluaran secara otomatis
        </Text>

        <TouchableOpacity
          onPress={handleCamera}
          className='w-full rounded-xl bg-primary-500 py-4 items-center'
        >
          <Text className='text-base font-semibold text-white'>
            📷 Buka Kamera
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleGallery}
          className='w-full rounded-xl border border-gray-300 bg-white py-4 items-center dark:border-gray-700 dark:bg-gray-900'
        >
          <Text className='text-base font-semibold text-gray-700 dark:text-gray-200'>
            🖼️ Pilih dari Galeri
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
