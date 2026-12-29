"use client";

import { create } from "zustand";
import type { PublicUser, TokenPair } from "@/types/api";

export const AUTH_STORAGE_KEY = "dmt_jwt_auth_v1";
const ORDER_TOKENS_KEY = "dmt_guest_order_tokens_v1";

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: PublicUser;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  user: PublicUser | null;
  hydrated: boolean;
  setSession: (tokens: TokenPair, user: PublicUser) => void;
  setUser: (user: PublicUser) => void;
  clearSession: () => void;
  hydrate: () => void;
}

function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      !parsed.user?.id
    ) {
      return null;
    }
    return parsed as StoredAuth;
  } catch {
    return null;
  }
}

function writeStoredAuth(data: StoredAuth | null) {
  if (typeof window === "undefined") return;
  try {
    if (!data) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota/privacy-mode errors
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  expiresAt: null,
  user: null,
  hydrated: false,

  setSession: (tokens, user) => {
    const expiresAt = Date.now() + tokens.expiresIn * 1000;
    const stored: StoredAuth = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt,
      user,
    };
    writeStoredAuth(stored);
    set({
      accessToken: stored.accessToken,
      refreshToken: stored.refreshToken,
      expiresAt: stored.expiresAt,
      user: stored.user,
      hydrated: true,
    });
  },

  setUser: (user) => {
    const { accessToken, refreshToken, expiresAt } = get();
    if (accessToken && refreshToken && expiresAt) {
      writeStoredAuth({ accessToken, refreshToken, expiresAt, user });
    }
    set({ user });
  },

  clearSession: () => {
    writeStoredAuth(null);
    set({
      accessToken: null,
      refreshToken: null,
      expiresAt: null,
      user: null,
      hydrated: true,
    });
  },

  hydrate: () => {
    const stored = readStoredAuth();
    if (stored) {
      set({
        accessToken: stored.accessToken,
        refreshToken: stored.refreshToken,
        expiresAt: stored.expiresAt,
        user: stored.user,
        hydrated: true,
      });
    } else {
      set({
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
        user: null,
        hydrated: true,
      });
    }
  },
}));

export function saveGuestOrderToken(orderNumber: string, token: string) {
  if (typeof window === "undefined") return;
  try {
    const key = orderNumber.trim().toUpperCase();
    const raw = window.localStorage.getItem(ORDER_TOKENS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[key] = token;
    // Keep only the last 30 orders
    const entries = Object.entries(map).slice(-30);
    window.localStorage.setItem(ORDER_TOKENS_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage errors
  }
}

export function getGuestOrderToken(orderNumber: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const key = orderNumber.trim().toUpperCase();
    const raw = window.localStorage.getItem(ORDER_TOKENS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return typeof map[key] === "string" ? map[key] : null;
  } catch {
    return null;
  }
}
