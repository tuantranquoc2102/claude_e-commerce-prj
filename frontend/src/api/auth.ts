import { api } from "./client";
import type { User } from "@/types";

export const authApi = {
  register: (data: { email: string; full_name: string; password: string }) =>
    api.post<{ access_token: string }>("/auth/register", data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<{ access_token: string }>("/auth/login", data).then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
};
