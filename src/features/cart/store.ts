"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductSize } from "@/lib/config/business";
import type { CartItem } from "./types";

interface CartState {
  items: CartItem[];
  lastAddedAt: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "qty"> & { qty?: number }) => void;
  updateQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      lastAddedAt: 0,
      isDrawerOpen: false,
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming) =>
        set((state) => {
          const addQty = Math.max(1, incoming.qty ?? 1);
          const existing = state.items.find((i) => i.variantId === incoming.variantId);
          const items = existing
            ? state.items.map((i) =>
                i.variantId === incoming.variantId
                  ? { ...i, qty: Math.min(20, i.qty + addQty) }
                  : i
              )
            : [...state.items, { ...incoming, qty: addQty }];
          return { items, lastAddedAt: Date.now(), isDrawerOpen: true };
        }),
      updateQty: (variantId, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) =>
                  i.variantId === variantId ? { ...i, qty: Math.min(20, qty) } : i
                ),
        })),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      clear: () => set({ items: [], lastAddedAt: 0 }),
    }),
    {
      name: "skaymax-cart-v1",
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export type { CartItem, ProductSize };
