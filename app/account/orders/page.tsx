"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Package, XCircle } from "lucide-react";
import { toast } from "sonner";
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
import type { Pagination, PublicOrder } from "@/types/api";
import { Badge } from "@/components/ui/FormFields";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

export default function MyOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [cancellingNumber, setCancellingNumber] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["my-orders", page],
    queryFn: () =>
      apiFetch<{ orders: PublicOrder[]; pagination: Pagination }>(
        `/api/me/orders?page=${page}&limit=10`,
        { auth: "required" },
      ),
  });

  const handleCancel = async (
    e: React.MouseEvent,
    orderNumber: string,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`هل أنت متأكد من إلغاء الطلب ${orderNumber}؟`)) return;
    setCancellingNumber(orderNumber);
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, {
        method: "POST",
        auth: "required",
        body: {},
      });
      toast.success("تم إلغاء الطلب");
      await queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setCancellingNumber(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">طلباتي</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          تابع حالة طلباتك وارفع إثبات التحويل للطلبات الجديدة
        </p>
      </div>

      {query.isLoading && <Spinner label="جاري تحميل طلباتك..." />}

      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.data && query.data.orders.length === 0 && (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="لسه معملتش أي طلبات"
          description="تصفح منتجاتنا واعمل أول طلب لك في أقل من دقيقة."
          action={
            <Link
              href="/search"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white hover:bg-clay-hover"
            >
              تصفح المنتجات
            </Link>
          }
        />
      )}

      {query.data && query.data.orders.length > 0 && (
        <>
          <div className="space-y-3">
            {query.data.orders.map((order) => (
              <Link
                key={order.orderNumber}
                href={`/order/${encodeURIComponent(order.orderNumber)}`}
                className="block rounded-2xl border border-sand-deep/75 bg-surface p-4 transition-all hover:border-clay/60 hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p
                      className="font-mono text-base font-extrabold text-charcoal"
                      dir="ltr"
                    >
                      {order.orderNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-charcoal-soft">
                      {formatDateTime(order.createdAt)} •{" "}
                      {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge className={ORDER_STATUS_STYLE[order.status]}>
                      {ORDER_STATUS_LABEL[order.status]}
                    </Badge>
                    <Badge className={PAYMENT_STATUS_STYLE[order.paymentStatus]}>
                      {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                    </Badge>
                    <Badge className={FULFILLMENT_STYLE[order.fulfillmentType ?? "delivery"]}>
                      {FULFILLMENT_LABEL[order.fulfillmentType ?? "delivery"]}
                    </Badge>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3">
                  <div className="text-sm text-charcoal-muted">
                    {order.items.reduce((s, i) => s + i.qty, 0)} قطعة •{" "}
                    <span className="font-extrabold text-clay-dark">
                      {formatPrice(order.total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.canCancel && (
                      <button
                        type="button"
                        disabled={cancellingNumber === order.orderNumber}
                        onClick={(e) => void handleCancel(e, order.orderNumber)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>إلغاء</span>
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-clay-dark">
                      <span>
                        {order.canUploadProof ? "ارفع صورة التحويل" : "التفاصيل"}
                      </span>
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {query.data.pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                السابق
              </Button>
              <span className="px-3 text-sm font-bold text-charcoal">
                صفحة {query.data.pagination.page} من {query.data.pagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= query.data.pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                التالي
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
