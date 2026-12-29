"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCartStore } from "@/lib/cart-store";
import {
  clearCartOnServer,
  getArabicErrorMessage,
  removeCartItemOnServer,
  updateCartItemQtyOnServer,
  apiFetch,
} from "@/lib/api";
import { formatPrice, formatShippingLabel } from "@/lib/format";
import type { CheckoutQuote } from "@/types/api";
import { ProductImage } from "@/components/ui/ProductImage";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const hydrated = useCartStore((s) => s.hydrated);
  const setQty = useCartStore((s) => s.setQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clear);

  const quoteQuery = useQuery({
    queryKey: ["cart-quote", items],
    enabled: hydrated && items.length > 0,
    queryFn: () =>
      apiFetch<{ quote: CheckoutQuote }>("/api/checkout/quote", {
        method: "POST",
        auth: "none",
        body: { items },
      }),
    staleTime: 10_000,
  });

  const handleSetQty = (productId: string, variantId: string, qty: number) => {
    setQty(productId, variantId, qty);
    if (qty <= 0) {
      void removeCartItemOnServer(productId, variantId);
    } else {
      void updateCartItemQtyOnServer({ productId, variantId, qty });
    }
  };

  const handleRemove = (productId: string, variantId: string) => {
    removeItem(productId, variantId);
    void removeCartItemOnServer(productId, variantId);
  };

  const handleClear = () => {
    clearCart();
    void clearCartOnServer();
  };

  if (!hydrated) {
    return <Spinner />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="سلتك فاضية حالياً"
          description="تصفح منتجاتنا واختار اللي يعجبك — الطلب بياخد أقل من دقيقة بدون حساب."
          action={
            <Link
              href="/search"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white hover:bg-clay-hover"
            >
              تصفح المنتجات
            </Link>
          }
        />
      </div>
    );
  }

  const quote = quoteQuery.data?.quote;
  const freeThreshold = quote?.freeShippingThreshold ?? null;
  const remainingForFree =
    freeThreshold && quote ? Math.max(0, freeThreshold - quote.subtotal) : null;
  const freeProgress =
    freeThreshold && quote
      ? Math.min(100, Math.round((quote.subtotal / freeThreshold) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          سلة التسوق
        </h1>
        <button
          type="button"
          onClick={handleClear}
          className="cursor-pointer text-xs font-bold text-rose-700 hover:underline"
        >
          تفريغ السلة
        </button>
      </div>

      {quoteQuery.isLoading && !quote && <Spinner label="جاري حساب الأسعار والتوفر..." />}

      {quoteQuery.isError && (
        <ErrorState
          message={getArabicErrorMessage(quoteQuery.error)}
          onRetry={() => void quoteQuery.refetch()}
        />
      )}

      {quote && (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Lines */}
          <div className="space-y-4 lg:col-span-8">
            {/* Free shipping bar */}
            {freeThreshold && (
              <div className="rounded-2xl border border-sand-deep bg-sand-light/80 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-charcoal">
                  <Truck className="h-4 w-4 text-clay" />
                  {remainingForFree === 0 ? (
                    <span className="text-emerald-800">
                      مبروك! حصلت على شحن مجاني لطلبك
                    </span>
                  ) : (
                    <span>
                      اضف منتجات بـ{" "}
                      <span className="text-clay-dark">
                        {formatPrice(remainingForFree!)}
                      </span>{" "}
                      واحصل على شحن مجاني
                    </span>
                  )}
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand-deep/70">
                  <div
                    className="h-full rounded-full bg-clay-dark transition-all duration-300"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Stock / availability issues */}
            {quote.issues.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>في ملاحظات على بعض المنتجات قبل إتمام الطلب:</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-xs font-medium text-amber-900">
                  {quote.issues.map((issue, idx) => (
                    <li key={`${issue.productId}-${issue.variantId}-${idx}`}>
                      {issue.message}
                      {issue.code === "PRODUCT_UNAVAILABLE" &&
                        issue.productId &&
                        issue.variantId && (
                        <button
                          type="button"
                          onClick={() =>
                            handleRemove(issue.productId!, issue.variantId!)
                          }
                          className="ms-2 cursor-pointer font-bold underline"
                        >
                          حذف
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Item cards */}
            <div className="space-y-3">
              {quote.items.map((item) => (
                <div
                  key={`${item.productId}:${item.variantId}`}
                  className="flex gap-3.5 rounded-2xl border border-sand-deep/70 bg-surface p-3.5 sm:gap-5 sm:p-4"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-sand-light sm:h-28 sm:w-24"
                  >
                    <ProductImage
                      publicId={item.imagePublicId}
                      alt={item.title}
                      sizes="96px"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/${item.slug}`}
                          className="line-clamp-2 text-sm font-bold text-charcoal hover:text-clay-dark sm:text-base"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-xs font-medium text-charcoal-soft">
                          {item.variantLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.productId, item.variantId)}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-charcoal-soft transition-colors hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`حذف ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {!item.inStock && (
                      <p className="mt-1 text-xs font-bold text-rose-700">
                        المتوفر حالياً: {item.available} فقط
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                      <div className="inline-flex h-9 items-center rounded-xl border border-sand-deep bg-cream p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleSetQty(item.productId, item.variantId, item.qty - 1)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand"
                          aria-label="تقليل الكمية"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={item.qty >= item.available}
                          onClick={() =>
                            handleSetQty(item.productId, item.variantId, item.qty + 1)
                          }
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="زيادة الكمية"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-end">
                        <p className="text-base font-extrabold text-clay-dark">
                          {formatPrice(item.lineTotal)}
                        </p>
                        {item.qty > 1 && (
                          <p className="text-[11px] text-charcoal-soft">
                            {formatPrice(item.price)} / للقطعة
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-sand-deep/75 bg-surface p-5 shadow-xs sm:p-6">
              <h2 className="text-lg font-extrabold text-charcoal">ملخص السلة</h2>

              <dl className="mt-4 space-y-3 border-b border-sand pb-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal-muted">المجموع الفرعي</dt>
                  <dd className="font-bold text-charcoal">
                    {formatPrice(quote.subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal-muted">
                    {formatShippingLabel({
                      fulfillmentType: quote.fulfillmentType,
                      shippingMode: quote.shippingMode,
                      deliveryPercent: quote.deliveryPercent,
                    })}
                    {quote.shippingMode !== "percent" ? " (تقريبي)" : ""}
                  </dt>
                  <dd className="font-bold text-charcoal">
                    {quote.shipping === 0 ? "مجاني" : formatPrice(quote.shipping)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-base font-extrabold text-charcoal">الإجمالي</span>
                <span className="text-xl font-extrabold text-clay-dark">
                  {formatPrice(quote.total)}
                </span>
              </div>
              <p className="mt-1 text-xs text-charcoal-soft">
                قيمة الشحن النهائية بتتحدد حسب محافظتك في خطوة إتمام الطلب.
              </p>

              <div className="mt-5 space-y-2.5">
                {quote.isValid ? (
                  <Link
                    href="/checkout"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-clay-dark px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-clay-hover"
                  >
                    <span>إتمام الطلب</span>
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                ) : (
                  <Button fullWidth size="lg" disabled>
                    عدّل الكميات المتاحة أولاً
                  </Button>
                )}

                <Link
                  href="/search"
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-sand-deep bg-surface text-sm font-semibold text-charcoal hover:border-clay hover:text-clay-dark"
                >
                  متابعة التسوق
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
