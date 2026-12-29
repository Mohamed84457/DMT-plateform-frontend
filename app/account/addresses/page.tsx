"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  addressSchema,
  profileNameSchema,
  type AddressFormInput,
  type AddressFormOutput,
  type ProfileNameFormInput,
  type ProfileNameFormOutput,
} from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { buildGoogleMapsUrl, isValidMapUrl } from "@/lib/format";
import type {
  CustomerLocation,
  Profile,
  PublicSettings,
  PublicUser,
  SavedAddress,
} from "@/types/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/FormFields";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";
import { LocationPicker } from "@/components/store/LocationPicker";

function ProfileDetailsCard({
  initialName,
  initialPhone,
}: {
  initialName: string;
  initialPhone: string;
}) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileNameFormInput, unknown, ProfileNameFormOutput>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { name: initialName, phone: initialPhone },
  });

  const onSave = async (values: ProfileNameFormOutput) => {
    try {
      const res = await apiFetch<{ user: PublicUser; profile: Profile }>(
        "/api/me/profile",
        {
          method: "PATCH",
          auth: "required",
          body: {
            name: values.name,
            phone: values.phone ? values.phone : null,
          },
        },
      );
      if (res.user) {
        useAuthStore.getState().setUser(res.user);
      }
      toast.success("تم تحديث بيانات حسابك");
      await queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSave)}
      className="rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6"
      noValidate
    >
      <h2 className="mb-4 text-base font-extrabold text-charcoal">
        البيانات الشخصية
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="prof-name" required>
            الاسم الظاهر
          </Label>
          <Input
            id="prof-name"
            invalid={Boolean(errors.name)}
            {...register("name")}
          />
          <FieldError message={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="prof-phone">رقم الموبايل (اختياري)</Label>
          <Input
            id="prof-phone"
            type="tel"
            dir="ltr"
            placeholder="01012345678"
            invalid={Boolean(errors.phone)}
            className="text-start"
            {...register("phone")}
          />
          <FieldError message={errors.phone?.message} />
        </div>
      </div>
      <div className="mt-4">
        <Button type="submit" size="sm" loading={isSubmitting}>
          <Save className="h-4 w-4" />
          <span>حفظ البيانات</span>
        </Button>
      </div>
    </form>
  );
}

export default function AddressesPage() {
  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [location, setLocation] = useState<CustomerLocation | null>(null);

  const profileQuery = useQuery({
    queryKey: ["my-profile"],
    queryFn: () =>
      apiFetch<{ user: PublicUser; profile: Profile }>("/api/me/profile", {
        auth: "required",
      }),
  });

  const settingsQuery = useQuery({
    queryKey: ["public-settings"],
    queryFn: () =>
      apiFetch<{ settings: PublicSettings }>("/api/settings/public", {
        auth: "none",
      }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormInput, unknown, AddressFormOutput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "البيت",
      recipientName: "",
      phone: "",
      governorate: "",
      city: "",
      address: "",
      notes: "",
      isDefault: true,
    },
  });

  const openCreate = () => {
    setEditingId(null);
    setLocation(null);
    reset({
      label: "البيت",
      recipientName: authUser?.name ?? "",
      phone: profileQuery.data?.profile.phone ?? "",
      governorate: "",
      city: "",
      address: "",
      notes: "",
      isDefault: (profileQuery.data?.profile.addresses.length ?? 0) === 0,
    });
    setShowForm(true);
  };

  const openEdit = (addr: SavedAddress) => {
    setEditingId(addr._id ?? null);
    setLocation(addr.location ?? null);
    reset({
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      governorate: addr.governorate,
      city: addr.city,
      address: addr.address,
      notes: addr.notes ?? "",
      isDefault: addr.isDefault,
    });
    setShowForm(true);
  };

  const onSubmitAddress = async (values: AddressFormOutput) => {
    const cleanLocation = location
      ? {
          lat: location.lat,
          lng: location.lng,
          ...(location.mapUrl?.trim() ? { mapUrl: location.mapUrl.trim() } : {}),
        }
      : null;

    const payload = {
      label: values.label,
      recipientName: values.recipientName,
      phone: values.phone,
      governorate: values.governorate,
      city: values.city,
      address: values.address,
      ...(values.notes ? { notes: values.notes } : {}),
      ...(cleanLocation ? { location: cleanLocation } : editingId ? { location: null } : {}),
      isDefault: values.isDefault,
    };

    try {
      if (editingId) {
        await apiFetch(
          `/api/me/profile/addresses/${encodeURIComponent(editingId)}`,
          {
            method: "PATCH",
            auth: "required",
            body: payload,
          },
        );
        toast.success("تم تحديث العنوان");
      } else {
        await apiFetch("/api/me/profile/addresses", {
          method: "POST",
          auth: "required",
          body: payload,
        });
        toast.success("تم حفظ العنوان بنجاح");
      }
      setShowForm(false);
      setEditingId(null);
      setLocation(null);
      await queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  const handleDelete = async (addr: SavedAddress) => {
    if (!addr._id) return;
    if (!window.confirm(`حذف عنوان "${addr.label}"؟`)) return;
    try {
      await apiFetch(
        `/api/me/profile/addresses/${encodeURIComponent(addr._id)}`,
        {
          method: "DELETE",
          auth: "required",
        },
      );
      toast.success("تم حذف العنوان");
      await queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  const handleSetDefault = async (addr: SavedAddress) => {
    if (!addr._id) return;
    try {
      await apiFetch(
        `/api/me/profile/addresses/${encodeURIComponent(addr._id)}`,
        {
          method: "PATCH",
          auth: "required",
          body: { isDefault: true },
        },
      );
      toast.success("تم تعيين العنوان الافتراضي");
      await queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  const profile = profileQuery.data?.profile;
  const addresses = profile?.addresses ?? [];
  const governorates = settingsQuery.data?.settings.shipping.governorates ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">
            حسابي وعناويني
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            حدّث اسمك الظاهر واحفظ عناوين التوصيل مع الموقع لتسريع الطلب
          </p>
        </div>
        <Button onClick={showForm ? () => setShowForm(false) : openCreate}>
          <Plus className="h-4 w-4" />
          <span>{showForm ? "إغلاق النموذج" : "إضافة عنوان"}</span>
        </Button>
      </div>

      {profileQuery.data && (
        <ProfileDetailsCard
          key={`${profileQuery.data.user.name}-${profile?.phone ?? ""}`}
          initialName={profileQuery.data.user.name}
          initialPhone={profile?.phone ?? ""}
        />
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit(onSubmitAddress)}
          className="rounded-3xl border border-sand-deep bg-surface p-5 shadow-xs sm:p-6"
          noValidate
        >
          <h2 className="mb-4 text-base font-extrabold text-charcoal">
            {editingId ? "تعديل العنوان" : "عنوان جديد"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="addr-label" required>
                اسم العنوان
              </Label>
              <Input
                id="addr-label"
                placeholder="البيت / الشغل"
                invalid={Boolean(errors.label)}
                {...register("label")}
              />
              <FieldError message={errors.label?.message} />
            </div>

            <div>
              <Label htmlFor="addr-recipient" required>
                اسم المستلم
              </Label>
              <Input
                id="addr-recipient"
                invalid={Boolean(errors.recipientName)}
                {...register("recipientName")}
              />
              <FieldError message={errors.recipientName?.message} />
            </div>

            <div>
              <Label htmlFor="addr-phone" required>
                رقم الموبايل
              </Label>
              <Input
                id="addr-phone"
                type="tel"
                dir="ltr"
                placeholder="01012345678"
                invalid={Boolean(errors.phone)}
                className="text-start"
                {...register("phone")}
              />
              <FieldError message={errors.phone?.message} />
            </div>

            <div>
              <Label htmlFor="addr-gov" required>
                المحافظة
              </Label>
              <Select
                id="addr-gov"
                invalid={Boolean(errors.governorate)}
                {...register("governorate")}
              >
                <option value="">اختار المحافظة</option>
                {governorates.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.governorate?.message} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="addr-city" required>
                المدينة / المنطقة
              </Label>
              <Input
                id="addr-city"
                invalid={Boolean(errors.city)}
                {...register("city")}
              />
              <FieldError message={errors.city?.message} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="addr-details" required>
                العنوان بالتفصيل
              </Label>
              <Input
                id="addr-details"
                invalid={Boolean(errors.address)}
                {...register("address")}
              />
              <FieldError message={errors.address?.message} />
            </div>

            <div className="sm:col-span-2">
              <LocationPicker value={location} onChange={setLocation} />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="addr-notes">ملاحظات (اختياري)</Label>
              <Textarea id="addr-notes" rows={2} {...register("notes")} />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal sm:col-span-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-clay-dark"
                {...register("isDefault")}
              />
              <span>تعيين كعنوان افتراضي</span>
            </label>
          </div>

          <div className="mt-5 flex gap-2.5">
            <Button type="submit" loading={isSubmitting}>
              {editingId ? "حفظ التعديلات" : "حفظ العنوان"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              إلغاء
            </Button>
          </div>
        </form>
      )}

      {profileQuery.isLoading && <Spinner />}
      {profileQuery.isError && (
        <ErrorState
          message={getArabicErrorMessage(profileQuery.error)}
          onRetry={() => void profileQuery.refetch()}
        />
      )}

      {profileQuery.data && addresses.length === 0 && !showForm && (
        <EmptyState
          icon={<MapPin className="h-7 w-7" />}
          title="مفيش عناوين محفوظة"
          description="أضف عنوانك عشان يظهر تلقائياً لما تيجي تكمل طلبك."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              <span>إضافة أول عنوان</span>
            </Button>
          }
        />
      )}

      {addresses.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr, idx) => {
            const mapHref = addr.location
              ? addr.location.mapUrl && isValidMapUrl(addr.location.mapUrl)
                ? addr.location.mapUrl
                : buildGoogleMapsUrl(addr.location.lat, addr.location.lng)
              : null;
            return (
              <div
                key={addr._id ?? idx}
                className={`rounded-2xl border bg-surface p-5 ${
                  addr.isDefault
                    ? "border-clay-dark ring-1 ring-clay/20"
                    : "border-sand-deep/75"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold text-charcoal">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-clay-soft px-2 py-0.5 text-[11px] font-bold text-clay-dark">
                        <Star className="h-3 w-3 fill-clay-dark" />
                        افتراضي
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(addr)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal-muted hover:bg-sand hover:text-charcoal"
                      aria-label="تعديل العنوان"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(addr)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal-soft hover:bg-rose-50 hover:text-rose-700"
                      aria-label="حذف العنوان"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-sm text-charcoal-muted">
                  <p className="font-semibold text-charcoal">
                    {addr.recipientName}
                  </p>
                  <p dir="ltr" className="text-start font-mono text-xs">
                    {addr.phone}
                  </p>
                  <p>
                    {addr.governorate} — {addr.city}
                  </p>
                  <p>{addr.address}</p>
                  {mapHref && (
                    <a
                      href={mapHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-clay-dark hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>عرض الموقع على الخريطة</span>
                    </a>
                  )}
                </div>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => void handleSetDefault(addr)}
                    className="mt-3 cursor-pointer text-xs font-bold text-clay-dark hover:underline"
                  >
                    تعيين كافتراضي
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
