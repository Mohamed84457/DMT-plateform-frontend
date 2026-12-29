"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { egpStringToPiasters, piastersToEgpString, toLatinDigits } from "@/lib/format";
import type { AdminSettings, ShippingMode } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/FormFields";
import { ErrorState, Spinner } from "@/components/ui/StateViews";

interface GovDraft {
  name: string;
  feeEgp: string;
  enabled: boolean;
}

function AdminSettingsContent() {
  const query = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () =>
      apiFetch<{ settings: AdminSettings }>("/api/admin/settings", {
        auth: "required",
      }),
  });

  if (query.isLoading) return <Spinner />;
  if (query.isError || !query.data) {
    return (
      <ErrorState
        message={getArabicErrorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <AdminSettingsForm
      key={query.data.settings.updatedAt ?? "settings"}
      initial={query.data.settings}
    />
  );
}

function AdminSettingsForm({ initial }: { initial: AdminSettings }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState(initial.store.name || "");
  const [storeDesc, setStoreDesc] = useState(initial.store.description || "");
  const [storePhone, setStorePhone] = useState(initial.store.phone || "");
  const [storeWhatsapp, setStoreWhatsapp] = useState(initial.store.whatsapp || "");
  const [storeEmail, setStoreEmail] = useState(initial.store.email || "");
  const [storeAddress, setStoreAddress] = useState(initial.store.address || "");

  const [shippingMode, setShippingMode] = useState<ShippingMode>(
    initial.shipping.mode || "fixed",
  );
  const [deliveryPercent, setDeliveryPercent] = useState(
    String(initial.shipping.deliveryPercent ?? 0),
  );
  const [defaultFeeEgp, setDefaultFeeEgp] = useState(
    piastersToEgpString(initial.shipping.defaultFee),
  );
  const [freeThresholdEgp, setFreeThresholdEgp] = useState(
    piastersToEgpString(initial.shipping.freeShippingThreshold),
  );
  const [governorates, setGovernorates] = useState<GovDraft[]>(
    initial.shipping.governorates.map((g) => ({
      name: g.name,
      feeEgp: piastersToEgpString(g.fee),
      enabled: g.enabled,
    })),
  );

  const [pickupEnabled, setPickupEnabled] = useState(
    Boolean(initial.pickup?.enabled),
  );
  const [pickupAddress, setPickupAddress] = useState(
    initial.pickup?.address || "",
  );
  const [pickupPhone, setPickupPhone] = useState(initial.pickup?.phone || "");
  const [pickupInstructions, setPickupInstructions] = useState(
    initial.pickup?.instructions || "",
  );

  const [codEnabled, setCodEnabled] = useState(initial.payments.cod.enabled);
  const [vfEnabled, setVfEnabled] = useState(initial.payments.vodafoneCash.enabled);
  const [vfNumber, setVfNumber] = useState(initial.payments.vodafoneCash.number || "");
  const [ipEnabled, setIpEnabled] = useState(initial.payments.instapay.enabled);
  const [ipHandle, setIpHandle] = useState(initial.payments.instapay.handle || "");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const defaultFee = egpStringToPiasters(defaultFeeEgp);
    if (!Number.isFinite(defaultFee) || defaultFee < 0) {
      toast.error("سعر الشحن الافتراضي غير صحيح");
      return;
    }

    const freeShippingThreshold = freeThresholdEgp.trim()
      ? egpStringToPiasters(freeThresholdEgp)
      : null;

    if (
      freeShippingThreshold !== null &&
      (!Number.isFinite(freeShippingThreshold) || freeShippingThreshold < 0)
    ) {
      toast.error("حد الشحن المجاني غير صحيح");
      return;
    }

    const parsedPercent = Number(toLatinDigits(deliveryPercent).trim() || "0");
    if (!Number.isFinite(parsedPercent) || parsedPercent < 0 || parsedPercent > 100) {
      toast.error("نسبة التوصيل لازم تكون رقم بين 0 و 100");
      return;
    }
    const roundedPercent = Math.round(parsedPercent * 100) / 100;

    const govPayload = governorates.map((g) => ({
      name: g.name,
      fee: Math.max(0, egpStringToPiasters(g.feeEgp) || 0),
      enabled: g.enabled,
    }));

    setSaving(true);
    try {
      await apiFetch("/api/admin/settings", {
        method: "PATCH",
        auth: "required",
        body: {
          store: {
            name: storeName.trim(),
            description: storeDesc.trim(),
            phone: storePhone.trim(),
            whatsapp: storeWhatsapp.trim(),
            email: storeEmail.trim(),
            address: storeAddress.trim(),
          },
          shipping: {
            mode: shippingMode,
            deliveryPercent: roundedPercent,
            defaultFee,
            freeShippingThreshold,
            governorates: govPayload,
          },
          pickup: {
            enabled: pickupEnabled,
            address: pickupAddress.trim(),
            phone: pickupPhone.trim(),
            instructions: pickupInstructions.trim(),
          },
          payments: {
            cod: { enabled: codEnabled },
            vodafoneCash: { enabled: vfEnabled, number: vfNumber.trim() },
            instapay: { enabled: ipEnabled, handle: ipHandle.trim() },
          },
        },
      });
      toast.success("تم حفظ إعدادات المتجر بنجاح");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-settings"] }),
        queryClient.invalidateQueries({ queryKey: ["public-settings"] }),
      ]);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            إعدادات المتجر
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            بيانات المتجر، طرق الدفع، وأسعار الشحن لكل المحافظات (بالجنيه)
          </p>
        </div>
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" />
          <span>حفظ الإعدادات</span>
        </Button>
      </div>

      {/* Store Info */}
      <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold text-charcoal">
          بيانات المتجر
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="st-name" required>
              اسم المتجر
            </Label>
            <Input
              id="st-name"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="st-phone">رقم الهاتف</Label>
            <Input
              id="st-phone"
              dir="ltr"
              value={storePhone}
              onChange={(e) => setStorePhone(e.target.value)}
              className="text-start"
            />
          </div>
          <div>
            <Label htmlFor="st-wa">رقم الواتساب</Label>
            <Input
              id="st-wa"
              dir="ltr"
              value={storeWhatsapp}
              onChange={(e) => setStoreWhatsapp(e.target.value)}
              placeholder="01012345678"
              className="text-start"
            />
          </div>
          <div>
            <Label htmlFor="st-email">البريد الإلكتروني</Label>
            <Input
              id="st-email"
              type="email"
              dir="ltr"
              value={storeEmail}
              onChange={(e) => setStoreEmail(e.target.value)}
              className="text-start"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="st-address">العنوان</Label>
            <Input
              id="st-address"
              value={storeAddress}
              onChange={(e) => setStoreAddress(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="st-desc">وصف المتجر</Label>
            <Textarea
              id="st-desc"
              rows={2}
              value={storeDesc}
              onChange={(e) => setStoreDesc(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Payments */}
      <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold text-charcoal">
          طرق الدفع
        </h2>
        <div className="space-y-4">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-sand-deep bg-cream p-4">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
              className="h-4 w-4 accent-clay-dark"
            />
            <span className="text-sm font-extrabold text-charcoal">
              تفعيل الدفع عند الاستلام (COD)
            </span>
          </label>

          <div className="space-y-3 rounded-2xl border border-sand-deep bg-cream p-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={vfEnabled}
                onChange={(e) => setVfEnabled(e.target.checked)}
                className="h-4 w-4 accent-clay-dark"
              />
              <span className="text-sm font-extrabold text-charcoal">
                تفعيل فودافون كاش
              </span>
            </label>
            <div className="max-w-xs">
              <Label htmlFor="st-vf">رقم محفظة فودافون كاش</Label>
              <Input
                id="st-vf"
                dir="ltr"
                value={vfNumber}
                onChange={(e) => setVfNumber(e.target.value)}
                placeholder="01012345678"
                className="text-start"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-sand-deep bg-cream p-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={ipEnabled}
                onChange={(e) => setIpEnabled(e.target.checked)}
                className="h-4 w-4 accent-clay-dark"
              />
              <span className="text-sm font-extrabold text-charcoal">
                تفعيل إنستاباي (InstaPay)
              </span>
            </label>
            <div className="max-w-xs">
              <Label htmlFor="st-ip">حساب InstaPay (IPA)</Label>
              <Input
                id="st-ip"
                dir="ltr"
                value={ipHandle}
                onChange={(e) => setIpHandle(e.target.value)}
                placeholder="name@instapay"
                className="text-start"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Store Pickup */}
      <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
        <h2 className="mb-1 text-lg font-extrabold text-charcoal">
          الاستلام من المتجر (Store Pickup)
        </h2>
        <p className="mb-4 text-xs text-charcoal-muted">
          عند اختيار الاستلام من المتجر في صفحة الطلب تكون رسوم التوصيل والنسبة دائماً 0 جنيه.
        </p>

        <div className="space-y-4">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
            <input
              type="checkbox"
              checked={pickupEnabled}
              onChange={(e) => setPickupEnabled(e.target.checked)}
              className="h-4 w-4 accent-teal-700"
            />
            <span className="text-sm font-extrabold text-teal-950">
              تفعيل خيار الاستلام من المتجر للعملاء
            </span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="pk-address">عنوان الاستلام (اختياري — يستخدم عنوان المتجر لو فارغ)</Label>
              <Input
                id="pk-address"
                maxLength={300}
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder={storeAddress || "مثال: 15 شارع التحرير، القاهرة"}
              />
            </div>
            <div>
              <Label htmlFor="pk-phone">رقم تليفون الاستلام (اختياري)</Label>
              <Input
                id="pk-phone"
                dir="ltr"
                maxLength={30}
                value={pickupPhone}
                onChange={(e) => setPickupPhone(e.target.value)}
                placeholder={storePhone || "01012345678"}
                className="text-start"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pk-instructions">تعليمات ومواعيد الاستلام</Label>
              <Textarea
                id="pk-instructions"
                rows={2}
                maxLength={500}
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="مثال: يومياً من 10 صباحاً حتى 8 مساءً، أحضر رقم الطلب معك."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Shipping */}
      <section className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-extrabold text-charcoal">
          التوصيل وأسعار الشحن (بالجنيه المصري)
        </h2>

        {/* Mode selector */}
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setShippingMode("fixed")}
            className={`cursor-pointer rounded-2xl border p-4 text-start transition-all ${
              shippingMode === "fixed"
                ? "border-clay-dark bg-clay-soft/60 ring-1 ring-clay/25"
                : "border-sand-deep bg-cream/60 hover:border-clay/50"
            }`}
          >
            <p className="text-sm font-extrabold text-charcoal">
              رسوم ثابتة حسب المحافظة
            </p>
            <p className="mt-0.5 text-xs text-charcoal-muted">
              تُحسب تكلفة الشحن من قائمة المحافظات بالأسفل
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShippingMode("percent")}
            className={`cursor-pointer rounded-2xl border p-4 text-start transition-all ${
              shippingMode === "percent"
                ? "border-clay-dark bg-clay-soft/60 ring-1 ring-clay/25"
                : "border-sand-deep bg-cream/60 hover:border-clay/50"
            }`}
          >
            <p className="text-sm font-extrabold text-charcoal">
              نسبة مئوية من قيمة الطلب
            </p>
            <p className="mt-0.5 text-xs text-charcoal-muted">
              تُحسب رسوم التوصيل كنسبة % من المجموع الفرعي
            </p>
          </button>
        </div>

        <div className="mb-5 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="st-percent">نسبة التوصيل (%)</Label>
            <Input
              id="st-percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={deliveryPercent}
              onChange={(e) => setDeliveryPercent(e.target.value)}
              disabled={shippingMode !== "percent"}
              placeholder="10"
            />
          </div>
          <div>
            <Label htmlFor="st-def-fee" required>
              رسوم الشحن الافتراضية
            </Label>
            <Input
              id="st-def-fee"
              type="number"
              min="0"
              value={defaultFeeEgp}
              onChange={(e) => setDefaultFeeEgp(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="st-free">
              حد الشحن المجاني (اتركه فارغ للإلغاء)
            </Label>
            <Input
              id="st-free"
              type="number"
              min="0"
              value={freeThresholdEgp}
              onChange={(e) => setFreeThresholdEgp(e.target.value)}
              placeholder="1500"
            />
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {governorates.map((gov, idx) => (
            <div
              key={gov.name}
              className="flex items-center gap-2.5 rounded-xl border border-sand-deep/70 bg-cream/60 p-2.5"
            >
              <input
                type="checkbox"
                checked={gov.enabled}
                onChange={(e) => {
                  const next = [...governorates];
                  next[idx] = { ...gov, enabled: e.target.checked };
                  setGovernorates(next);
                }}
                className="h-4 w-4 shrink-0 accent-clay-dark"
                aria-label={`تفعيل الشحن إلى ${gov.name}`}
              />
              <span className="min-w-0 flex-1 truncate text-xs font-bold text-charcoal">
                {gov.name}
              </span>
              <Input
                type="number"
                min="0"
                value={gov.feeEgp}
                onChange={(e) => {
                  const next = [...governorates];
                  next[idx] = { ...gov, feeEgp: e.target.value };
                  setGovernorates(next);
                }}
                className="h-8 w-20 text-center text-xs"
                aria-label={`رسوم شحن ${gov.name}`}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={saving}>
          <Save className="h-4 w-4" />
          <span>حفظ كل الإعدادات</span>
        </Button>
      </div>
    </form>
  );
}

export default function AdminSettingsPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <AdminSettingsContent />
    </AuthGuard>
  );
}
