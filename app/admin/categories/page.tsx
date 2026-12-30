"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CornerDownLeft,
  FolderPlus,
  FolderTree,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { buildCategoryTree, getCategoryParentId } from "@/lib/categories";
import type { Category, SignedUpload } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Badge, Input, Label, Select } from "@/components/ui/FormFields";
import { ProductImage } from "@/components/ui/ProductImage";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";
import { ImageUploader } from "@/components/uploads/ImageUploader";

interface CategoryFormState {
  id?: string;
  name: string;
  slug: string;
  parentId: string;
  imagePublicId: string | null;
  order: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: "",
  slug: "",
  parentId: "",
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

  const openCreateSub = (parentId: string) => {
    setForm({ ...EMPTY_FORM, parentId });
  };

  const openEdit = (cat: Category) => {
    setForm({
      id: cat._id,
      name: cat.name,
      slug: cat.slug,
      parentId: getCategoryParentId(cat) ?? "",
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
        parentId: form.parentId || null,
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
  const { superCategories, orphanSubcategories } = buildCategoryTree(categories);
  const editingHasChildren = Boolean(
    form?.id &&
      superCategories.some((s) => s._id === form.id && s.subcategories.length > 0),
  );
  const availableParents = superCategories.filter((s) => s._id !== form?.id);
  const selectedParentName = form?.parentId
    ? superCategories.find((s) => s._id === form.parentId)?.name
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            الأقسام
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            نظّم الأقسام الرئيسية وأضف أقساماً فرعية تحت كل قسم رئيسي
          </p>
        </div>
        <Button onClick={() => setForm({ ...EMPTY_FORM })}>
          <Plus className="h-4 w-4" />
          <span>إضافة قسم رئيسي</span>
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
              {form.id
                ? "تعديل القسم"
                : selectedParentName
                  ? `قسم فرعي جديد تحت "${selectedParentName}"`
                  : "قسم رئيسي جديد"}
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
                placeholder={
                  form.parentId ? "مثال: تيشيرتات، بناطيل" : "مثال: ملابس، إكسسوارات"
                }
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
                placeholder={form.parentId ? "t-shirts" : "clothing"}
                className="text-start"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="cat-parent">القسم الرئيسي (اختياري)</Label>
              <Select
                id="cat-parent"
                value={form.parentId}
                disabled={editingHasChildren}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              >
                <option value="">قسم رئيسي (بدون قسم أعلى)</option>
                {availableParents.map((sup) => (
                  <option key={sup._id} value={sup._id}>
                    قسم فرعي تحت: {sup.name}
                  </option>
                ))}
              </Select>
              {editingHasChildren ? (
                <p className="mt-1.5 text-xs font-medium text-amber-800">
                  هذا القسم يحتوي على أقسام فرعية، لذلك لا يمكن تحويله لقسم فرعي قبل نقلها أو حذفها.
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-charcoal-soft">
                  اتركه فارغاً لإنشاء قسم رئيسي، أو اختر قسماً رئيسياً لإضافته كقسم فرعي تحته.
                </p>
              )}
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
          description="ابدأ بإضافة أول قسم رئيسي لتصنيف منتجات المتجر والأقسام الفرعية تحته."
          action={
            <Button onClick={() => setForm({ ...EMPTY_FORM })}>
              <Plus className="h-4 w-4" />
              <span>إضافة قسم رئيسي</span>
            </Button>
          }
        />
      )}

      {superCategories.length > 0 && (
        <div className="space-y-4">
          {superCategories.map((sup) => (
            <section
              key={sup._id}
              className="overflow-hidden rounded-2xl border border-sand-deep/80 bg-surface shadow-[0_1px_3px_rgba(42,38,34,0.03)]"
            >
              {/* Super Category Row */}
              <div className="flex flex-wrap items-center gap-3.5 p-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-light">
                  <ProductImage
                    publicId={sup.imagePublicId}
                    alt={sup.name}
                    sizes="64px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-base font-extrabold text-charcoal">
                      {sup.name}
                    </p>
                    <Badge className="border-clay/25 bg-clay-soft text-[11px] text-clay-dark">
                      قسم رئيسي
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-[11px] text-charcoal-soft" dir="ltr">
                    /{sup.slug}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span
                      className={
                        sup.isActive ? "text-emerald-700" : "text-charcoal-soft"
                      }
                    >
                      {sup.isActive ? "مفعّل" : "مخفي"}
                    </span>
                    <span className="text-charcoal-soft">• ترتيب: {sup.order}</span>
                    <span className="text-charcoal-muted">
                      • {sup.subcategories.length} قسم فرعي
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => openCreateSub(sup._id)}
                  >
                    <FolderPlus className="h-4 w-4 text-clay-dark" />
                    <span>إضافة فرعي</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEdit(sup)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-charcoal hover:bg-sand"
                    aria-label={`تعديل ${sup.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(sup)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-rose-700 hover:bg-rose-50"
                    aria-label={`حذف ${sup.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Subcategories List */}
              {sup.subcategories.length > 0 && (
                <div className="border-t border-sand-deep/60 bg-sand-light/40 px-4 py-3 sm:ps-10">
                  <div className="grid gap-2.5 border-s-2 border-sand-deep ps-4 sm:grid-cols-2 lg:grid-cols-3">
                    {sup.subcategories.map((sub) => (
                      <div
                        key={sub._id}
                        className="flex items-center gap-3 rounded-xl border border-sand-deep/70 bg-surface p-2.5"
                      >
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand-light">
                          <ProductImage
                            publicId={sub.imagePublicId}
                            alt={sub.name}
                            sizes="48px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1 truncate text-sm font-bold text-charcoal">
                            <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-clay" />
                            <span className="truncate">{sub.name}</span>
                          </p>
                          <p
                            className="truncate font-mono text-[10px] text-charcoal-soft"
                            dir="ltr"
                          >
                            /{sub.slug}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                            <span
                              className={
                                !sup.isActive
                                  ? "text-amber-700"
                                  : sub.isActive
                                    ? "text-emerald-700"
                                    : "text-charcoal-soft"
                              }
                            >
                              {!sup.isActive
                                ? "مخفي (الرئيسي مخفي)"
                                : sub.isActive
                                  ? "مفعّل"
                                  : "مخفي"}
                            </span>
                            <span className="text-charcoal-soft">
                              • ترتيب: {sub.order}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit(sub)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand"
                            aria-label={`تعديل ${sub.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(sub)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                            aria-label={`حذف ${sub.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {orphanSubcategories.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <h2 className="mb-3 text-sm font-extrabold text-amber-900">
            أقسام فرعية بدون قسم رئيسي صالح
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {orphanSubcategories.map((sub) => (
              <div
                key={sub._id}
                className="flex items-center gap-3 rounded-xl border border-amber-200 bg-surface p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-charcoal">{sub.name}</p>
                  <p className="truncate font-mono text-[10px] text-charcoal-soft" dir="ltr">
                    /{sub.slug}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(sub)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand"
                  aria-label={`تعديل ${sub.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(sub)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                  aria-label={`حذف ${sub.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
