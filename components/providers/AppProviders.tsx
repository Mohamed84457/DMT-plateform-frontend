"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AUTH_STORAGE_KEY, useAuthStore } from "@/lib/auth-store";
import { useFavoritesStore } from "@/lib/favorites-store";
import { apiFetch, refreshAccessToken } from "@/lib/api";
import type { PublicUser } from "@/types/api";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (failureCount, error) => {
              const status = (error as { status?: number })?.status;
              if (status && status >= 400 && status < 500) return false;
              return failureCount < 1;
            },
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => {
    const store = useAuthStore.getState();
    store.hydrate();

    // Verify stored JWT session silently on startup (no httpOnly cookies)
    const afterHydrate = useAuthStore.getState();
    if (afterHydrate.refreshToken) {
      const shouldRefresh =
        !afterHydrate.accessToken ||
        !afterHydrate.expiresAt ||
        afterHydrate.expiresAt - Date.now() < 60_000;

      const init = async () => {
        if (shouldRefresh) {
          const fresh = await refreshAccessToken();
          if (!fresh) return;
        }
        try {
          const data = await apiFetch<{ user: PublicUser }>("/api/auth/me", {
            auth: "required",
          });
          useAuthStore.getState().setUser(data.user);
        } catch {
          // If revoked/expired beyond refresh, apiFetch already cleared session
        }
      };
      void init();
    }

    // Keep auth state synchronized across browser tabs
    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY || event.key === null) {
        useAuthStore.getState().hydrate();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Sync favorite product IDs globally whenever the authenticated user changes
  useEffect(() => {
    if (userId && accessToken) {
      void useFavoritesStore.getState().loadIds();
    } else if (!userId) {
      useFavoritesStore.getState().clear();
    }
  }, [userId, accessToken]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-center"
        dir="rtl"
        richColors
        toastOptions={{
          style: {
            fontFamily: "var(--font-cairo), system-ui, sans-serif",
            borderRadius: "14px",
          },
        }}
      />
    </QueryClientProvider>
  );
}
