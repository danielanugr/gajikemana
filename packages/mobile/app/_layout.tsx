import "../global.css";
import { Stack, Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "../store/auth";
import "../lib/i18n";

export default function RootLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <SafeAreaProvider>
      <StatusBar style='auto' />
      <Stack screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name='(tabs)' />
        ) : (
          <Stack.Screen name='(auth)' />
        )}
      </Stack>
    </SafeAreaProvider>
  );
}
