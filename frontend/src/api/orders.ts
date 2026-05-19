import { api } from "./client";
import type { Order, OrderStatus, Stats, User } from "@/types";

export const ordersApi = {
  myOrders: () => api.get<Order[]>("/orders").then((r) => r.data),
  get: (id: number) => api.get<Order>(`/orders/${id}`).then((r) => r.data),
  checkout: (shipping_address?: string) =>
    api
      .post<{ order_id: number; paypal_order_id: string }>("/orders/checkout", {
        shipping_address,
      })
      .then((r) => r.data),
  capture: (paypal_order_id: string) =>
    api
      .post<Order>("/orders/capture", { paypal_order_id })
      .then((r) => r.data),
  demoPay: (shipping_address?: string) =>
    api
      .post<Order>("/orders/demo-pay", { shipping_address })
      .then((r) => r.data),
  downloadUrl: (orderId: number, itemId: number) =>
    api
      .get<{ url: string; expires_at: string }>(
        `/downloads/${orderId}/${itemId}/url`,
      )
      .then((r) => r.data),
  momoCheckout: (shipping_address?: string) =>
    api
      .post<{
        order_id: number;
        pay_url: string;
        qr_code_url: string | null;
        deeplink: string | null;
        amount_vnd: number;
      }>("/orders/momo-checkout", { shipping_address })
      .then((r) => r.data),
  momoConfirm: (order_id: number) =>
    api.post<Order>("/orders/momo-confirm", { order_id }).then((r) => r.data),
  bankQRCheckout: (shipping_address?: string) =>
    api
      .post<{
        order_id: number;
        image_url: string;
        bank_name: string;
        bank_bin: string;
        account_number: string;
        account_name: string;
        amount_vnd: number;
        transfer_content: string;
      }>("/orders/bank-qr-checkout", { shipping_address })
      .then((r) => r.data),
};

export const adminApi = {
  stats: () => api.get<Stats>("/admin/stats").then((r) => r.data),
  orders: () => api.get<Order[]>("/admin/orders").then((r) => r.data),
  setStatus: (orderId: number, status: OrderStatus) =>
    api
      .put<Order>(`/admin/orders/${orderId}/status`, null, {
        params: { status },
      })
      .then((r) => r.data),
  users: () => api.get<User[]>("/admin/users").then((r) => r.data),
};
