import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";
import { authApi } from "@/api/auth";

interface AuthState {
  token: string | null;
  user: User | null;
  loading: boolean;
  loadUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    full_name: string,
    password: string,
  ) => Promise<void>;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      token: localStorage.getItem("token"),
      user: null,
      loading: false,
      loadUser: async () => {
        if (!get().token) return;
        set({ loading: true });
        try {
          const user = await authApi.me();
          set({ user, loading: false });
        } catch {
          set({ token: null, user: null, loading: false });
          localStorage.removeItem("token");
        }
      },
      login: async (email, password) => {
        const { access_token } = await authApi.login({ email, password });
        localStorage.setItem("token", access_token);
        set({ token: access_token });
        const user = await authApi.me();
        set({ user });
      },
      register: async (email, full_name, password) => {
        const { access_token } = await authApi.register({
          email,
          full_name,
          password,
        });
        localStorage.setItem("token", access_token);
        set({ token: access_token });
        const user = await authApi.me();
        set({ user });
      },
      logout: () => {
        localStorage.removeItem("token");
        set({ token: null, user: null });
      },
    }),
    { name: "auth", partialize: (s) => ({ token: s.token }) },
  ),
);
