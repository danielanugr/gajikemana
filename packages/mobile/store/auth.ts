import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { UserPublic } from "@gajikemana/shared";

interface AuthState {
  user: UserPublic | null;
  isAuthenticated: boolean;
  setUser: (user: UserPublic) => void;
  clearUser: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      setUser: (user) => set({ user, isAuthenticated: true }),
      clearUser: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: "gajikemana-auth",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
