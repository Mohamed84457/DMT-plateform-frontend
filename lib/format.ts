import type {
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  ShippingMode,
  UserRole,
} from "@/types/api";

export const formatPrice = (piasters: number) =>
  new Intl.NumberFormat("ar-EG-u-nu-latn", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: piasters % 100 === 0 ? 0 : 2,
  }).format(piasters / 100);

export const formatPriceExact = (piasters: number) =>
  new Intl.NumberFormat("ar-EG-u-nu-latn", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(piasters / 100);

export const toLatinDigits = (value: string) =>
  value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export const piastersToEgpString = (piasters: number | null | undefined): string => {
  if (piasters === null || piasters === undefined) return "";
  const val = piasters / 100;
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
};

export const egpStringToPiasters = (raw: string): number => {
  const normalized = toLatinDigits(raw).trim();
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return NaN;
  return Math.round(parsed * 100);
};

export const calcDiscountPercent = (
  price: number,
  compareAtPrice?: number | null,
): number | null => {
  if (!compareAtPrice || compareAtPrice <= price) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
};

export const formatVariantLabel = (variant: {
  color?: string;
  size?: string;
  sku: string;
}): string => {
  const parts = [variant.color, variant.size].filter(
    (p): p is string => Boolean(p && p.trim()),
  );
  return parts.length > 0 ? parts.join(" / ") : variant.sku;
};

export const formatDate = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export const formatDateTime = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export const formatRating = (rating: number | undefined | null): string => {
  if (rating === undefined || rating === null || !Number.isFinite(rating)) return "0";
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
};

export const formatShippingLabel = (opts: {
  fulfillmentType?: FulfillmentType;
  shippingMode?: ShippingMode;
  deliveryPercent?: number;
  governorate?: string | null;
}): string => {
  if (opts.fulfillmentType === "pickup") {
    return "الاستلام من المتجر";
  }
  if (opts.shippingMode === "percent" && (opts.deliveryPercent ?? 0) > 0) {
    return `التوصيل (${opts.deliveryPercent}%)`;
  }
  return opts.governorate ? `التوصيل (${opts.governorate})` : "التوصيل";
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: "جديد",
  confirmed: "تم التأكيد",
  shipped: "اتشحن",
  ready_for_pickup: "جاهز للاستلام",
  delivered: "اتسلّم",
  cancelled: "ملغي",
};

export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-sky-50 text-sky-800 border-sky-200",
  confirmed: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-amber-50 text-amber-800 border-amber-200",
  ready_for_pickup: "bg-teal-50 text-teal-800 border-teal-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
};

export const FULFILLMENT_LABEL: Record<FulfillmentType, string> = {
  delivery: "توصيل للعنوان",
  pickup: "استلام من المتجر",
};

export const FULFILLMENT_STYLE: Record<FulfillmentType, string> = {
  delivery: "bg-sand-light text-charcoal border-sand-deep",
  pickup: "bg-teal-50 text-teal-800 border-teal-200",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "الدفع عند الاستلام",
  awaiting_proof: "في انتظار صورة التحويل",
  under_review: "قيد المراجعة",
  paid: "تم الدفع",
  rejected: "التحويل مرفوض",
};

export const PAYMENT_STATUS_STYLE: Record<PaymentStatus, string> = {
  pending: "bg-sand-light text-charcoal-muted border-sand-deep",
  awaiting_proof: "bg-amber-50 text-amber-800 border-amber-200",
  under_review: "bg-sky-50 text-sky-800 border-sky-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cod: "الدفع عند الاستلام",
  vodafone_cash: "فودافون كاش",
  instapay: "إنستاباي",
};

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "مسودة",
  active: "نشط",
  archived: "مؤرشف",
};

export const PRODUCT_STATUS_STYLE: Record<ProductStatus, string> = {
  draft: "bg-sand-light text-charcoal-muted border-sand-deep",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  archived: "bg-rose-50 text-rose-800 border-rose-200",
};

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  user: "عميل",
  manager: "مدير منتجات",
  admin: "مدير المتجر",
};

export const USER_ROLE_STYLE: Record<UserRole, string> = {
  user: "bg-sand-light text-charcoal-muted border-sand-deep",
  manager: "bg-amber-50 text-amber-800 border-amber-200",
  admin: "bg-clay-soft text-clay-dark border-clay/30",
};

export function safeInternalPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export function safeDecodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function isValidMapUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat},${lng}`;
}
