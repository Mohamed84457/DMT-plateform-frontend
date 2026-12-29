"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Banknote,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkoutSchema,
  type CheckoutFormInput,
  type CheckoutFormOutput,
} from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useCartStore } from "@/lib/cart-store";
import { saveGuestOrderToken, useAuthStore } from "@/lib/auth-store";
import { formatPrice, formatShippingLabel } from "@/lib/format";
import type {
  CheckoutQuote,
  PaymentMethod,
  Profile,
  PublicOrder,
  PublicSettings,
} from "@/types/api";
import { Button } from "@/components/ui/Button";
import {
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/FormFields";
import { ProductImage } from "@/components/ui/ProductImage";
import { EmptyState, Spinner } from "@/components/ui/StateViews";
import { LocationPicker } from "@/components/store/LocationPicker";

const checkoutIdempotencyKeys = new Map<string, string>();

function getCheckoutIdempotencyKey(payloadSig: string): string {
  const existing = checkoutIdempotencyKeys.get(payloadSig);
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  checkoutIdempotencyKeys.set(payloadSig, generated);
  return generated;
}

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const hydrated = useCartStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormInput, unknown, CheckoutFormOutput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fulfillmentType: "delivery",
      name: "",
      phone: "",
      governorate: "",
      city: "",
      address: "",
      location: null,
      notes: "",
      paymentMethod: "cod",
    },
  });

  const fulfillmentType = useWatch({ control, name: "fulfillmentType" });
  const selectedGov = useWatch({ control, name: "governorate" });
  const selectedPayment = useWatch({ control, name: "paymentMethod" });
  const location = useWatch({ control, name: "location" }) ?? null;
  const isPickup = fulfillmentType === "pickup";

  const settingsQuery = useQuery({
    queryKey: ["public-settings"],
    queryFn: () =>
      apiFetch<{ settings: PublicSettings }>("/api/settings/public", {
        auth: "none",
      }),
  });

  const profileQuery = useQuery({
    queryKey: ["my-profile"],
    enabled: Boolean(user),
    queryFn: () =>
      apiFetch<{ profile: Profile }>("/api/me/profile", { auth: "required" }),
  });

  const quoteQuery = useQuery({
    queryKey: ["checkout-quote", items, fulfillmentType, isPickup ? "" : selectedGov],
    enabled: hydrated && items.length > 0,
    queryFn: () =>
      apiFetch<{ quote: CheckoutQuote }>("/api/checkout/quote", {
        method: "POST",
        auth: "none",
        body: {
          fulfillmentType,
          items,
          ...(!isPickup && selectedGov ? { governorate: selectedGov } : {}),
        },
      }),
    staleTime: 10_000,
  });

  const settings = settingsQuery.data?.settings;
  const pickupEnabled = Boolean(settings?.pickup?.enabled);
  const availableMethods: Array<{
    value: PaymentMethod;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [];

  if (settings?.payments.cod.enabled) {
    availableMethods.push({
      value: "cod",
      title: isPickup ? "الدفع عند الاستلام بالمتجر" : "الدفع عند الاستلام",
      desc: isPickup
        ? "ادفع كاش لما تيجي تستلم طلبك من المتجر"
        : "ادفع كاش للمندوب لما تستلم طلبك",
      icon: Banknote,
    });
  }
  if (settings?.payments.vodafoneCash.enabled) {
    availableMethods.push({
      value: "vodafone_cash",
      title: "فودافون كاش",
      desc: "حوّل المبلغ وارفع صورة التحويل بعد تأكيد الطلب",
      icon: Wallet,
    });
  }
  if (settings?.payments.instapay.enabled) {
    availableMethods.push({
      value: "instapay",
      title: "إنستاباي (InstaPay)",
      desc: "تحويل فوري ثم رفع لقطة شاشة لتأكيد الدفع",
      icon: Smartphone,
    });
  }

  // Fallback to delivery if pickup gets disabled in settings
  useEffect(() => {
    if (settings && isPickup && !settings.pickup?.enabled) {
      setValue("fulfillmentType", "delivery");
    }
  }, [settings, isPickup, setValue]);

  // Ensure default payment method is one that is enabled
  useEffect(() => {
    if (!settings || availableMethods.length === 0) return;
    if (!availableMethods.some((m) => m.value === selectedPayment)) {
      setValue("paymentMethod", availableMethods[0].value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, selectedPayment, setValue]);

  // Auto-fill default name / phone / address for logged-in user
  useEffect(() => {
    if (user) {
      setValue("name", user.name);
    }
  }, [user, setValue]);

  useEffect(() => {
    const profile = profileQuery.data?.profile;
    if (!profile) return;
    const defaultAddr =
      profile.addresses.find((a) => a.isDefault) ?? profile.addresses[0];
    if (defaultAddr) {
      setValue("name", defaultAddr.recipientName);
      setValue("phone", defaultAddr.phone);
      setValue("governorate", defaultAddr.governorate);
      setValue("city", defaultAddr.city);
      setValue("address", defaultAddr.address);
      if (defaultAddr.notes) setValue("notes", defaultAddr.notes);
      if (defaultAddr.location) setValue("location", defaultAddr.location);
    } else if (profile.phone) {
      setValue("phone", profile.phone);
    }
  }, [profileQuery.data, setValue]);

  const applySavedAddress = (addr: Profile["addresses"][number]) => {
    setValue("fulfillmentType", "delivery", { shouldValidate: true });
    setValue("name", addr.recipientName, { shouldValidate: true });
    setValue("phone", addr.phone, { shouldValidate: true });
    setValue("governorate", addr.governorate, { shouldValidate: true });
    setValue("city", addr.city, { shouldValidate: true });
    setValue("address", addr.address, { shouldValidate: true });
    setValue("notes", addr.notes ?? "");
    setValue("location", addr.location ?? null);
    toast.success(`تم اختيار عنوان "${addr.label}"`);
  };

  const onSubmit = async (values: CheckoutFormOutput) => {
    setSubmitError(null);
    const pickupOrder = values.fulfillmentType === "pickup";

    const cleanLocation =
      !pickupOrder && values.location
        ? {
            lat: values.location.lat,
            lng: values.location.lng,
            ...(values.location.mapUrl?.trim()
              ? { mapUrl: values.location.mapUrl.trim() }
              : {}),
          }
        : undefined;

    const payload = {
      fulfillmentType: values.fulfillmentType,
      customer: {
        name: values.name,
        phone: values.phone,
        ...(!pickupOrder
          ? {
              governorate: values.governorate,
              city: values.city,
              address: values.address,
              ...(cleanLocation ? { location: cleanLocation } : {}),
            }
          : {}),
        ...(values.notes ? { notes: values.notes } : {}),
      },
      items,
      paymentMethod: values.paymentMethod,
      clearCart: true,
    };

    const payloadSig = JSON.stringify(payload);
    const idempotencyKey = getCheckoutIdempotencyKey(payloadSig);

    try {
      const res = await apiFetch<{
        order: PublicOrder;
        accessToken?: string;
      }>("/api/orders", {
        method: "POST",
        auth: "optional",
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
        body: payload,
      });
      checkoutIdempotencyKeys.delete(payloadSig);

      if (res.accessToken) {
        saveGuestOrderToken(res.order.orderNumber, res.accessToken);
      }

      // Server already cleared ordered qty when clearCart=true; clear local store too
      useCartStore.getState().clear();

      toast.success(`تم تسجيل طلبك بنجاح! رقم الطلب ${res.order.orderNumber}`);

      const tokenQuery = res.accessToken
        ? `?t=${encodeURIComponent(res.accessToken)}`
        : "";
      router.replace(
        `/order/${encodeURIComponent(res.order.orderNumber)}${tokenQuery}`,
      );
    } catch (err) {
      setSubmitError(getArabicErrorMessage(err));
      void quoteQuery.refetch();
    }
  };

  if (!hydrated || settingsQuery.isLoading) {
    return <Spinner label="جاري تجهيز صفحة إتمام الطلب..." />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="السلة فاضية"
          description="أضف منتجات للسلة الأول عشان تقدر تكمل طلبك."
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
  const addresses = profileQuery.data?.profile.addresses ?? [];
  const pickupInfo = quote?.pickup ?? settings?.pickup;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            إتمام الطلب
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            خطوة واحدة فقط — مش محتاج حساب لإتمام طلبك
          </p>
        </div>
        <Link
          href="/cart"
          className="text-sm font-bold text-clay-dark hover:underline"
        >
          تعديل السلة
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Form Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Fulfillment Toggle */}
            {pickupEnabled && (
              <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
                <h2 className="mb-4 text-lg font-extrabold text-charcoal">
                  طريقة الاستلام
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setValue("fulfillmentType", "delivery")}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-start transition-all ${
                      !isPickup
                        ? "border-clay-dark bg-clay-soft/60 ring-1 ring-clay/25"
                        : "border-sand-deep bg-cream/60 hover:border-clay/50"
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-clay-dark shadow-xs">
                      <Truck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-charcoal">
                        توصيل للعنوان
                      </p>
                      <p className="text-xs text-charcoal-muted">
                        {settings?.shipping.mode === "percent" &&
                        settings.shipping.deliveryPercent > 0
                          ? `رسوم التوصيل ${settings.shipping.deliveryPercent}%`
                          : "توصيل سريع لباب البيت"}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setValue("fulfillmentType", "pickup")}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-start transition-all ${
                      isPickup
                        ? "border-teal-600 bg-teal-50/75 ring-1 ring-teal-500/25"
                        : "border-sand-deep bg-cream/60 hover:border-teal-400"
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-teal-700 shadow-xs">
                      <Store className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-charcoal">
                        استلام من المتجر
                      </p>
                      <p className="text-xs font-bold text-teal-800">
                        مجاناً — بدون رسوم توصيل
                      </p>
                    </div>
                  </button>
                </div>
              </section>
            )}

            {/* Saved addresses quick picker (only for delivery) */}
            {!isPickup && addresses.length > 0 && (
              <div className="rounded-3xl border border-sand-deep/75 bg-surface p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-charcoal">
                  <MapPin className="h-4 w-4 text-clay" />
                  <span>عناوينك المحفوظة</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {addresses.map((addr, idx) => (
                    <button
                      key={addr._id ?? idx}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="cursor-pointer rounded-xl border border-sand-deep bg-sand-light px-3.5 py-2 text-xs font-bold text-charcoal transition-colors hover:border-clay hover:bg-clay-soft"
                    >
                      {addr.label} — {addr.governorate}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Customer & Delivery / Pickup Details */}
            <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
              <h2 className="mb-4 text-lg font-extrabold text-charcoal">
                {isPickup ? "1. بيانات الاستلام" : "1. بيانات التوصيل"}
              </h2>

              {isPickup && pickupInfo && (
                <div className="mb-5 space-y-1.5 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
                  <p className="flex items-center gap-2 font-extrabold">
                    <Store className="h-4 w-4 text-teal-700" />
                    <span>عنوان الاستلام من المتجر</span>
                  </p>
                  {pickupInfo.address && <p>{pickupInfo.address}</p>}
                  {pickupInfo.phone && (
                    <p className="flex items-center gap-1.5 font-mono text-xs" dir="ltr">
                      <Phone className="h-3.5 w-3.5 text-teal-700" />
                      <span>{pickupInfo.phone}</span>
                    </p>
                  )}
                  {pickupInfo.instructions && (
                    <p className="pt-1 text-xs text-teal-900">
                      {pickupInfo.instructions}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="co-name" required>
                    الاسم بالكامل
                  </Label>
                  <Input
                    id="co-name"
                    autoComplete="name"
                    placeholder="مثال: محمود أحمد"
                    invalid={Boolean(errors.name)}
                    {...register("name")}
                  />
                  <FieldError message={errors.name?.message} />
                </div>

                <div className={isPickup ? "sm:col-span-2" : ""}>
                  <Label htmlFor="co-phone" required>
                    رقم الموبايل
                  </Label>
                  <Input
                    id="co-phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    placeholder="01012345678"
                    invalid={Boolean(errors.phone)}
                    className="text-start"
                    {...register("phone")}
                  />
                  <FieldError message={errors.phone?.message} />
                </div>

                {!isPickup && (
                  <>
                    <div>
                      <Label htmlFor="co-gov" required>
                        المحافظة
                      </Label>
                      <Select
                        id="co-gov"
                        invalid={Boolean(errors.governorate)}
                        {...register("governorate")}
                      >
                        <option value="">اختار المحافظة</option>
                        {settings?.shipping.governorates.map((gov) => (
                          <option key={gov.name} value={gov.name}>
                            {settings.shipping.mode === "percent"
                              ? gov.name
                              : `${gov.name} — ${formatPrice(gov.fee)}`}
                          </option>
                        ))}
                      </Select>
                      <FieldError message={errors.governorate?.message} />
                    </div>

                    <div className="sm:col-span-2">
                      <Label htmlFor="co-city" required>
                        المدينة / المنطقة
                      </Label>
                      <Input
                        id="co-city"
                        placeholder="مثال: مدينة نصر، المعادي، سموحة..."
                        invalid={Boolean(errors.city)}
                        {...register("city")}
                      />
                      <FieldError message={errors.city?.message} />
                    </div>

                    <div className="sm:col-span-2">
                      <Label htmlFor="co-address" required>
                        العنوان بالتفصيل
                      </Label>
                      <Input
                        id="co-address"
                        autoComplete="street-address"
                        placeholder="اسم الشارع، رقم العمارة، الدور، الشقة، علامة مميزة"
                        invalid={Boolean(errors.address)}
                        {...register("address")}
                      />
                      <FieldError message={errors.address?.message} />
                    </div>

                    <div className="sm:col-span-2">
                      <LocationPicker
                        value={location}
                        onChange={(next) => setValue("location", next)}
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <Label htmlFor="co-notes">
                    {isPickup ? "ملاحظات (اختياري - مثل ميعاد الحضور)" : "ملاحظات للمندوب (اختياري)"}
                  </Label>
                  <Textarea
                    id="co-notes"
                    rows={2}
                    placeholder={
                      isPickup
                        ? "مثال: هاجي أستلم الطلب الساعة 5 مساءً"
                        : "مثال: الاتصال قبل التوصيل بنصف ساعة"
                    }
                    invalid={Boolean(errors.notes)}
                    {...register("notes")}
                  />
                  <FieldError message={errors.notes?.message} />
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
              <h2 className="mb-4 text-lg font-extrabold text-charcoal">
                2. طريقة الدفع
              </h2>

              {availableMethods.length === 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
                  لا توجد طرق دفع مفعلة حالياً في إعدادات المتجر.
                </div>
              ) : (
                <div className="space-y-3">
                  {availableMethods.map(({ value, title, desc, icon: Icon }) => {
                    const active = selectedPayment === value;
                    return (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all ${
                          active
                            ? "border-clay-dark bg-clay-soft/60 ring-1 ring-clay/25"
                            : "border-sand-deep bg-cream/60 hover:border-clay/50"
                        }`}
                      >
                        <input
                          type="radio"
                          value={value}
                          className="mt-1 h-4 w-4 accent-clay-dark"
                          {...register("paymentMethod")}
                        />
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-clay-dark shadow-xs">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-charcoal">
                            {title}
                          </p>
                          <p className="mt-0.5 text-xs text-charcoal-muted">{desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
              <FieldError message={errors.paymentMethod?.message} />
            </section>
          </div>

          {/* Summary column */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-sand-deep/75 bg-surface p-5 shadow-xs sm:p-6">
              <h2 className="mb-4 text-lg font-extrabold text-charcoal">
                3. مراجعة الطلب
              </h2>

              {submitError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold leading-relaxed text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {quote && quote.issues.length > 0 && (
                <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
                  <ul className="list-disc space-y-1 ps-4">
                    {quote.issues.map((issue, idx) => (
                      <li key={idx}>{issue.message}</li>
                    ))}
                  </ul>
                  <Link href="/cart" className="mt-2 inline-block font-bold underline">
                    رجوع لتعديل السلة
                  </Link>
                </div>
              )}

              {quote ? (
                <>
                  <ul className="max-h-72 space-y-3 overflow-y-auto border-b border-sand pb-4">
                    {quote.items.map((item) => (
                      <li
                        key={`${item.productId}:${item.variantId}`}
                        className="flex items-center gap-3"
                      >
                        <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-sand-light">
                          <ProductImage
                            publicId={item.imagePublicId}
                            alt={item.title}
                            sizes="48px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm font-bold text-charcoal">
                            {item.title}
                          </p>
                          <p className="text-xs text-charcoal-soft">
                            {item.variantLabel} × {item.qty}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-charcoal">
                          {formatPrice(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 space-y-2.5 border-b border-sand pb-4 text-sm">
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
                          governorate: isPickup ? null : selectedGov,
                        })}
                      </dt>
                      <dd className="font-bold text-charcoal">
                        {quote.shipping === 0 ? (
                          <span className="text-emerald-700">مجاني</span>
                        ) : (
                          formatPrice(quote.shipping)
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-base font-extrabold text-charcoal">
                      الإجمالي المطلوب
                    </span>
                    <span className="text-2xl font-extrabold text-clay-dark">
                      {formatPrice(quote.total)}
                    </span>
                  </div>
                </>
              ) : (
                <Spinner label="جاري حساب الإجمالي..." />
              )}

              <Button
                type="submit"
                size="lg"
                fullWidth
                loading={isSubmitting}
                disabled={
                  !quote ||
                  !quote.isValid ||
                  availableMethods.length === 0 ||
                  isSubmitting
                }
                className="mt-6"
              >
                تأكيد الطلب
              </Button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-charcoal-soft">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>الأسعار والمخزون بيتم مراجعتهم تلقائياً عند التأكيد</span>
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
