import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  avatar: string;
}

interface AuthState {
  user: AuthUser | null;
  guestName: string;
  showAuthModal: boolean;
  authMode: "LOGIN" | "REGISTER";

  // Actions
  login: (user: AuthUser) => void;
  logout: () => void;
  setGuestName: (name: string) => void;
  openAuthModal: (mode?: "LOGIN" | "REGISTER") => void;
  closeAuthModal: () => void;
  getEffectivePlayerName: () => string;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      guestName: "Người chơi mới",
      showAuthModal: false,
      authMode: "LOGIN",

      login: (user) => set({ user, guestName: user.username, showAuthModal: false }),

      logout: () => set({ user: null }),

      setGuestName: (name) => set({ guestName: name.trim() || "Người chơi mới" }),

      openAuthModal: (mode = "LOGIN") => set({ showAuthModal: true, authMode: mode }),

      closeAuthModal: () => set({ showAuthModal: false }),

      getEffectivePlayerName: () => {
        const state = get();
        if (state.user) return state.user.username;
        return state.guestName || "Người chơi mới";
      },
    }),
    {
      name: "olympia-auth-storage-v1",
      partialize: (state) => ({
        user: state.user,
        guestName: state.guestName,
      }),
    }
  )
);

