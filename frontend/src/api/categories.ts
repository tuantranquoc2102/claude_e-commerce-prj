import { api } from "./client";
import type { Category } from "@/types";

export const categoriesApi = {
  list: (params?: { parent_id?: number; top_level_only?: boolean }) =>
    api.get<Category[]>("/categories", { params }).then((r) => r.data),
  get: (slug: string) =>
    api.get<Category>(`/categories/${slug}`).then((r) => r.data),
};

export const adminCategoriesApi = {
  list: () => api.get<Category[]>("/admin/categories").then((r) => r.data),
  create: (data: Partial<Category>) =>
    api.post<Category>("/admin/categories", data).then((r) => r.data),
  update: (id: number, data: Partial<Category>) =>
    api.put<Category>(`/admin/categories/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete(`/admin/categories/${id}`).then((r) => r.data),
  uploadImage: (file: File, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    return api
      .post<{ url: string; filename: string; size: number }>(
        "/admin/upload-image",
        fd,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (e) => {
            if (onProgress && e.total)
              onProgress(Math.round((e.loaded / e.total) * 100));
          },
        },
      )
      .then((r) => r.data);
  },
};
