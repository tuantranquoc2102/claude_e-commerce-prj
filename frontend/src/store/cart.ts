import { create } from "zustand";
import type { Cart } from "@/types";
import { cartApi } from "@/api/cart";

interface CartState {
  cart: Cart | null;
  loading: boolean;
  refresh: () => Promise<void>;
  add: (product_id: number, quantity?: number) => Promise<void>;
  update: (item_id: number, quantity: number) => Promise<void>;
  remove: (item_id: number) => Promise<void>;
  clear: () => Promise<void>;
  reset: () => void;
}

export const useCart = create<CartState>((set) => ({
  cart: null,
  loading: false,
  refresh: async () => {
    set({ loading: true });
    try {
      const cart = await cartApi.get();
      set({ cart, loading: false });
    } catch {
      set({ loading: false });
    }
  },
  add: async (product_id, quantity = 1) => {
    const cart = await cartApi.addItem(product_id, quantity);
    set({ cart });
  },
  update: async (item_id, quantity) => {
    const cart = await cartApi.updateItem(item_id, quantity);
    set({ cart });
  },
  remove: async (item_id) => {
    const cart = await cartApi.removeItem(item_id);
    set({ cart });
  },
  clear: async () => {
    const cart = await cartApi.clear();
    set({ cart });
  },
  reset: () => set({ cart: null }),
}));
