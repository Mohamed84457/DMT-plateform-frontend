"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Search,
  ShoppingBag,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatPrice,
  formatPriceExact,
  FULFILLMENT_LABEL,
  FULFILLMENT_STYLE,
  isValidMapUrl,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_STYLE,
} from "@/lib/format";
import type { AdminOrder, OrderStatus, Pagination } from "@/types/api";
import { Badge, Input, Label, Textarea } from "@/components/ui/FormFields";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

interface ProofPreview {
  orderNumber: string;
  url: string;
  expiresAt: string;
  senderPhone: string;
  uploadedAt: string;
}

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [fulfillmentType, setFulfillmentType] = useState(
    searchParams.get("fulfillmentType") || "",
  );
  const [paymentStatus, setPaymentStatus] = useState(
    searchParams.get("paymentStatus") || "",
  );
  const [staleOnly, setStaleOnly] = useState(
    searchParams.get("staleUnpaid") === "true",
  );
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<ProofPreview | null>(null);
  const [loadingProof, setLoadingProof] = useState(false);
  const [mutating, setMutating] = useState(false);

  const ordersQuery = useQuery({
    queryKey: [
      "admin-orders",
      q,
      status,
      fulfillmentType,
      paymentStatus,
      staleOnly,
      page,
    ],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: "20" });
      if (q.trim()) sp.set("q", q.trim());
      if (status) sp.set("status", status);
      if (fulfillmentType) sp.set("fulfillmentType", fulfillmentType);
      if (paymentStatus) sp.set("paymentStatus", paymentStatus);
      if (staleOnly) sp.set("staleUnpaid", "true");
      return apiFetch<{ orders: AdminOrder[]; pagination: Pagination }>(
        `/api/admin/orders?${sp.toString()}`,
        { auth: "required" },
      );
    },
  });

  const openOrder = (order: AdminOrder) => {
    setSelectedOrder(order);
    setNote("");
    setProof(null);
  };

  const refreshAll = async (updated?: AdminOrder) => {
    if (updated) setSelectedOrder(updated);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
    ]);
  };

  const loadProof = async () => {
    if (!selectedOrder) return;
    setLoadingProof(true);
    try {
      const data = await apiFetch<ProofPreview>(
        `/api/admin/orders/${selectedOrder._id}/proof`,
        { auth: "required" },
      );
      setProof(data);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setLoadingProof(false);
    }
  };

  const handlePaymentAction = async (action: "approve" | "reject") => {
    if (!selectedOrder) return;
    setMutating(true);
    try {
      const res = await apiFetch<{ order: AdminOrder }>(
        `/api/admin/orders/${selectedOrder._id}/payment`,
        {
          method: "PATCH",
          auth: "required",
          body: { action, ...(note.trim() ? { note: note.trim() } : {}) },
        },
      );
      toast.success(
        action === "approve" ? "تم اعتماد الدفع بنجاح" : "تم رفض التحويل",
      );
      setNote("");
      await refreshAll(res.order);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setMutating(false);
    }
  };

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;
    setMutating(true);
    try {
      const res = await apiFetch<{ order: AdminOrder }>(
        `/api/admin/orders/${selectedOrder._id}/status`,
        {
          method: "PATCH",
          auth: "required",
          body: {
            status: nextStatus,
            ...(note.trim() ? { note: note.trim() } : {}),
          },
        },
      );
      toast.success(`تم تحديث حالة الطلب إلى "${ORDER_STATUS_LABEL[nextStatus]}"`);
      setNote("");
      await refreshAll(res.order);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setMutating(false);
    }
  };

  const orders = ordersQuery.data?.orders ?? [];
  const pagination = ordersQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          الطلبات ومراجعة الدفع
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          راجع صور تحويل فودافون كاش وإنستاباي، وأكّد وشحن الطلبات
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-deep/75 bg-surface p-3.5">
        <div className="relative min-w-52 flex-1">
          <Input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="رقم الطلب، اسم العميل، أو الموبايل..."
            className="h-10 ps-9"
          />
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal"
        >
          <option value="">كل حالات الطلب</option>
          <option value="new">جديد</option>
          <option value="confirmed">تم التأكيد</option>
          <option value="shipped">اتشحن</option>
          <option value="ready_for_pickup">جاهز للاستلام</option>
          <option value="delivered">اتسلّم</option>
          <option value="cancelled">ملغي</option>
        </select>

        <select
          value={fulfillmentType}
          onChange={(e) => {
            setFulfillmentType(e.target.value);
            setPage(1);
          }}
          aria-label="تصفية بطريقة الاستلام"
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal"
        >
          <option value="">كل طرق الاستلام</option>
          <option value="delivery">توصيل للعنوان</option>
          <option value="pickup">استلام من المتجر</option>
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal"
        >
          <option value="">كل حالات الدفع</option>
          <option value="under_review">قيد المراجعة</option>
          <option value="awaiting_proof">في انتظار صورة التحويل</option>
          <option value="paid">تم الدفع</option>
          <option value="rejected">التحويل مرفوض</option>
          <option value="pending">الدفع عند الاستلام</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-sand-deep bg-cream px-3 py-2 text-xs font-bold text-charcoal">
          <input
            type="checkbox"
            checked={staleOnly}
            onChange={(e) => {
              setStaleOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-clay-dark"
          />
          <span>متأخرة +24 ساعة</span>
        </label>
      </div>

      {ordersQuery.isLoading && <Spinner />}
      {ordersQuery.isError && (
        <ErrorState
          message={getArabicErrorMessage(ordersQuery.error)}
          onRetry={() => void ordersQuery.refetch()}
        />
      )}

      {ordersQuery.data && orders.length === 0 && (
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="لا توجد طلبات مطابقة"
          description="جرّب تغيير الفلاتر أو مسح البحث."
        />
      )}

      {orders.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-sand-deep/75 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="border-b border-sand bg-sand-light/60 text-xs text-charcoal-soft">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">رقم الطلب</th>
                  <th className="px-4 py-3 text-start font-bold">العميل</th>
                  <th className="px-4 py-3 text-start font-bold">الاستلام</th>
                  <th className="px-4 py-3 text-start font-bold">الإجمالي</th>
                  <th className="px-4 py-3 text-start font-bold">الدفع</th>
                  <th className="px-4 py-3 text-start font-bold">الحالة</th>
                  <th className="px-4 py-3 text-start font-bold">التاريخ</th>
                  <th className="px-4 py-3 text-end font-bold">عرض</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-cream/60">
                    <td className="px-4 py-3 font-mono font-extrabold text-charcoal" dir="ltr">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-charcoal">{ord.customer.name}</p>
                      <p className="text-xs text-charcoal-soft" dir="ltr">
                        {ord.customer.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={FULFILLMENT_STYLE[ord.fulfillmentType ?? "delivery"]}>
                        {FULFILLMENT_LABEL[ord.fulfillmentType ?? "delivery"]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-clay-dark">
                      {formatPrice(ord.total)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-[11px] font-semibold text-charcoal-muted">
                          {PAYMENT_METHOD_LABEL[ord.paymentMethod]}
                        </span>
                        <Badge className={PAYMENT_STATUS_STYLE[ord.paymentStatus]}>
                          {PAYMENT_STATUS_LABEL[ord.paymentStatus]}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={ORDER_STATUS_STYLE[ord.status]}>
                        {ORDER_STATUS_LABEL[ord.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-muted">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openOrder(ord)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>إدارة</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            السابق
          </Button>
          <span className="px-3 text-sm font-bold">
            صفحة {pagination.page} من {pagination.pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </Button>
        </div>
      )}

      {/* Order detail modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-charcoal/55 p-3 backdrop-blur-[2px] sm:p-6">
          <div className="my-4 w-full max-w-2xl rounded-3xl border border-sand-deep bg-cream p-5 shadow-2xl sm:p-7">
            <div className="mb-4 flex items-start justify-between border-b border-sand-deep pb-3">
              <div>
                <h2 className="font-mono text-xl font-extrabold text-charcoal" dir="ltr">
                  {selectedOrder.orderNumber}
                </h2>
                <p className="mt-0.5 text-xs text-charcoal-muted">
                  {formatDateTime(selectedOrder.createdAt)} •{" "}
                  {PAYMENT_METHOD_LABEL[selectedOrder.paymentMethod]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-sand"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Badges */}
              <div className="flex flex-wrap gap-2">
                <Badge className={ORDER_STATUS_STYLE[selectedOrder.status]}>
                  {ORDER_STATUS_LABEL[selectedOrder.status]}
                </Badge>
                <Badge className={PAYMENT_STATUS_STYLE[selectedOrder.paymentStatus]}>
                  {PAYMENT_STATUS_LABEL[selectedOrder.paymentStatus]}
                </Badge>
                <Badge className={FULFILLMENT_STYLE[selectedOrder.fulfillmentType ?? "delivery"]}>
                  {FULFILLMENT_LABEL[selectedOrder.fulfillmentType ?? "delivery"]}
                </Badge>
                <span className="ms-auto text-lg font-extrabold text-clay-dark">
                  {formatPriceExact(selectedOrder.total)}
                </span>
              </div>

              {/* Customer / Pickup info */}
              <div className="rounded-2xl border border-sand-deep bg-surface p-4 text-sm">
                <p className="font-extrabold text-charcoal">
                  {selectedOrder.customer.name}
                </p>
                <p className="mt-0.5 font-mono text-xs text-charcoal-muted" dir="ltr">
                  {selectedOrder.customer.phone}
                </p>
                {selectedOrder.fulfillmentType === "pickup" ? (
                  <div className="mt-2 space-y-1 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-950">
                    <p className="font-extrabold">استلام من المتجر (رسوم التوصيل: 0)</p>
                    {selectedOrder.pickupDetails?.address && (
                      <p>{selectedOrder.pickupDetails.address}</p>
                    )}
                    {selectedOrder.pickupDetails?.instructions && (
                      <p>{selectedOrder.pickupDetails.instructions}</p>
                    )}
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-charcoal-muted">
                      {[
                        selectedOrder.customer.governorate,
                        selectedOrder.customer.city,
                        selectedOrder.customer.address,
                      ]
                        .filter(Boolean)
                        .join(" — ")}
                    </p>
                    {(selectedOrder.deliveryPercentApplied ?? 0) > 0 && (
                      <p className="mt-1 text-xs font-bold text-clay-dark">
                        نسبة التوصيل المطبقة: {selectedOrder.deliveryPercentApplied}% (
                        {formatPrice(selectedOrder.shipping)})
                      </p>
                    )}
                    {selectedOrder.customer.location && (
                      <a
                        href={
                          selectedOrder.customer.location.mapUrl &&
                          isValidMapUrl(selectedOrder.customer.location.mapUrl)
                            ? selectedOrder.customer.location.mapUrl
                            : buildGoogleMapsUrl(
                                selectedOrder.customer.location.lat,
                                selectedOrder.customer.location.lng,
                              )
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-clay-dark hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>
                          الموقع على الخريطة ({selectedOrder.customer.location.lat.toFixed(4)},{" "}
                          {selectedOrder.customer.location.lng.toFixed(4)})
                        </span>
                      </a>
                    )}
                  </>
                )}
                {selectedOrder.customer.notes && (
                  <p className="mt-2 rounded-xl bg-sand-light p-2 text-xs text-charcoal">
                    ملاحظات: {selectedOrder.customer.notes}
                  </p>
                )}
              </div>

              {/* Items */}
              <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                <h3 className="mb-2 text-xs font-bold text-charcoal-soft">
                  المنتجات
                </h3>
                <ul className="divide-y divide-sand text-sm">
                  {selectedOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${item.variantId}-${idx}`}
                      className="flex justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="font-bold text-charcoal">{item.title}</p>
                        <p className="text-xs text-charcoal-soft">
                          {item.variantLabel} × {item.qty}
                        </p>
                      </div>
                      <span className="font-bold text-charcoal">
                        {formatPrice(item.price * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Payment proof review */}
              {selectedOrder.paymentMethod !== "cod" && (
                <div className="rounded-2xl border border-clay/30 bg-clay-soft/45 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-charcoal">
                      مراجعة التحويل ({PAYMENT_METHOD_LABEL[selectedOrder.paymentMethod]})
                    </h3>
                    {selectedOrder.hasPaymentProof && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={loadingProof}
                        onClick={() => void loadProof()}
                      >
                        <ImageIcon className="h-4 w-4" />
                        <span>{proof ? "تحديث رابط الصورة" : "عرض صورة التحويل"}</span>
                      </Button>
                    )}
                  </div>

                  {selectedOrder.paymentProof && (
                    <p className="mt-1.5 text-xs text-charcoal-muted">
                      رقم المحوّل:{" "}
                      <span className="font-mono font-bold text-charcoal" dir="ltr">
                        {selectedOrder.paymentProof.senderPhone}
                      </span>{" "}
                      • {formatDateTime(selectedOrder.paymentProof.uploadedAt)}
                    </p>
                  )}

                  {!selectedOrder.hasPaymentProof && (
                    <p className="mt-2 text-xs text-charcoal-muted">
                      لم يرفع العميل صورة التحويل بعد.
                    </p>
                  )}

                  {proof && (
                    <div className="mt-3 rounded-xl border border-sand-deep bg-surface p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={proof.url}
                        alt={`إثبات تحويل ${proof.orderNumber}`}
                        className="max-h-80 w-full rounded-lg object-contain"
                      />
                      <a
                        href={proof.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-clay-dark hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>فتح الصورة في نافذة جديدة (رابط مؤقت)</span>
                      </a>
                    </div>
                  )}

                  {selectedOrder.status !== "cancelled" &&
                    selectedOrder.paymentStatus !== "paid" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          loading={mutating}
                          onClick={() => void handlePaymentAction("approve")}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>اعتماد الدفع</span>
                        </Button>
                        {selectedOrder.status === "new" &&
                          selectedOrder.paymentStatus !== "rejected" && (
                            <Button
                              size="sm"
                              variant="danger"
                              loading={mutating}
                              onClick={() => void handlePaymentAction("reject")}
                            >
                              <XCircle className="h-4 w-4" />
                              <span>رفض التحويل</span>
                            </Button>
                          )}
                      </div>
                    )}
                </div>
              )}

              {/* COD mark paid when delivered */}
              {selectedOrder.paymentMethod === "cod" &&
                selectedOrder.status === "delivered" &&
                selectedOrder.paymentStatus === "pending" && (
                  <Button
                    size="sm"
                    loading={mutating}
                    onClick={() => void handlePaymentAction("approve")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>تأكيد تحصيل المبلغ</span>
                  </Button>
                )}

              {/* Note & Status transitions */}
              {selectedOrder.allowedNextStatuses.length > 0 && (
                <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                  <Label htmlFor="order-note">ملاحظة إدارية (اختياري)</Label>
                  <Textarea
                    id="order-note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="اكتب سبب التغيير أو تفاصيل الشحن..."
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedOrder.allowedNextStatuses.map((nextSt) => (
                      <Button
                        key={nextSt}
                        size="sm"
                        variant={nextSt === "cancelled" ? "danger" : "primary"}
                        loading={mutating}
                        onClick={() => void handleStatusChange(nextSt)}
                      >
                        تغيير إلى: {ORDER_STATUS_LABEL[nextSt]}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* History */}
              {selectedOrder.history.length > 0 && (
                <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                  <h3 className="mb-2 text-xs font-bold text-charcoal-soft">
                    سجل التغييرات
                  </h3>
                  <ul className="space-y-1.5 text-xs text-charcoal-muted">
                    {selectedOrder.history.map((h, i) => (
                      <li key={i} className="flex flex-wrap gap-1.5">
                        <span className="font-bold text-charcoal">
                          {ORDER_STATUS_LABEL[h.status]} /{" "}
                          {PAYMENT_STATUS_LABEL[h.paymentStatus]}
                        </span>
                        <span>• {formatDateTime(h.at)}</span>
                        {h.note && <span className="text-clay-dark">— {h.note}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <Suspense fallback={<Spinner />}>
        <AdminOrdersContent />
      </Suspense>
    </AuthGuard>
  );
}
