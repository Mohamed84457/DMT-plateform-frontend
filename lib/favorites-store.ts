"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

interface FavoritesState {
  ids: string[];
  loadedForUserId: string | null;
  pending: Record<string, boolean>;
  setIds: (ids: string[], userId: string | null) => void;
  setFavorite: (productId: string, isFavorite: boolean) => void;
  clear: () => void;
  loadIds: () => Promise<void>;
  toggle: (productId: string) => Promise<boolean>;
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  ids: [],
  loadedForUserId: null,
  pending: {},

  setIds: (ids, userId) => set({ ids: Array.from(new Set(ids)), loadedForUserId: userId }),

  setFavorite: (productId, isFavorite) =>
    set((state) => {
      const exists = state.ids.includes(productId);
      if (isFavorite && !exists) {
        return { ids: [...state.ids, productId] };
      }
      if (!isFavorite && exists) {
        return { ids: state.ids.filter((id) => id !== productId) };
      }
      return state;
    }),

  clear: () => set({ ids: [], loadedForUserId: null, pending: {} }),

  loadIds: async () => {
    const { user, accessToken } = useAuthStore.getState();
    if (!user || !accessToken) {
      get().clear();
      return;
    }
    try {
      const res = await apiFetch<{ productIds: string[] }>("/api/me/favorites/ids", {
        auth: "required",
      });
      // Guard against logout race
      if (useAuthStore.getState().user?.id === user.id) {
        set({ ids: res.productIds ?? [], loadedForUserId: user.id });
      }
    } catch {
      // Leave existing state untouched on transient error
    }
  },

  toggle: async (productId) => {
    const previous = get().ids.includes(productId);
    // Optimistic update
    get().setFavorite(productId, !previous);
    set((s) => ({ pending: { ...s.pending, [productId]: true } }));

    try {
      const res = await apiFetch<{ productId: string; isFavorite: boolean }>(
        `/api/me/favorites/${encodeURIComponent(productId)}/toggle`,
        {
          method: "POST",
          auth: "required",
        },
      );
      get().setFavorite(productId, res.isFavorite);
      return res.isFavorite;
    } catch (err) {
      // Roll back optimistic update
      get().setFavorite(productId, previous);
      throw err;
    } finally {
      set((s) => {
        const nextPending = { ...s.pending };
        delete nextPending[productId];
        return { pending: nextPending };
      });
    }
  },
}));
