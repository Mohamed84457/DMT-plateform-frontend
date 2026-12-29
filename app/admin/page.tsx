"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  Clock,
  Heart,
  MessageSquare,
  PackageCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
} from "lucide-react";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import {
  formatDateTime,
  formatPrice,
  FULFILLMENT_LABEL,
  FULFILLMENT_STYLE,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_STYLE,
} from "@/lib/format";
import type { DashboardData, OrderStatus, PaymentStatus } from "@/types/api";
import { Badge } from "@/components/ui/FormFields";
import { ErrorState, Spinner } from "@/components/ui/StateViews";

export default function AdminDashboardPage() {
  const query = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () =>
      apiFetch<DashboardData>("/api/admin/dashboard", { auth: "required" }),
  });

  if (query.isLoading) {
    return <Spinner label="جاري تحميل الملخص..." />;
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        message={getArabicErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            ملخص المتجر
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {data.role === "admin"
              ? "متابعة المبيعات والطلبات والمخزون لحظة بلحظة"
              : "متابعة المخزون والمنتجات التي أوشكت على النفاد"}
          </p>
        </div>

        <Link
          href="/admin/products"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-clay-dark px-4 text-sm font-bold text-white hover:bg-clay-hover"
        >
          إدارة المنتجات
        </Link>
      </div>

      {/* Admin-only KPIs */}
      {data.role === "admin" && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">مبيعات اليوم</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-clay-soft text-clay-dark">
                  <Banknote className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-charcoal">
                {formatPrice(data.sales.todayRevenue)}
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                {data.sales.todayPaidOrders} طلب مدفوع
              </p>
            </div>

            <div className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">مبيعات الشهر</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <TrendingUp className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-charcoal">
                {formatPrice(data.sales.monthRevenue)}
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                {data.sales.monthPaidOrders} طلب مدفوع
              </p>
            </div>

            <div className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">إجمالي الإيرادات</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sand text-charcoal">
                  <ShoppingBag className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-charcoal">
                {formatPrice(data.sales.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                {data.sales.paidOrdersCount} إجمالي الطلبات المدفوعة
              </p>
            </div>

            <Link
              href="/admin/orders?paymentStatus=under_review"
              className="rounded-2xl border border-clay/35 bg-clay-soft/60 p-5 transition-colors hover:bg-clay-soft"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-clay-dark">
                  تحويلات تنتظر المراجعة
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-clay-dark text-white">
                  <Clock className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-clay-dark">
                {data.awaitingReviewCount}
              </p>
              <p className="mt-1 text-xs font-semibold text-charcoal-muted">
                اضغط لمراجعة صور التحويل
              </p>
            </Link>
          </div>

          {/* Fulfillment & Engagement Stats */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Link
              href="/admin/orders?fulfillmentType=delivery"
              className="rounded-2xl border border-sand-deep/75 bg-surface p-4 transition-colors hover:border-clay/50"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">طلبات التوصيل</p>
                <Truck className="h-4 w-4 text-clay" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-charcoal">
                {data.ordersByFulfillmentType?.delivery ?? 0}
              </p>
            </Link>

            <Link
              href="/admin/orders?fulfillmentType=pickup"
              className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 transition-colors hover:bg-teal-50"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-teal-800">استلام من المتجر</p>
                <Store className="h-4 w-4 text-teal-700" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-teal-900">
                {data.ordersByFulfillmentType?.pickup ?? 0}
              </p>
            </Link>

            <Link
              href="/admin/reviews"
              className="rounded-2xl border border-sand-deep/75 bg-surface p-4 transition-colors hover:border-clay/50"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">إجمالي التعليقات</p>
                <MessageSquare className="h-4 w-4 text-clay" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-charcoal">
                {data.totalReviews ?? 0}
              </p>
            </Link>

            <div className="rounded-2xl border border-sand-deep/75 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-charcoal-soft">إجمالي المفضلة</p>
                <Heart className="h-4 w-4 text-rose-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-charcoal">
                {data.totalFavorites ?? 0}
              </p>
            </div>
          </div>

          {/* Order status & Payment status breakdown */}
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
              <h2 className="mb-4 text-base font-extrabold text-charcoal">
                الطلبات حسب الحالة
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(Object.keys(data.ordersByStatus) as OrderStatus[]).map((st) => (
                  <Link
                    key={st}
                    href={`/admin/orders?status=${st}`}
                    className="rounded-xl border border-sand-deep/60 bg-cream/60 p-3 transition-colors hover:border-clay/50"
                  >
                    <Badge className={ORDER_STATUS_STYLE[st]}>
                      {ORDER_STATUS_LABEL[st]}
                    </Badge>
                    <p className="mt-2 text-xl font-extrabold text-charcoal">
                      {data.ordersByStatus[st]}
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
              <h2 className="mb-4 text-base font-extrabold text-charcoal">
                الطلبات حسب حالة الدفع
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(Object.keys(data.ordersByPaymentStatus) as PaymentStatus[]).map(
                  (ps) => (
                    <Link
                      key={ps}
                      href={`/admin/orders?paymentStatus=${ps}`}
                      className="rounded-xl border border-sand-deep/60 bg-cream/60 p-3 transition-colors hover:border-clay/50"
                    >
                      <Badge className={PAYMENT_STATUS_STYLE[ps]}>
                        {PAYMENT_STATUS_LABEL[ps]}
                      </Badge>
                      <p className="mt-2 text-xl font-extrabold text-charcoal">
                        {data.ordersByPaymentStatus[ps]}
                      </p>
                    </Link>
                  ),
                )}
              </div>
            </section>
          </div>

          {/* Stale unpaid transfers */}
          {data.staleUnpaidTransfers.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-amber-900">
                  <AlertTriangle className="h-5 w-5" />
                  <span>
                    تحويلات متأخرة أكثر من 24 ساعة بدون دفع ({data.staleUnpaidTransfers.length})
                  </span>
                </h2>
                <Link
                  href="/admin/orders?staleUnpaid=true"
                  className="text-xs font-bold text-amber-900 underline"
                >
                  عرض الكل في الطلبات
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-start text-sm">
                  <thead>
                    <tr className="border-b border-amber-200/80 text-xs text-amber-900/80">
                      <th className="py-2 text-start font-bold">رقم الطلب</th>
                      <th className="py-2 text-start font-bold">العميل</th>
                      <th className="py-2 text-start font-bold">الاستلام</th>
                      <th className="py-2 text-start font-bold">الطريقة</th>
                      <th className="py-2 text-start font-bold">الإجمالي</th>
                      <th className="py-2 text-start font-bold">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-200/50">
                    {data.staleUnpaidTransfers.slice(0, 8).map((ord) => (
                      <tr key={ord._id}>
                        <td className="py-2.5 font-mono font-bold text-charcoal" dir="ltr">
                          {ord.orderNumber}
                        </td>
                        <td className="py-2.5">
                          <span className="font-semibold text-charcoal">
                            {ord.customer.name}
                          </span>
                          <span className="ms-2 text-xs text-charcoal-muted" dir="ltr">
                            {ord.customer.phone}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <Badge className={FULFILLMENT_STYLE[ord.fulfillmentType ?? "delivery"]}>
                            {FULFILLMENT_LABEL[ord.fulfillmentType ?? "delivery"]}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-xs font-semibold">
                          {PAYMENT_METHOD_LABEL[ord.paymentMethod]}
                        </td>
                        <td className="py-2.5 font-bold text-clay-dark">
                          {formatPrice(ord.total)}
                        </td>
                        <td className="py-2.5 text-xs text-charcoal-muted">
                          {formatDateTime(ord.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* Low Stock (visible to both admin and manager) */}
      <section className="rounded-2xl border border-sand-deep/75 bg-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-charcoal">
            <PackageCheck className="h-5 w-5 text-clay" />
            <span>
              تنبيهات المخزون المنخفض (أقل من أو يساوي {data.lowStockThreshold})
            </span>
          </h2>
          <Link
            href="/admin/products"
            className="text-xs font-bold text-clay-dark hover:underline"
          >
            تحديث الكميات
          </Link>
        </div>

        {data.lowStock.length === 0 ? (
          <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            كل المنتجات بكميات مريحة في المخزون حالياً.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-sm">
              <thead>
                <tr className="border-b border-sand text-xs text-charcoal-soft">
                  <th className="py-2.5 text-start font-bold">المنتج</th>
                  <th className="py-2.5 text-start font-bold">SKU</th>
                  <th className="py-2.5 text-start font-bold">المتغير</th>
                  <th className="py-2.5 text-start font-bold">المتاح</th>
                  <th className="py-2.5 text-start font-bold">المحجوز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {data.lowStock.map((item) => (
                  <tr key={item.variantId}>
                    <td className="py-3 font-bold text-charcoal">{item.title}</td>
                    <td className="py-3 font-mono text-xs text-charcoal-muted" dir="ltr">
                      {item.sku}
                    </td>
                    <td className="py-3 text-xs text-charcoal-muted">
                      {[item.color, item.size].filter(Boolean).join(" / ") || "—"}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.available === 0
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.available}
                      </span>
                    </td>
                    <td className="py-3 text-xs font-semibold text-charcoal-muted">
                      {item.reserved}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
