import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { extractUserIdFromToken, isTokenExpired } from '../../lib/jwt';
import type { User } from '../../types/domain';

interface AuthState {
  token: string | null;
  user: User | null;
  username: string | null;
  userId: string | null;
  setSession: (params: { token: string; username?: string; user?: User | null }) => void;
  setUser: (user: User) => void;
  setUserId: (userId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      username: null,
      userId: null,
      setSession: ({ token, username, user }) => {
        const decodedId = user?.id ?? extractUserIdFromToken(token);
        set((state) => ({
          token,
          user: user ?? state.user,
          username: user?.username ?? username ?? state.username,
          userId: decodedId ?? state.userId,
        }));
      },
      setUser: (user) =>
        set({
          user,
          username: user.username,
          userId: user.id,
        }),
      setUserId: (userId) => set({ userId }),
      logout: () =>
        set({
          token: null,
          user: null,
          username: null,
          userId: null,
        }),
    }),
    {
      name: 'taskflow-auth',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.token && isTokenExpired(state.token)) {
          state.logout();
        }
      },
    },
  ),
);
