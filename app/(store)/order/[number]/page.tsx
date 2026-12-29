"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Package,
  Phone,
  Smartphone,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { proofSenderSchema, type ProofSenderInput, type ProofSenderOutput } from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { getGuestOrderToken, saveGuestOrderToken, useAuthStore } from "@/lib/auth-store";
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
import type { PaymentInstructions, PublicOrder, SignedUpload } from "@/types/api";
import type { CloudinaryUploadResult } from "@/lib/upload";
import { Badge, FieldError, Input, Label, Textarea } from "@/components/ui/FormFields";
import { CopyButton, ErrorState, Spinner } from "@/components/ui/StateViews";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ui/ProductImage";
import { ImageUploader } from "@/components/uploads/ImageUploader";

interface OrderResponse {
  order: PublicOrder;
  paymentInstructions: PaymentInstructions;
}

const DELIVERY_TIMELINE = [
  { status: "new", label: "تم استلام الطلب" },
  { status: "confirmed", label: "تم التأكيد" },
  { status: "shipped", label: "اتشحن" },
  { status: "delivered", label: "اتسلّم" },
] as const;

const PICKUP_TIMELINE = [
  { status: "new", label: "تم استلام الطلب" },
  { status: "confirmed", label: "تم التأكيد" },
  { status: "ready_for_pickup", label: "جاهز للاستلام" },
  { status: "delivered", label: "اتسلّم" },
] as const;

const subscribeNoop = () => () => {};

function OrderDetailsContent() {
  const params = useParams<{ number: string }>();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const orderNumber = decodeURIComponent(params.number || "").toUpperCase();
  const urlToken = searchParams.get("t")?.trim() || "";
  const authHydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);

  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const storedToken = useSyncExternalStore(
    subscribeNoop,
    () => getGuestOrderToken(orderNumber) || "",
    () => "",
  );
  const orderToken = urlToken || storedToken;
  const tokenReady = isClient;

  const [uploadedProof, setUploadedProof] = useState<{
    result: CloudinaryUploadResult;
    previewUrl: string;
  } | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  const [showCancel, setShowCancel] = useState(false);
  const [cancelNote, setCancelNote] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (urlToken) {
      saveGuestOrderToken(orderNumber, urlToken);
    }
  }, [orderNumber, urlToken]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProofSenderInput, unknown, ProofSenderOutput>({
    resolver: zodResolver(proofSenderSchema),
    defaultValues: { senderPhone: "" },
  });

  const orderQuery = useQuery({
    queryKey: ["public-order", orderNumber, orderToken, user?.id ?? "guest"],
    enabled: tokenReady && authHydrated && Boolean(orderNumber) && Boolean(orderToken || user),
    queryFn: () =>
      apiFetch<OrderResponse>(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        auth: "optional",
        headers: orderToken ? { "x-order-token": orderToken } : undefined,
      }),
  });

  const submitProof = async (values: ProofSenderOutput) => {
    if (!uploadedProof) {
      toast.error("ارفع صورة التحويل الأول");
      return;
    }

    setSubmittingProof(true);
    try {
      const { result } = uploadedProof;
      const format =
        result.format && ["jpg", "jpeg", "png", "webp"].includes(result.format)
          ? result.format
          : undefined;

      await apiFetch<{ order: PublicOrder }>(
        `/api/orders/${encodeURIComponent(orderNumber)}/proof`,
        {
          method: "POST",
          auth: "optional",
          headers: orderToken ? { "x-order-token": orderToken } : undefined,
          body: {
            publicId: result.public_id,
            version: result.version,
            signature: result.signature,
            ...(format ? { format } : {}),
            senderPhone: values.senderPhone,
          },
        },
      );

      setUploadedProof(null);
      toast.success("تم إرسال صورة التحويل بنجاح — طلبك الآن قيد المراجعة");
      await queryClient.invalidateQueries({ queryKey: ["public-order", orderNumber] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setSubmittingProof(false);
    }
  };

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await apiFetch<{ order: PublicOrder }>(
        `/api/orders/${encodeURIComponent(orderNumber)}/cancel`,
        {
          method: "POST",
          auth: "optional",
          headers: orderToken ? { "x-order-token": orderToken } : undefined,
          body: cancelNote.trim() ? { note: cancelNote.trim() } : {},
        },
      );
      toast.success("تم إلغاء الطلب بنجاح");
      setShowCancel(false);
      setCancelNote("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["public-order", orderNumber] }),
        queryClient.invalidateQueries({ queryKey: ["my-orders"] }),
      ]);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (!tokenReady || !authHydrated) {
    return <Spinner />;
  }

  if (!orderToken && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sand text-clay-dark">
          <Package className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">
          مطلوب رابط الطلب أو تسجيل الدخول
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          لحماية خصوصية بياناتك، افتح الطلب من نفس الرابط اللي وصلك بعد إتمام الطلب أو سجل الدخول لحسابك.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(`/order/${orderNumber}`)}`}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white hover:bg-clay-hover"
          >
            تسجيل الدخول
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-sand-deep bg-surface px-6 text-sm font-semibold text-charcoal"
          >
            العودة للمتجر
          </Link>
        </div>
      </div>
    );
  }

  if (orderQuery.isLoading) {
    return <Spinner label="جاري تحميل تفاصيل طلبك..." />;
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState
          title="تعذر عرض الطلب"
          message={getArabicErrorMessage(
            orderQuery.error,
            "الطلب غير موجود أو رابط الوصول غير صحيح.",
          )}
          onRetry={() => void orderQuery.refetch()}
        />
      </div>
    );
  }

  const { order, paymentInstructions } = orderQuery.data;
  const isPickup = order.fulfillmentType === "pickup";
  const timeline = isPickup ? PICKUP_TIMELINE : DELIVERY_TIMELINE;
  const isTransfer =
    order.paymentMethod === "vodafone_cash" || order.paymentMethod === "instapay";
  const currentStepIdx = timeline.findIndex((s) => s.status === order.status);
  const transferTarget =
    paymentInstructions.method === "vodafone_cash"
      ? paymentInstructions.number
      : paymentInstructions.handle;

  const customerMapHref = order.customer.location
    ? order.customer.location.mapUrl && isValidMapUrl(order.customer.location.mapUrl)
      ? order.customer.location.mapUrl
      : buildGoogleMapsUrl(order.customer.location.lat, order.customer.location.lng)
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero confirmation header */}
      <div className="rounded-3xl border border-sand-deep/80 bg-surface p-6 text-center shadow-xs sm:p-8">
        <div
          className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${
            order.status === "cancelled"
              ? "bg-rose-50 text-rose-600"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {order.status === "cancelled" ? (
            <XCircle className="h-8 w-8" />
          ) : (
            <CheckCircle2 className="h-8 w-8" />
          )}
        </div>
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          {order.status === "cancelled"
            ? "تم إلغاء الطلب"
            : order.status === "ready_for_pickup"
              ? "طلبك جاهز للاستلام من المتجر!"
              : "شكراً لك! تم استلام طلبك"}
        </h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          احتفظ برقم الطلب أو رابط الصفحة لمتابعة الحالة في أي وقت
        </p>

        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-sand-deep bg-sand-light px-4 py-2.5">
          <span className="text-xs font-semibold text-charcoal-muted">رقم الطلب:</span>
          <span className="font-mono text-lg font-extrabold text-clay-dark" dir="ltr">
            {order.orderNumber}
          </span>
          <CopyButton value={order.orderNumber} label="نسخ الرقم" />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Badge className={ORDER_STATUS_STYLE[order.status]}>
            {ORDER_STATUS_LABEL[order.status]}
          </Badge>
          <Badge className={PAYMENT_STATUS_STYLE[order.paymentStatus]}>
            {PAYMENT_STATUS_LABEL[order.paymentStatus]}
          </Badge>
          <Badge className={FULFILLMENT_STYLE[order.fulfillmentType ?? "delivery"]}>
            {FULFILLMENT_LABEL[order.fulfillmentType ?? "delivery"]}
          </Badge>
          <Badge className="border-sand-deep bg-cream text-charcoal">
            {PAYMENT_METHOD_LABEL[order.paymentMethod]}
          </Badge>
        </div>

        {/* Status stepper */}
        {order.status !== "cancelled" && (
          <div className="mt-7 grid grid-cols-4 gap-2">
            {timeline.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div key={step.status} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-colors ${
                      reached
                        ? isPickup
                          ? "bg-teal-700 text-white"
                          : "bg-clay-dark text-white"
                        : "bg-sand text-charcoal-soft"
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-bold sm:text-xs ${
                      reached ? "text-charcoal" : "text-charcoal-soft"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transfer instructions & proof upload */}
      {isTransfer && (
        <section className="mt-6 rounded-3xl border border-clay/30 bg-clay-soft/45 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-clay-dark text-white">
              {order.paymentMethod === "vodafone_cash" ? (
                <Wallet className="h-5 w-5" />
              ) : (
                <Smartphone className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-charcoal">
                {order.paymentMethod === "vodafone_cash"
                  ? "تعليمات التحويل — فودافون كاش"
                  : "تعليمات التحويل — إنستاباي"}
              </h2>
              <p className="mt-0.5 text-xs text-charcoal-muted sm:text-sm">
                {order.paymentStatus === "paid"
                  ? "تم تأكيد استلام التحويل بنجاح."
                  : order.paymentStatus === "under_review"
                    ? "وصلتنا صورة التحويل وجاري مراجعتها من فريقنا."
                    : order.paymentStatus === "rejected"
                      ? "للأسف تم رفض التحويل السابق. تأكد من البيانات وارفع صورة تحويل صحيحة."
                      : "حوّل المبلغ المطلوب بالظبط ثم ارفع لقطة شاشة للتحويل لتأكيد طلبك."}
              </p>
            </div>
          </div>

          {order.paymentStatus !== "paid" && transferTarget && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-sand-deep bg-surface p-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-charcoal-soft">
                    {order.paymentMethod === "vodafone_cash"
                      ? "رقم المحفظة"
                      : "حساب InstaPay"}
                  </p>
                  <p
                    className="mt-0.5 truncate font-mono text-base font-extrabold text-charcoal"
                    dir="ltr"
                  >
                    {transferTarget}
                  </p>
                </div>
                <CopyButton value={transferTarget} />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-sand-deep bg-surface p-4">
                <div>
                  <p className="text-xs font-semibold text-charcoal-soft">
                    المبلغ المطلوب بالظبط
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-clay-dark">
                    {formatPriceExact(order.total)}
                  </p>
                </div>
                <CopyButton value={(order.total / 100).toFixed(2)} label="نسخ المبلغ" />
              </div>
            </div>
          )}

          {order.paymentProof && order.paymentStatus === "under_review" && (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
              <Clock className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">تم استلام صورة التحويل — قيد المراجعة</p>
                <p className="mt-0.5 text-xs">
                  رقم المحوّل: <span dir="ltr" className="font-mono font-bold">{order.paymentProof.senderPhone}</span> •{" "}
                  {formatDateTime(order.paymentProof.uploadedAt)}
                </p>
              </div>
            </div>
          )}

          {order.canUploadProof && (
            <form
              onSubmit={handleSubmit(submitProof)}
              className="mt-5 space-y-4 rounded-2xl border border-sand-deep bg-surface p-4 sm:p-5"
              noValidate
            >
              <div>
                <Label required>صورة التحويل (Screenshot)</Label>
                {uploadedProof ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadedProof.previewUrl}
                      alt="معاينة صورة التحويل"
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-emerald-900">
                        تم رفع الصورة بنجاح
                      </p>
                      <p className="text-xs text-emerald-800">
                        اكتب رقم الموبايل المحوّل منه واضغط إرسال
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        URL.revokeObjectURL(uploadedProof.previewUrl);
                        setUploadedProof(null);
                      }}
                    >
                      تغيير
                    </Button>
                  </div>
                ) : (
                  <ImageUploader
                    label="اضغط لاختيار صورة التحويل"
                    helperText="صورة واضحة يظهر فيها المبلغ والرقم — JPG/PNG/WEBP أقل من 5 ميجا"
                    getSignature={() =>
                      apiFetch<SignedUpload>(
                        `/api/orders/${encodeURIComponent(order.orderNumber)}/proof-signature`,
                        {
                          method: "POST",
                          auth: "optional",
                          headers: orderToken
                            ? { "x-order-token": orderToken }
                            : undefined,
                        },
                      )
                    }
                    onUploaded={(result, previewUrl) =>
                      setUploadedProof({ result, previewUrl })
                    }
                  />
                )}
              </div>

              <div>
                <Label htmlFor="sender-phone" required>
                  الرقم اللي حوّلت منه
                </Label>
                <Input
                  id="sender-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  placeholder="01012345678"
                  invalid={Boolean(errors.senderPhone)}
                  className="text-start"
                  {...register("senderPhone")}
                />
                <FieldError message={errors.senderPhone?.message} />
              </div>

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={submittingProof}
                disabled={!uploadedProof || submittingProof}
              >
                إرسال إثبات التحويل
              </Button>
            </form>
          )}
        </section>
      )}

      {/* Order items & customer info */}
      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6 md:col-span-7">
          <h2 className="mb-4 text-base font-extrabold text-charcoal">
            المنتجات ({order.items.reduce((sum, i) => sum + i.qty, 0)})
          </h2>
          <ul className="divide-y divide-sand">
            {order.items.map((item, idx) => (
              <li
                key={`${item.productId}-${item.variantId}-${idx}`}
                className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
              >
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-sand-light">
                  <ProductImage
                    publicId={item.imagePublicId}
                    alt={item.title}
                    sizes="56px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-bold text-charcoal">
                    {item.title}
                  </p>
                  <p className="text-xs text-charcoal-soft">
                    {item.variantLabel} • الكمية: {item.qty}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-extrabold text-charcoal">
                  {formatPrice(item.price * item.qty)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2 border-t border-sand pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal-muted">المجموع الفرعي</dt>
              <dd className="font-bold">{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal-muted">
                {isPickup
                  ? "الاستلام من المتجر"
                  : (order.deliveryPercentApplied ?? 0) > 0
                    ? `التوصيل (${order.deliveryPercentApplied}%)`
                    : "الشحن"}
              </dt>
              <dd className="font-bold">
                {order.shipping === 0 ? (
                  <span className="text-emerald-700">مجاني</span>
                ) : (
                  formatPrice(order.shipping)
                )}
              </dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>الخصم</dt>
                <dd className="font-bold">-{formatPrice(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-sand pt-3 text-base">
              <dt className="font-extrabold text-charcoal">الإجمالي</dt>
              <dd className="font-extrabold text-clay-dark">
                {formatPrice(order.total)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-4 md:col-span-5">
          {isPickup ? (
            <div className="rounded-3xl border border-teal-200 bg-teal-50/70 p-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-teal-950">
                <Store className="h-4 w-4 text-teal-700" />
                <span>بيانات الاستلام من المتجر</span>
              </h2>
              <div className="space-y-1.5 text-sm text-teal-950/90">
                <p className="font-bold">{order.customer.name}</p>
                <p className="flex items-center gap-1.5 font-mono text-xs" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-teal-700" />
                  <span>{order.customer.phone}</span>
                </p>
                {order.pickupDetails?.address && (
                  <p className="pt-1 font-semibold">{order.pickupDetails.address}</p>
                )}
                {order.pickupDetails?.phone && (
                  <p className="text-xs" dir="ltr">
                    هاتف المتجر: {order.pickupDetails.phone}
                  </p>
                )}
                {order.pickupDetails?.instructions && (
                  <p className="rounded-xl bg-surface/80 p-2.5 text-xs text-teal-950">
                    {order.pickupDetails.instructions}
                  </p>
                )}
                {order.customer.notes && (
                  <p className="rounded-xl bg-surface/80 p-2.5 text-xs text-charcoal">
                    ملاحظاتك: {order.customer.notes}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-sand-deep/75 bg-surface p-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-charcoal">
                <MapPin className="h-4 w-4 text-clay" />
                <span>بيانات التوصيل</span>
              </h2>
              <div className="space-y-1.5 text-sm text-charcoal-muted">
                <p className="font-bold text-charcoal">{order.customer.name}</p>
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-clay" />
                  <span>{order.customer.phone}</span>
                </p>
                {(order.customer.governorate || order.customer.city) && (
                  <p>
                    {[order.customer.governorate, order.customer.city]
                      .filter(Boolean)
                      .join(" — ")}
                  </p>
                )}
                {order.customer.address && <p>{order.customer.address}</p>}
                {customerMapHref && (
                  <a
                    href={customerMapHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-clay-dark hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>عرض الموقع على الخريطة</span>
                  </a>
                )}
                {order.customer.notes && (
                  <p className="rounded-xl bg-sand-light p-2.5 text-xs text-charcoal">
                    ملاحظات: {order.customer.notes}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Cancel Order */}
          {order.canCancel && (
            <div className="rounded-3xl border border-rose-200 bg-rose-50/50 p-5">
              {showCancel ? (
                <div className="space-y-3">
                  <Label htmlFor="cancel-note" className="text-xs">
                    سبب الإلغاء (اختياري)
                  </Label>
                  <Textarea
                    id="cancel-note"
                    rows={2}
                    value={cancelNote}
                    onChange={(e) => setCancelNote(e.target.value)}
                    placeholder="مثال: غيرت رأيي أو سأطلب منتج آخر"
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="danger"
                      size="sm"
                      loading={cancelling}
                      onClick={() => void handleCancelOrder()}
                    >
                      تأكيد الإلغاء
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCancel(false)}
                    >
                      تراجع
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-rose-900">
                    هل ترغب في إلغاء هذا الطلب؟
                  </p>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setShowCancel(true)}
                  >
                    إلغاء الطلب
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="rounded-3xl border border-sand-deep/75 bg-surface p-5">
            <h2 className="mb-2 text-sm font-extrabold text-charcoal">
              تاريخ الطلب
            </h2>
            <p className="text-xs text-charcoal-muted">
              {formatDateTime(order.createdAt)}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-sand text-sm font-bold text-charcoal hover:bg-sand-deep"
              >
                متابعة التسوق
              </Link>
              {user && (
                <Link
                  href="/account/orders"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-sand-deep text-sm font-semibold text-charcoal hover:border-clay"
                >
                  كل طلباتي
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <OrderDetailsContent />
    </Suspense>
  );
}
