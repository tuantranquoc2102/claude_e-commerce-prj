import { api } from "./client";
import type { BlogConfig, BlogPost, BlogPostListItem } from "@/types";

export const blogApi = {
  config: () =>
    api.get<BlogConfig>("/blog/config").then((r) => r.data),
  list: (params?: { limit?: number; offset?: number }) =>
    api.get<BlogPostListItem[]>("/blog", { params }).then((r) => r.data),
  get: (slug: string) =>
    api.get<BlogPost>(`/blog/${slug}`).then((r) => r.data),
};

export const adminBlogApi = {
  listPosts: () =>
    api.get<BlogPost[]>("/admin/blog/posts").then((r) => r.data),
  createPost: (data: Partial<BlogPost>) =>
    api.post<BlogPost>("/admin/blog/posts", data).then((r) => r.data),
  updatePost: (id: number, data: Partial<BlogPost>) =>
    api.put<BlogPost>(`/admin/blog/posts/${id}`, data).then((r) => r.data),
  removePost: (id: number) =>
    api.delete(`/admin/blog/posts/${id}`).then((r) => r.data),

  getConfig: () =>
    api.get<BlogConfig>("/admin/blog/config").then((r) => r.data),
  updateConfig: (data: BlogConfig) =>
    api.put<BlogConfig>("/admin/blog/config", data).then((r) => r.data),
};
