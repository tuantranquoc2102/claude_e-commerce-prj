import { api } from "./client";
import type { AdminPage, PageDetail, PageMenuItem } from "@/types";

export const pagesApi = {
  menu: () => api.get<PageMenuItem[]>("/pages/menu").then((r) => r.data),
  get: (slug: string) =>
    api.get<PageDetail>(`/pages/${slug}`).then((r) => r.data),
};

export const adminPagesApi = {
  list: () => api.get<AdminPage[]>("/admin/pages").then((r) => r.data),
  create: (data: Partial<AdminPage>) =>
    api.post<AdminPage>("/admin/pages", data).then((r) => r.data),
  update: (id: number, data: Partial<AdminPage>) =>
    api.put<AdminPage>(`/admin/pages/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete(`/admin/pages/${id}`).then((r) => r.data),
};
