"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTree, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import type { Category, SignedUpload } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { ProductImage } from "@/components/ui/ProductImage";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";
import { ImageUploader } from "@/components/uploads/ImageUploader";

interface CategoryFormState {
  id?: string;
  name: string;
  slug: string;
  imagePublicId: string | null;
  order: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  imagePublicId: null,
  order: "0",
  isActive: true,
};

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CategoryFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () =>
      apiFetch<{ categories: Category[] }>("/api/admin/categories", {
        auth: "required",
      }),
  });

  const openEdit = (cat: Category) => {
    setForm({
      id: cat._id,
      name: cat.name,
      slug: cat.slug,
      imagePublicId: cat.imagePublicId ?? null,
      order: String(cat.order ?? 0),
      isActive: cat.isActive,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) {
      toast.error("اكتب اسم القسم");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim().toLowerCase() } : {}),
        imagePublicId: form.imagePublicId || null,
        order: Math.max(0, Math.floor(Number(form.order) || 0)),
        isActive: form.isActive,
      };

      if (form.id) {
        await apiFetch(`/api/admin/categories/${form.id}`, {
          method: "PATCH",
          auth: "required",
          body: payload,
        });
        toast.success("تم تحديث القسم");
      } else {
        await apiFetch("/api/admin/categories", {
          method: "POST",
          auth: "required",
          body: payload,
        });
        toast.success("تم إضافة القسم");
      }

      setForm(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`هل أنت متأكد من حذف قسم "${cat.name}"؟`)) return;
    try {
      await apiFetch(`/api/admin/categories/${cat._id}`, {
        method: "DELETE",
        auth: "required",
      });
      toast.success("تم حذف القسم");
      await queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  const categories = query.data?.categories ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            الأقسام
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            تنظيم أقسام المتجر وترتيب ظهورها في الرئيسية
          </p>
        </div>
        <Button onClick={() => setForm({ ...EMPTY_FORM })}>
          <Plus className="h-4 w-4" />
          <span>إضافة قسم</span>
        </Button>
      </div>

      {/* Create / Edit form */}
      {form && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-sand-deep bg-surface p-5 shadow-xs sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-charcoal">
              {form.id ? "تعديل القسم" : "قسم جديد"}
            </h2>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-sand"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-name" required>
                اسم القسم
              </Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: ملابس، إكسسوارات"
                required
              />
            </div>

            <div>
              <Label htmlFor="cat-slug">الرابط (slug - اختياري)</Label>
              <Input
                id="cat-slug"
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="clothing"
                className="text-start"
              />
            </div>

            <div>
              <Label htmlFor="cat-order">الترتيب</Label>
              <Input
                id="cat-order"
                type="number"
                min="0"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: e.target.value })}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-sand-deep bg-cream px-4 py-2.5 text-sm font-bold text-charcoal">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 accent-clay-dark"
              />
              <span>القسم ظاهر في المتجر</span>
            </label>

            <div className="sm:col-span-2">
              <Label>صورة القسم (اختياري)</Label>
              {form.imagePublicId ? (
                <div className="flex items-center gap-3 rounded-2xl border border-sand-deep bg-sand-light/60 p-3">
                  <div className="relative h-16 w-24 overflow-hidden rounded-xl">
                    <ProductImage
                      publicId={form.imagePublicId}
                      alt={form.name}
                      sizes="96px"
                    />
                  </div>
                  <p className="min-w-0 flex-1 truncate font-mono text-xs text-charcoal-muted" dir="ltr">
                    {form.imagePublicId}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setForm({ ...form, imagePublicId: null })}
                  >
                    حذف الصورة
                  </Button>
                </div>
              ) : (
                <ImageUploader
                  label="ارفع صورة للقسم"
                  getSignature={() =>
                    apiFetch<SignedUpload>("/api/admin/uploads/signature", {
                      method: "POST",
                      auth: "required",
                    })
                  }
                  onUploaded={(res) =>
                    setForm((prev) =>
                      prev ? { ...prev, imagePublicId: res.public_id } : prev,
                    )
                  }
                />
              )}
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            <Button type="submit" loading={saving}>
              {form.id ? "حفظ التعديلات" : "إضافة القسم"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setForm(null)}>
              إلغاء
            </Button>
          </div>
        </form>
      )}

      {query.isLoading && <Spinner />}
      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.data && categories.length === 0 && (
        <EmptyState
          icon={<FolderTree className="h-7 w-7" />}
          title="مفيش أقسام لسه"
          description="ابدأ بإضافة أول قسم لتصنيف منتجات المتجر."
          action={
            <Button onClick={() => setForm({ ...EMPTY_FORM })}>
              <Plus className="h-4 w-4" />
              <span>إضافة قسم</span>
            </Button>
          }
        />
      )}

      {categories.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex items-center gap-3.5 rounded-2xl border border-sand-deep/75 bg-surface p-3.5"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-light">
                <ProductImage
                  publicId={cat.imagePublicId}
                  alt={cat.name}
                  sizes="64px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-charcoal">
                  {cat.name}
                </p>
                <p className="truncate font-mono text-[11px] text-charcoal-soft" dir="ltr">
                  /{cat.slug}
                </p>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold">
                  <span
                    className={
                      cat.isActive ? "text-emerald-700" : "text-charcoal-soft"
                    }
                  >
                    {cat.isActive ? "مفعّل" : "مخفي"}
                  </span>
                  <span className="text-charcoal-soft">• ترتيب: {cat.order}</span>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand"
                  aria-label={`تعديل ${cat.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cat)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                  aria-label={`حذف ${cat.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
