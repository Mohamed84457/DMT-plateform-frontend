"use client";

import type { ApiErrorBody, AuthResponse, CartItemInput, HydratedCart } from "@/types/api";
import { useAuthStore } from "@/lib/auth-store";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const ERROR_MESSAGES_AR: Record<string, string> = {
  INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  EMAIL_ALREADY_EXISTS: "البريد الإلكتروني مسجل بالفعل، جرب تسجيل الدخول",
  UNAUTHORIZED: "من فضلك سجل الدخول أولاً",
  FORBIDDEN: "ليس لديك صلاحية تنفيذ هذا الإجراء",
  TOKEN_EXPIRED: "انتهت جلستك، جاري التحديث...",
  TOKEN_REVOKED: "تم تسجيل الخروج من جلساتك، من فضلك سجل الدخول مجدداً",
  REFRESH_TOKEN_REVOKED: "انتهت جلستك، من فضلك سجل الدخول مجدداً",
  REFRESH_TOKEN_EXPIRED: "انتهت جلستك، من فضلك سجل الدخول مجدداً",
  INVALID_RESET_TOKEN: "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية",
  INVALID_VERIFICATION_TOKEN: "رابط تفعيل البريد غير صالح أو منتهي الصلاحية",
  GOOGLE_AUTH_NOT_CONFIGURED: "تسجيل الدخول عبر Google غير مفعّل على السيرفر حالياً",
  INVALID_GOOGLE_TOKEN: "تعذر التحقق من حساب Google، حاول مرة أخرى",
  PASSWORD_NOT_SET: "هذا الحساب مسجل عبر Google ولا يحتوي على كلمة مرور محلية",
  CLOUDINARY_NOT_CONFIGURED: "خدمة رفع الصور غير مفعّلة على السيرفر حالياً",
  PAYMENT_METHOD_DISABLED: "طريقة الدفع المختارة غير متاحة حالياً",
  PICKUP_DISABLED: "الاستلام من المتجر غير متاح حالياً",
  INVALID_GOVERNORATE: "الشحن غير متاح حالياً لهذه المحافظة",
  INVALID_STATUS_TRANSITION: "لا يمكن تحويل حالة الطلب إلى هذه الحالة",
  ORDER_CANNOT_BE_CANCELLED: "لا يمكن إلغاء هذا الطلب في حالته الحالية",
  PURCHASE_REQUIRED: "يمكن فقط للعملاء الذين استلموا المنتج كتابة تعليق أو تقييم",
  REVIEW_ALREADY_EXISTS: "لقد قمت بتقييم هذا المنتج من قبل، يمكنك تعديل تعليقك",
  REVIEW_NOT_FOUND: "التعليق غير موجود",
  CATEGORY_IN_USE: "لا يمكن حذف قسم يحتوي على منتجات نشطة أو مسودات، انقلها أو أرشفها أولاً",
  CATEGORY_HAS_CHILDREN: "لا يمكن حذف أو نقل قسم رئيسي يحتوي على أقسام فرعية، احذفها أو انقلها أولاً",
  CATEGORY_INVALID_PARENT: "لا يمكن جعل القسم قسماً فرعياً لنفسه",
  CATEGORY_PARENT_NOT_FOUND: "القسم الرئيسي المحدد غير موجود",
  CATEGORY_MAX_DEPTH: "يمكن إضافة الأقسام الفرعية تحت قسم رئيسي فقط",
  VARIANT_HAS_RESERVED_STOCK: "لا يمكن حذف هذا المتغير لأن هناك طلبات مفتوحة تحجز كميات منه",
  PAYMENT_NOT_PAID: "لازم اعتماد دفع التحويل قبل تأكيد الطلب",
  CANNOT_CHANGE_OWN_ROLE: "لا يمكنك تغيير صلاحية حسابك الشخصي",
  ORDER_NOT_FOUND: "الطلب غير موجود أو رابط الوصول غير صحيح",
  PRODUCT_NOT_FOUND: "المنتج غير موجود",
  RATE_LIMIT_EXCEEDED: "تم إرسال طلبات كثيرة، انتظر لحظة وجرب تاني",
  PROOF_UPLOAD_NOT_ALLOWED: "لا يمكن رفع صورة التحويل في حالة الطلب الحالية",
  IDEMPOTENCY_KEY_REUSED: "تم استخدام نفس مفتاح الطلب مع بيانات مختلفة، حدّث الصفحة وجرب تاني",
};

export function getArabicErrorMessage(err: unknown, fallback = "حدث خطأ غير متوقع، حاول مرة أخرى"): string {
  if (err instanceof ApiError) {
    // Keep specific item-level message for out-of-stock / unavailable errors
    if (
      (err.code === "OUT_OF_STOCK" || err.code === "PRODUCT_UNAVAILABLE" || err.code === "VARIANT_NOT_FOUND") &&
      err.message
    ) {
      return err.message;
    }
    if (ERROR_MESSAGES_AR[err.code]) {
      return ERROR_MESSAGES_AR[err.code];
    }
    if (err.code === "VALIDATION_ERROR") {
      if (Array.isArray(err.details) && err.details.length > 0) {
        const first = err.details[0] as { message?: string };
        if (first?.message) return first.message;
      }
      return err.message || "تحقق من البيانات المدخلة";
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          clearSession();
        }
        return null;
      }

      const data = (await res.json()) as AuthResponse;
      setSession(
        {
          tokenType: data.tokenType,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresIn: data.expiresIn,
          refreshExpiresIn: data.refreshExpiresIn,
        },
        data.user,
      );
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: "none" | "optional" | "required";
  skipRefresh?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    body,
    auth = "optional",
    skipRefresh = false,
    headers: customHeaders,
    ...rest
  } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !(body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let token: string | null = null;
  if (auth !== "none") {
    const state = useAuthStore.getState();
    token = state.accessToken;
    const isNearExpiry =
      Boolean(state.expiresAt) && (state.expiresAt as number) - Date.now() < 60_000;

    if (!skipRefresh && state.refreshToken && (!token || isNearExpiry)) {
      token = await refreshAccessToken();
    }

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    } else if (auth === "required") {
      throw new ApiError(401, "UNAUTHORIZED", "Authentication is required");
    }
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(normalizedPath, {
    ...rest,
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  if (res.status === 401 && auth !== "none" && !skipRefresh) {
    const errorClone = (await res.clone().json().catch(() => null)) as ApiErrorBody | null;
    const code = errorClone?.error?.code;
    if (
      (code === "TOKEN_EXPIRED" || code === "INVALID_TOKEN") &&
      useAuthStore.getState().refreshToken
    ) {
      const freshToken = await refreshAccessToken();
      if (freshToken) {
        headers.set("Authorization", `Bearer ${freshToken}`);
        const retryRes = await fetch(normalizedPath, {
          ...rest,
          headers,
          body:
            body === undefined
              ? undefined
              : body instanceof FormData
                ? body
                : JSON.stringify(body),
        });
        return parseResponse<T>(retryRes);
      }
    }
  }

  return parseResponse<T>(res);
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  const payload = (await res.json().catch(() => null)) as ApiErrorBody | null;
  const code = payload?.error?.code ?? `HTTP_${res.status}`;
  const message = payload?.error?.message ?? `Request failed (${res.status})`;
  throw new ApiError(res.status, code, message, payload?.error?.details);
}

export async function mergeLocalCartWithServer(localItems: CartItemInput[]): Promise<CartItemInput[]> {
  try {
    const data =
      localItems.length > 0
        ? await apiFetch<{ cart: HydratedCart }>("/api/me/cart/merge", {
            method: "POST",
            auth: "required",
            body: { items: localItems },
          })
        : await apiFetch<{ cart: HydratedCart }>("/api/me/cart", {
            auth: "required",
          });

    return data.cart.items
      .filter((i) => i.isActive)
      .map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        qty: i.qty,
      }));
  } catch {
    return localItems;
  }
}

export async function syncCartToServer(items: CartItemInput[]): Promise<void> {
  if (!useAuthStore.getState().accessToken) return;
  try {
    await apiFetch("/api/me/cart", {
      method: "PUT",
      auth: "required",
      body: { items },
    });
  } catch {
    // Non-blocking background sync
  }
}

export async function addCartItemOnServer(item: CartItemInput): Promise<void> {
  if (!useAuthStore.getState().accessToken) return;
  try {
    await apiFetch("/api/me/cart/items", {
      method: "POST",
      auth: "required",
      body: item,
    });
  } catch {
    // Non-blocking background sync
  }
}

export async function updateCartItemQtyOnServer(item: CartItemInput): Promise<void> {
  if (!useAuthStore.getState().accessToken) return;
  try {
    await apiFetch("/api/me/cart/items", {
      method: "PATCH",
      auth: "required",
      body: item,
    });
  } catch {
    // Non-blocking background sync
  }
}

export async function removeCartItemOnServer(
  productId: string,
  variantId: string,
): Promise<void> {
  if (!useAuthStore.getState().accessToken) return;
  try {
    await apiFetch(
      `/api/me/cart/items/${encodeURIComponent(productId)}/${encodeURIComponent(variantId)}`,
      {
        method: "DELETE",
        auth: "required",
      },
    );
  } catch {
    // Non-blocking background sync
  }
}

export async function clearCartOnServer(): Promise<void> {
  if (!useAuthStore.getState().accessToken) return;
  try {
    await apiFetch("/api/me/cart", {
      method: "DELETE",
      auth: "required",
    });
  } catch {
    // Non-blocking background sync
  }
}
