import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_SERIALIZED_AVATAR } from "@/features/rooms/components/AvatarDisplay";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  avatar: string;
}

interface AuthState {
  user: AuthUser | null;
  guestName: string;
  guestAvatar: string;
  showAuthModal: boolean;
  authMode: "LOGIN" | "REGISTER";

  // Actions
  login: (user: AuthUser) => void;
  logout: () => void;
  setGuestName: (name: string) => void;
  setGuestAvatar: (avatar: string) => void;
  updateAvatar: (avatar: string) => void;
  openAuthModal: (mode?: "LOGIN" | "REGISTER") => void;
  closeAuthModal: () => void;
  getEffectivePlayerName: () => string;
  getEffectivePlayerAvatar: () => string;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      guestName: "Người chơi mới",
      guestAvatar: DEFAULT_SERIALIZED_AVATAR,
      showAuthModal: false,
      authMode: "LOGIN",

      login: (user) =>
        set({
          user,
          guestName: user.username,
          guestAvatar: user.avatar || DEFAULT_SERIALIZED_AVATAR,
          showAuthModal: false,
        }),

      logout: () => set({ user: null }),

      setGuestName: (name) => set({ guestName: name.trim() || "Người chơi mới" }),

      setGuestAvatar: (avatar) => set({ guestAvatar: avatar }),

      updateAvatar: (avatar) => {
        const trimmed = avatar.trim();
        if (!trimmed) return;
        set((state) => ({
          user: state.user ? { ...state.user, avatar: trimmed } : null,
          guestAvatar: trimmed,
        }));
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("olympia_custom_avatar", trimmed);
          } catch {}
        }
      },

      openAuthModal: (mode = "LOGIN") => set({ showAuthModal: true, authMode: mode }),

      closeAuthModal: () => set({ showAuthModal: false }),

      getEffectivePlayerName: () => {
        const state = get();
        if (state.user) return state.user.username;
        return state.guestName || "Người chơi mới";
      },

      getEffectivePlayerAvatar: () => {
        const state = get();
        if (state.user?.avatar) return state.user.avatar;
        if (state.guestAvatar) return state.guestAvatar;
        if (typeof window !== "undefined") {
          const stored = localStorage.getItem("olympia_custom_avatar");
          if (stored) return stored;
        }
        return DEFAULT_SERIALIZED_AVATAR;
      },
    }),
    {
      name: "olympia-auth-storage-v1",
      partialize: (state) => ({
        user: state.user,
        guestName: state.guestName,
        guestAvatar: state.guestAvatar,
      }),
    }
  )
);

