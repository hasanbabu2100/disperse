import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Portal } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  portal: Portal | null;
  setAuth: (user: User, token: string, refresh: string) => void;
  setToken: (token: string, refresh: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      portal: null,

      setAuth: (user, token, refresh) =>
        set({
          user,
          token,
          refreshToken: refresh,
          isAuthenticated: true,
          portal: user.portal,
        }),

      setToken: (token, refresh) =>
        set({ token, refreshToken: refresh }),

      logout: () =>
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          portal: null,
        }),

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
    }),
    {
      name: 'brits-auth',
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        user: state.user,
        portal: state.portal,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
