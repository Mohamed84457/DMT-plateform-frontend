"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItemInput } from "@/types/api";

interface CartState {
  items: CartItemInput[];
  hydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
  addItem: (item: CartItemInput) => void;
  setQty: (productId: string, variantId: string, qty: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  replaceItems: (items: CartItemInput[]) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),

      addItem: (incoming) =>
        set((state) => {
          const qtyToAdd = Math.max(1, Math.min(100, Math.floor(incoming.qty)));
          const idx = state.items.findIndex(
            (i) => i.productId === incoming.productId && i.variantId === incoming.variantId,
          );
          if (idx >= 0) {
            const next = [...state.items];
            next[idx] = {
              ...next[idx],
              qty: Math.min(100, next[idx].qty + qtyToAdd),
            };
            return { items: next };
          }
          if (state.items.length >= 50) return state;
          return {
            items: [
              ...state.items,
              {
                productId: incoming.productId,
                variantId: incoming.variantId,
                qty: qtyToAdd,
              },
            ],
          };
        }),

      setQty: (productId, variantId, qty) =>
        set((state) => {
          if (qty <= 0) {
            return {
              items: state.items.filter(
                (i) => !(i.productId === productId && i.variantId === variantId),
              ),
            };
          }
          const clamped = Math.max(1, Math.min(100, Math.floor(qty)));
          return {
            items: state.items.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, qty: clamped }
                : i,
            ),
          };
        }),

      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.productId === productId && i.variantId === variantId),
          ),
        })),

      replaceItems: (items) =>
        set({
          items: items.slice(0, 50).map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            qty: Math.max(1, Math.min(100, Math.floor(i.qty))),
          })),
        }),

      clear: () => set({ items: [] }),
    }),
    {
      name: "dmt_cart_v1",
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
