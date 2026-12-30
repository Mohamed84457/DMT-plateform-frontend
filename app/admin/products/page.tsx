"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { buildCategoryTree, getProductCategoryInfo } from "@/lib/categories";
import {
  egpStringToPiasters,
  formatPrice,
  piastersToEgpString,
  PRODUCT_STATUS_LABEL,
  PRODUCT_STATUS_STYLE,
} from "@/lib/format";
import type {
  Category,
  Pagination,
  Product,
  ProductImage as ProductImg,
  ProductStatus,
  SignedUpload,
} from "@/types/api";
import { Badge, Input, Label, Select, Textarea } from "@/components/ui/FormFields";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ui/ProductImage";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";
import { ImageUploader } from "@/components/uploads/ImageUploader";

interface VariantDraft {
  _id?: string;
  sku: string;
  color: string;
  size: string;
  available: string;
  reserved?: number;
}

interface ProductFormState {
  id?: string;
  title: string;
  slug: string;
  description: string;
  priceEgp: string;
  compareAtPriceEgp: string;
  superCategoryId: string;
  subcategoryId: string;
  images: ProductImg[];
  variants: VariantDraft[];
  featured: boolean;
  status: ProductStatus;
}

function createEmptyForm(defaultSuperCategoryId = ""): ProductFormState {
  return {
    title: "",
    slug: "",
    description: "",
    priceEgp: "",
    compareAtPriceEgp: "",
    superCategoryId: defaultSuperCategoryId,
    subcategoryId: "",
    images: [],
    variants: [{ sku: "", color: "", size: "", available: "10" }],
    featured: false,
    status: "active",
  };
}

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () =>
      apiFetch<{ categories: Category[] }>("/api/admin/categories", {
        auth: "required",
      }),
  });

  const productsQuery = useQuery({
    queryKey: ["admin-products", search, categoryFilter, statusFilter, page],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: "15" });
      if (search.trim()) sp.set("q", search.trim());
      if (categoryFilter) sp.set("category", categoryFilter);
      if (statusFilter) sp.set("status", statusFilter);
      return apiFetch<{ products: Product[]; pagination: Pagination }>(
        `/api/admin/products?${sp.toString()}`,
        { auth: "required" },
      );
    },
  });

  const categories = categoriesQuery.data?.categories ?? [];
  const { superCategories, orphanSubcategories } = buildCategoryTree(categories);
  const products = productsQuery.data?.products ?? [];
  const pagination = productsQuery.data?.pagination;
  const selectedSuperNode = form?.superCategoryId
    ? superCategories.find((s) => s._id === form.superCategoryId)
    : undefined;
  const availableSubcategories = selectedSuperNode?.subcategories ?? [];

  const openCreate = () => {
    setForm(createEmptyForm(superCategories[0]?._id ?? ""));
  };

  const openEdit = (p: Product) => {
    const info = getProductCategoryInfo(p.categoryId, categories);
    let superCategoryId = "";
    let subcategoryId = "";
    if (info.parent && info.category) {
      superCategoryId = info.parent._id;
      subcategoryId = info.category._id;
    } else if (info.category) {
      superCategoryId = info.category._id;
    } else if (typeof p.categoryId === "string") {
      superCategoryId = p.categoryId;
    }

    setForm({
      id: p._id,
      title: p.title,
      slug: p.slug,
      description: p.description || "",
      priceEgp: piastersToEgpString(p.price),
      compareAtPriceEgp: piastersToEgpString(p.compareAtPrice),
      superCategoryId,
      subcategoryId,
      images: p.images.map((img) => ({ publicId: img.publicId, alt: img.alt })),
      variants: p.variants.map((v) => ({
        _id: v._id,
        sku: v.sku,
        color: v.color || "",
        size: v.size || "",
        available: String(v.available),
        reserved: v.reserved ?? 0,
      })),
      featured: p.featured,
      status: p.status,
    });
  };

  const updateVariant = (idx: number, patch: Partial<VariantDraft>) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = [...prev.variants];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, variants: next };
    });
  };

  const addVariant = () => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            variants: [
              ...prev.variants,
              { sku: "", color: "", size: "", available: "0" },
            ],
          }
        : prev,
    );
  };

  const removeVariant = (idx: number) => {
    setForm((prev) => {
      if (!prev || prev.variants.length <= 1) return prev;
      const target = prev.variants[idx];
      if ((target.reserved ?? 0) > 0) {
        toast.error("لا يمكن حذف متغير محجوز في طلبات مفتوحة");
        return prev;
      }
      return { ...prev, variants: prev.variants.filter((_, i) => i !== idx) };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const price = egpStringToPiasters(form.priceEgp);
    if (!form.title.trim()) {
      toast.error("اكتب اسم المنتج");
      return;
    }
    const resolvedCategoryId = form.subcategoryId || form.superCategoryId;
    if (!resolvedCategoryId) {
      toast.error("اختار قسم للمنتج");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error("اكتب سعر صحيح بالجنيه");
      return;
    }

    let compareAtPrice: number | null = null;
    if (form.compareAtPriceEgp.trim()) {
      const cap = egpStringToPiasters(form.compareAtPriceEgp);
      if (!Number.isFinite(cap) || cap < price) {
        toast.error("السعر قبل الخصم لازم يكون أكبر من أو يساوي السعر الحالي");
        return;
      }
      compareAtPrice = cap;
    }

    const variants = form.variants.map((v) => ({
      ...(v._id ? { _id: v._id } : {}),
      sku: v.sku.trim(),
      ...(v.color.trim() ? { color: v.color.trim() } : {}),
      ...(v.size.trim() ? { size: v.size.trim() } : {}),
      available: Math.max(0, Math.floor(Number(v.available) || 0)),
    }));

    if (variants.some((v) => !v.sku)) {
      toast.error("كل متغير لازم يكون له كود SKU");
      return;
    }

    const payload = {
      title: form.title.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim().toLowerCase() } : {}),
      description: form.description.trim(),
      price,
      compareAtPrice,
      categoryId: resolvedCategoryId,
      images: form.images,
      variants,
      featured: form.featured,
      status: form.status,
    };

    setSaving(true);
    try {
      if (form.id) {
        await apiFetch(`/api/admin/products/${form.id}`, {
          method: "PATCH",
          auth: "required",
          body: payload,
        });
        toast.success("تم تحديث المنتج بنجاح");
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          auth: "required",
          body: payload,
        });
        toast.success("تم إضافة المنتج بنجاح");
      }

      setForm(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (p: Product) => {
    if (!window.confirm(`أرشفة المنتج "${p.title}"؟ لن يظهر للعملاء بعد الأرشفة.`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/products/${p._id}`, {
        method: "DELETE",
        auth: "required",
      });
      toast.success("تم أرشفة المنتج");
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            المنتجات
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            أضف منتجات، ارفع الصور مباشرة، وعدّل الأسعار (بالجنيه) والكميات
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>إضافة منتج</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-sand-deep/70 bg-surface p-3.5">
        <div className="relative min-w-52 flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث بالاسم أو SKU..."
            className="h-10 w-full rounded-xl border border-sand-deep bg-cream ps-9 pe-3 text-sm focus:border-clay focus:outline-none"
          />
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-sm font-semibold text-charcoal"
        >
          <option value="">كل الأقسام</option>
          {superCategories.map((sup) =>
            sup.subcategories.length > 0 ? (
              <optgroup key={sup._id} label={sup.name}>
                <option value={sup._id}>كل {sup.name}</option>
                {sup.subcategories.map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    — {sub.name}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={sup._id} value={sup._id}>
                {sup.name}
              </option>
            ),
          )}
          {orphanSubcategories.length > 0 && (
            <optgroup label="أخرى">
              {orphanSubcategories.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-sm font-semibold text-charcoal"
        >
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="draft">مسودة</option>
          <option value="archived">مؤرشف</option>
        </select>
      </div>

      {/* Modal / Panel Form */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-charcoal/55 p-3 backdrop-blur-[2px] sm:p-6">
          <form
            onSubmit={handleSave}
            className="my-4 w-full max-w-3xl rounded-3xl border border-sand-deep bg-cream p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between border-b border-sand-deep pb-3">
              <h2 className="text-xl font-extrabold text-charcoal">
                {form.id ? "تعديل المنتج" : "إضافة منتج جديد"}
              </h2>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-sand"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="prod-title" required>
                    اسم المنتج
                  </Label>
                  <Input
                    id="prod-title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="prod-slug">الرابط (slug - اختياري)</Label>
                  <Input
                    id="prod-slug"
                    dir="ltr"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="basic-cotton-tshirt"
                    className="text-start"
                  />
                </div>

                <div>
                  <Label htmlFor="prod-cat" required>
                    القسم الرئيسي
                  </Label>
                  <Select
                    id="prod-cat"
                    value={form.superCategoryId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        superCategoryId: e.target.value,
                        subcategoryId: "",
                      })
                    }
                    required
                  >
                    <option value="">اختار القسم الرئيسي</option>
                    {superCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                    {orphanSubcategories.length > 0 && (
                      <optgroup label="أقسام بدون رئيسي">
                        {orphanSubcategories.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </Select>
                </div>

                <div>
                  <Label htmlFor="prod-subcat">القسم الفرعي (اختياري)</Label>
                  <Select
                    id="prod-subcat"
                    value={form.subcategoryId}
                    disabled={!form.superCategoryId || availableSubcategories.length === 0}
                    onChange={(e) =>
                      setForm({ ...form, subcategoryId: e.target.value })
                    }
                  >
                    <option value="">
                      {!form.superCategoryId
                        ? "اختار القسم الرئيسي أولاً"
                        : availableSubcategories.length === 0
                          ? "لا توجد أقسام فرعية"
                          : "بدون قسم فرعي (في القسم الرئيسي مباشرة)"}
                    </option>
                    {availableSubcategories.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <Label htmlFor="prod-price" required>
                    السعر (بالجنيه)
                  </Label>
                  <Input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.priceEgp}
                    onChange={(e) =>
                      setForm({ ...form, priceEgp: e.target.value })
                    }
                    placeholder="350"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="prod-compare">
                    السعر قبل الخصم (جنيه - اختياري)
                  </Label>
                  <Input
                    id="prod-compare"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compareAtPriceEgp}
                    onChange={(e) =>
                      setForm({ ...form, compareAtPriceEgp: e.target.value })
                    }
                    placeholder="450"
                  />
                </div>

                <div>
                  <Label htmlFor="prod-status">الحالة</Label>
                  <Select
                    id="prod-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as ProductStatus,
                      })
                    }
                  >
                    <option value="active">نشط (ظاهر في المتجر)</option>
                    <option value="draft">مسودة (مخفي)</option>
                    <option value="archived">مؤرشف</option>
                  </Select>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-sand-deep bg-surface px-4 py-2.5 text-sm font-bold text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-clay-dark"
                  />
                  <span>عرض في المنتجات المميزة</span>
                </label>

                <div className="sm:col-span-2">
                  <Label htmlFor="prod-desc">وصف المنتج</Label>
                  <Textarea
                    id="prod-desc"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Images */}
              <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                <Label>صور المنتج ({form.images.length})</Label>
                {form.images.length > 0 && (
                  <div className="mb-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                    {form.images.map((img, idx) => (
                      <div
                        key={`${img.publicId}-${idx}`}
                        className="group relative aspect-square overflow-hidden rounded-xl border border-sand-deep bg-sand-light"
                      >
                        <ProductImage
                          publicId={img.publicId}
                          alt={img.alt || form.title}
                          sizes="120px"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    images: prev.images.filter((_, i) => i !== idx),
                                  }
                                : prev,
                            )
                          }
                          className="absolute end-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-charcoal/80 text-white hover:bg-rose-700"
                          aria-label="حذف الصورة"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <ImageUploader
                  multiple
                  label="ارفع صور المنتج"
                  getSignature={() =>
                    apiFetch<SignedUpload>("/api/admin/uploads/signature", {
                      method: "POST",
                      auth: "required",
                    })
                  }
                  onUploaded={(res) =>
                    setForm((prev) =>
                      prev
                        ? {
                            ...prev,
                            images: [
                              ...prev.images,
                              { publicId: res.public_id, alt: prev.title },
                            ],
                          }
                        : prev,
                    )
                  }
                />
              </div>

              {/* Variants */}
              <div className="rounded-2xl border border-sand-deep bg-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <Label className="mb-0" required>
                    المتغيرات والمخزون (الألوان / المقاسات)
                  </Label>
                  <Button size="sm" variant="secondary" onClick={addVariant}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة متغير</span>
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {form.variants.map((v, idx) => (
                    <div
                      key={v._id ?? `new-${idx}`}
                      className="grid grid-cols-12 items-end gap-2 rounded-xl border border-sand-deep/60 bg-cream/70 p-2.5"
                    >
                      <div className="col-span-6 sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-bold text-charcoal-soft">
                          SKU *
                        </label>
                        <Input
                          dir="ltr"
                          value={v.sku}
                          onChange={(e) =>
                            updateVariant(idx, { sku: e.target.value })
                          }
                          placeholder="DMT-001-BLK-M"
                          className="h-9 text-start text-xs"
                          required
                        />
                      </div>
                      <div className="col-span-6 sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-bold text-charcoal-soft">
                          اللون
                        </label>
                        <Input
                          value={v.color}
                          onChange={(e) =>
                            updateVariant(idx, { color: e.target.value })
                          }
                          placeholder="أسود"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-bold text-charcoal-soft">
                          المقاس
                        </label>
                        <Input
                          value={v.size}
                          onChange={(e) =>
                            updateVariant(idx, { size: e.target.value })
                          }
                          placeholder="M"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-bold text-charcoal-soft">
                          المتاح {(v.reserved ?? 0) > 0 ? `(محجوز ${v.reserved})` : ""}
                        </label>
                        <Input
                          type="number"
                          min="0"
                          value={v.available}
                          onChange={(e) =>
                            updateVariant(idx, { available: e.target.value })
                          }
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-3 flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          disabled={form.variants.length <= 1}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="حذف المتغير"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-sand-deep pt-4">
              <Button type="submit" size="lg" loading={saving}>
                {form.id ? "حفظ التعديلات" : "إضافة المنتج"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => setForm(null)}
              >
                إلغاء
              </Button>
            </div>
          </form>
        </div>
      )}

      {productsQuery.isLoading && <Spinner />}
      {productsQuery.isError && (
        <ErrorState
          message={getArabicErrorMessage(productsQuery.error)}
          onRetry={() => void productsQuery.refetch()}
        />
      )}

      {productsQuery.data && products.length === 0 && (
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="مفيش منتجات"
          description="أضف أول منتج لمتجرك أو غيّر فلاتر البحث."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              <span>إضافة منتج</span>
            </Button>
          }
        />
      )}

      {products.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-sand-deep/75 bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="border-b border-sand bg-sand-light/60 text-xs text-charcoal-soft">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">المنتج</th>
                  <th className="px-4 py-3 text-start font-bold">القسم</th>
                  <th className="px-4 py-3 text-start font-bold">السعر</th>
                  <th className="px-4 py-3 text-start font-bold">المخزون</th>
                  <th className="px-4 py-3 text-start font-bold">الحالة</th>
                  <th className="px-4 py-3 text-end font-bold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {products.map((p) => {
                  const totalAvail = p.variants.reduce((s, v) => s + v.available, 0);
                  const totalRes = p.variants.reduce((s, v) => s + (v.reserved ?? 0), 0);
                  const catInfo = getProductCategoryInfo(p.categoryId, categories);
                  const catName = catInfo.label || "—";
                  return (
                    <tr key={p._id} className="hover:bg-cream/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-sand-light">
                            <ProductImage
                              publicId={p.images[0]?.publicId}
                              alt={p.title}
                              sizes="40px"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-bold text-charcoal">
                              <span className="truncate">{p.title}</span>
                              {p.featured && (
                                <Star className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500" />
                              )}
                            </p>
                            <p className="truncate font-mono text-[11px] text-charcoal-soft" dir="ltr">
                              {p.variants.length} variant(s)
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-charcoal-muted">
                        {catName}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-clay-dark">
                        {formatPrice(p.price)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-bold text-charcoal">{totalAvail}</span> متاح
                        {totalRes > 0 && (
                          <span className="ms-1.5 text-amber-700">
                            ({totalRes} محجوز)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={PRODUCT_STATUS_STYLE[p.status]}>
                          {PRODUCT_STATUS_LABEL[p.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand"
                            aria-label={`تعديل ${p.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {p.status !== "archived" && (
                            <button
                              type="button"
                              onClick={() => void handleArchive(p)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                              aria-label={`أرشفة ${p.title}`}
                            >
                              <Archive className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
    </div>
  );
}
