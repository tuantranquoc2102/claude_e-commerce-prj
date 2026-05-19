import { api } from "./client";
import type { Product, ProductType } from "@/types";

export type ProductSort = "newest" | "price_asc" | "price_desc";

export interface ProductListParams {
  type?: ProductType;
  q?: string;
  category?: string;
  tag?: string;
  tags?: string[];
  featured?: boolean;
  min_price?: number;
  max_price?: number;
  sort?: ProductSort;
  limit?: number;
  offset?: number;
}

// Axios serializes arrays as `?tags[]=a&tags[]=b` by default, which FastAPI
// won't parse. Repeat the key instead: `?tags=a&tags=b`.
const paramsSerializer = (params: Record<string, any>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item === undefined || item === null || item === "") continue;
        sp.append(k, String(item));
      }
    } else if (typeof v === "boolean") {
      sp.append(k, v ? "true" : "false");
    } else {
      sp.append(k, String(v));
    }
  }
  return sp.toString();
};

export const productsApi = {
  list: (params?: ProductListParams) =>
    api
      .get<Product[]>("/products", { params, paramsSerializer })
      .then((r) => r.data),
  listWithCount: async (params?: ProductListParams) => {
    const r = await api.get<Product[]>("/products", {
      params,
      paramsSerializer,
    });
    const headerTotal = r.headers?.["x-total-count"];
    const total = headerTotal != null ? Number(headerTotal) : r.data.length;
    return { items: r.data, total: Number.isFinite(total) ? total : r.data.length };
  },
  priceRange: (params?: Omit<ProductListParams, "min_price" | "max_price" | "sort" | "limit" | "offset">) =>
    api
      .get<{ min: number; max: number; count: number }>("/products/price-range", {
        params,
        paramsSerializer,
      })
      .then((r) => r.data),
  get: (slug: string) =>
    api.get<Product>(`/products/${slug}`).then((r) => r.data),
  bestSellers: (limit = 10) =>
    api
      .get<Product[]>("/products/best-sellers", { params: { limit } })
      .then((r) => r.data),
};

export const adminProductsApi = {
  list: () => api.get<Product[]>("/admin/products").then((r) => r.data),
  create: (data: Partial<Product>) =>
    api.post<Product>("/admin/products", data).then((r) => r.data),
  update: (id: number, data: Partial<Product>) =>
    api.put<Product>(`/admin/products/${id}`, data).then((r) => r.data),
  remove: (id: number) =>
    api.delete(`/admin/products/${id}`).then((r) => r.data),
  upload: (file: File, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    return api
      .post<{ filename: string; size: number; original_name: string }>(
        "/admin/upload",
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
