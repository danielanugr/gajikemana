import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../store/auth";
import { api } from "../../lib/api";
import { API_ROUTES } from "@gajikemana/shared";
import type { AuthResponse } from "@gajikemana/shared";

export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    const result = await api.post<AuthResponse>(API_ROUTES.AUTH.REGISTER, {
      email,
      password,
      displayName,
    });
    setLoading(false);

    if (!result.success) {
      const msg =
        result.error === "EMAIL_TAKEN"
          ? t("auth.emailTaken")
          : t("errors.generic");
      Alert.alert("Pendaftaran Gagal", msg);
      return;
    }

    setUser(result.data.user);
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className='flex-1 bg-gray-50 dark:bg-gray-950'
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps='handled'
      >
        <View className='flex-1 justify-center p-6'>
          <Text className='mb-2 text-center text-4xl font-bold text-primary-500'>
            Gajikemana
          </Text>
          <Text className='mb-10 text-center text-sm text-gray-500 dark:text-gray-400'>
            Daftar akun baru
          </Text>

          <View className='mb-4'>
            <Text className='mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300'>
              {t("auth.displayName")}
            </Text>
            <TextInput
              className='rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white'
              value={displayName}
              onChangeText={setDisplayName}
              placeholder='Nama Anda'
            />
          </View>

          <View className='mb-4'>
            <Text className='mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300'>
              {t("auth.email")}
            </Text>
            <TextInput
              className='rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white'
              value={email}
              onChangeText={setEmail}
              keyboardType='email-address'
              autoCapitalize='none'
              placeholder='email@contoh.com'
            />
          </View>

          <View className='mb-6'>
            <Text className='mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300'>
              {t("auth.password")}
            </Text>
            <TextInput
              className='rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white'
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder='Min. 8 karakter'
            />
          </View>

          <TouchableOpacity
            onPress={handleRegister}
            disabled={loading}
            className='rounded-xl bg-primary-500 py-4 items-center'
          >
            <Text className='text-base font-semibold text-white'>
              {loading ? t("common.loading") : t("auth.register")}
            </Text>
          </TouchableOpacity>

          <View className='mt-4 flex-row justify-center gap-1'>
            <Text className='text-sm text-gray-500'>
              {t("auth.haveAccount")}
            </Text>
            <Link
              href='/(auth)/login'
              className='text-sm font-medium text-primary-600'
            >
              {t("auth.loginHere")}
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
