import { api } from "./client";
import type { FAQCategory, FAQCategoryWithItems, FAQItem } from "@/types";

export const faqApi = {
  list: () => api.get<FAQCategoryWithItems[]>("/faq").then((r) => r.data),
  get: (slug: string) =>
    api.get<FAQCategoryWithItems>(`/faq/${slug}`).then((r) => r.data),
};

export const adminFaqApi = {
  listCategories: () =>
    api.get<FAQCategory[]>("/admin/faq/categories").then((r) => r.data),
  createCategory: (data: Partial<FAQCategory>) =>
    api.post<FAQCategory>("/admin/faq/categories", data).then((r) => r.data),
  updateCategory: (id: number, data: Partial<FAQCategory>) =>
    api
      .put<FAQCategory>(`/admin/faq/categories/${id}`, data)
      .then((r) => r.data),
  removeCategory: (id: number) =>
    api.delete(`/admin/faq/categories/${id}`).then((r) => r.data),

  listItems: () => api.get<FAQItem[]>("/admin/faq/items").then((r) => r.data),
  createItem: (data: Partial<FAQItem>) =>
    api.post<FAQItem>("/admin/faq/items", data).then((r) => r.data),
  updateItem: (id: number, data: Partial<FAQItem>) =>
    api.put<FAQItem>(`/admin/faq/items/${id}`, data).then((r) => r.data),
  removeItem: (id: number) =>
    api.delete(`/admin/faq/items/${id}`).then((r) => r.data),
};
