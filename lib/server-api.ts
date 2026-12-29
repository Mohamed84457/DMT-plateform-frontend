import { cacheLife } from "next/cache";
import { safeDecodeSegment } from "@/lib/format";
import type { Category, Pagination, Product, PublicSettings } from "@/types/api";

const API_BASE = (process.env.API_URL || "http://localhost:4000").replace(/\/+$/, "");

export const FALLBACK_PUBLIC_SETTINGS: PublicSettings = {
  store: {
    name: "DMT Market",
    description: "متجر DMT للمنتجات المختارة — توصيل سريع لكل محافظات مصر",
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    currency: "EGP",
  },
  shipping: {
    mode: "fixed",
    defaultFee: 7500,
    deliveryPercent: 0,
    freeShippingThreshold: 150000,
    governorates: [
      { name: "القاهرة", fee: 6000 },
      { name: "الجيزة", fee: 6000 },
      { name: "الإسكندرية", fee: 7000 },
    ],
  },
  pickup: {
    enabled: false,
    address: "",
    phone: "",
    instructions: "",
  },
  payments: {
    cod: { enabled: true },
    vodafoneCash: { enabled: false },
    instapay: { enabled: false },
  },
};

export interface ProductsQueryParams {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: "true" | "false";
  featured?: "true" | "false";
  onSale?: "true" | "false";
  color?: string;
  size?: string;
  sort?: "newest" | "oldest" | "price_asc" | "price_desc" | "top_rated";
  page?: number;
  limit?: number;
}

export interface ProductsResponse {
  products: Product[];
  pagination: Pagination;
  offline?: boolean;
}

export async function getPublicCategories(): Promise<{
  categories: Category[];
  offline?: boolean;
}> {
  "use cache";
  try {
    const res = await fetch(`${API_BASE}/api/categories`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { categories: Category[] };
    cacheLife("catalog");
    return { categories: data.categories ?? [] };
  } catch {
    cacheLife({ stale: 30, revalidate: 10, expire: 60 });
    return { categories: [], offline: true };
  }
}

export async function getPublicProducts(
  params: ProductsQueryParams = {},
): Promise<ProductsResponse> {
  "use cache";
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.category) sp.set("category", safeDecodeSegment(params.category).trim());
  if (params.minPrice !== undefined) sp.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) sp.set("maxPrice", String(params.maxPrice));
  if (params.inStock) sp.set("inStock", params.inStock);
  if (params.featured) sp.set("featured", params.featured);
  if (params.onSale) sp.set("onSale", params.onSale);
  if (params.color) sp.set("color", params.color);
  if (params.size) sp.set("size", params.size);
  if (params.sort) sp.set("sort", params.sort);
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));

  const qs = sp.toString();
  try {
    const res = await fetch(`${API_BASE}/api/products${qs ? `?${qs}` : ""}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { products: Product[]; pagination: Pagination };
    cacheLife("catalog");
    return { products: data.products ?? [], pagination: data.pagination };
  } catch {
    cacheLife({ stale: 30, revalidate: 10, expire: 60 });
    return {
      products: [],
      pagination: { page: params.page ?? 1, limit: params.limit ?? 20, total: 0, pages: 0 },
      offline: true,
    };
  }
}

export async function getProductBySlug(
  slug: string,
): Promise<{ product: Product | null; notFound?: boolean; offline?: boolean }> {
  "use cache";
  const decodedSlug = safeDecodeSegment(slug).trim().toLowerCase();
  try {
    const res = await fetch(
      `${API_BASE}/api/products/${encodeURIComponent(decodedSlug)}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (res.status === 404) {
      cacheLife({ stale: 30, revalidate: 30, expire: 300 });
      return { product: null, notFound: true };
    }
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { product: Product };
    cacheLife("catalog");
    return { product: data.product };
  } catch {
    cacheLife({ stale: 30, revalidate: 10, expire: 60 });
    return { product: null, offline: true };
  }
}

export async function getRelatedProducts(
  slug: string,
  limit = 4,
): Promise<{ products: Product[]; offline?: boolean }> {
  "use cache";
  const decodedSlug = safeDecodeSegment(slug).trim().toLowerCase();
  try {
    const res = await fetch(
      `${API_BASE}/api/products/${encodeURIComponent(decodedSlug)}/related?limit=${limit}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { products: Product[] };
    cacheLife("catalog");
    return { products: data.products ?? [] };
  } catch {
    cacheLife({ stale: 30, revalidate: 10, expire: 60 });
    return { products: [], offline: true };
  }
}

export async function getPublicSettings(): Promise<{
  settings: PublicSettings;
  offline?: boolean;
}> {
  "use cache";
  try {
    const res = await fetch(`${API_BASE}/api/settings/public`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { settings: PublicSettings };
    cacheLife("catalog");
    return { settings: data.settings };
  } catch {
    cacheLife({ stale: 30, revalidate: 10, expire: 60 });
    return { settings: FALLBACK_PUBLIC_SETTINGS, offline: true };
  }
}
