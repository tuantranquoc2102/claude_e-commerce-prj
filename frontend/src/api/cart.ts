import { api } from "./client";
import type { Cart } from "@/types";

export const cartApi = {
  get: () => api.get<Cart>("/cart").then((r) => r.data),
  addItem: (product_id: number, quantity = 1) =>
    api.post<Cart>("/cart/items", { product_id, quantity }).then((r) => r.data),
  updateItem: (item_id: number, quantity: number) =>
    api
      .put<Cart>(`/cart/items/${item_id}`, { product_id: 0, quantity })
      .then((r) => r.data),
  removeItem: (item_id: number) =>
    api.delete<Cart>(`/cart/items/${item_id}`).then((r) => r.data),
  clear: () => api.delete<Cart>("/cart").then((r) => r.data),
};
