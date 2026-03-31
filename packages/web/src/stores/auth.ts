import { create } from "zustand";
import { persist } from "zustand/middleware";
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
    { name: "gajikemana-auth" },
  ),
);
