import { api } from "./client";
import type { Tag } from "@/types";

export const tagsApi = {
  list: () => api.get<Tag[]>("/tags").then((r) => r.data),
  get: (slug: string) => api.get<Tag>(`/tags/${slug}`).then((r) => r.data),
};

export const adminTagsApi = {
  list: () => api.get<Tag[]>("/admin/tags").then((r) => r.data),
  create: (data: Partial<Tag>) =>
    api.post<Tag>("/admin/tags", data).then((r) => r.data),
  update: (id: number, data: Partial<Tag>) =>
    api.put<Tag>(`/admin/tags/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete(`/admin/tags/${id}`).then((r) => r.data),
};
