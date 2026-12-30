"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/FormFields";
import { buildCategoryTree } from "@/lib/categories";
import type { Category } from "@/types/api";

interface CatalogFiltersProps {
  categories?: Category[];
  showCategoryFilter?: boolean;
  total: number;
}

export function CatalogFilters({
  categories = [],
  showCategoryFilter = false,
  total,
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [color, setColor] = useState(searchParams.get("color") || "");
  const [size, setSize] = useState(searchParams.get("size") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [inStock, setInStock] = useState(searchParams.get("inStock") === "true");
  const [onSale, setOnSale] = useState(searchParams.get("onSale") === "true");
  const currentSort = searchParams.get("sort") || "newest";

  const applyParams = (updates: Record<string, string | null>) => {
    const sp = new URLSearchParams(searchParams.toString());
    sp.delete("page");
    for (const [k, v] of Object.entries(updates)) {
      if (!v) sp.delete(k);
      else sp.set(k, v);
    }
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyParams({
      q: q.trim() || null,
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
      color: color.trim() || null,
      size: size.trim() || null,
      category: showCategoryFilter ? category || null : null,
      inStock: inStock ? "true" : null,
      onSale: onSale ? "true" : null,
    });
    setDrawerOpen(false);
  };

  const handleReset = () => {
    setQ("");
    setMinPrice("");
    setMaxPrice("");
    setColor("");
    setSize("");
    setCategory("");
    setInStock(false);
    setOnSale(false);
    router.push(pathname);
    setDrawerOpen(false);
  };

  const activeFiltersCount = [
    searchParams.get("minPrice"),
    searchParams.get("maxPrice"),
    searchParams.get("color"),
    searchParams.get("size"),
    searchParams.get("inStock"),
    searchParams.get("onSale"),
    showCategoryFilter ? searchParams.get("category") : null,
  ].filter(Boolean).length;

  const { superCategories, orphanSubcategories } = buildCategoryTree(categories);

  const filterForm = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="filter-q">بحث بالاسم</Label>
        <Input
          id="filter-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="مثال: تيشيرت..."
        />
      </div>

      {showCategoryFilter && categories.length > 0 && (
        <div>
          <Label htmlFor="filter-category">القسم</Label>
          <Select
            id="filter-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">كل الأقسام</option>
            {superCategories.map((sup) =>
              sup.subcategories.length > 0 ? (
                <optgroup key={sup._id} label={sup.name}>
                  <option value={sup.slug}>كل {sup.name}</option>
                  {sup.subcategories.map((sub) => (
                    <option key={sub._id} value={sub.slug}>
                      — {sub.name}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={sup._id} value={sup.slug}>
                  {sup.name}
                </option>
              ),
            )}
            {orphanSubcategories.length > 0 && (
              <optgroup label="أقسام أخرى">
                {orphanSubcategories.map((sub) => (
                  <option key={sub._id} value={sub.slug}>
                    {sub.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
        </div>
      )}

      <div>
        <Label>السعر (جنيه)</Label>
        <div className="grid grid-cols-2 gap-2.5">
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="من"
            aria-label="أقل سعر بالجنيه"
          />
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="إلى"
            aria-label="أعلى سعر بالجنيه"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <Label htmlFor="filter-color" className="text-xs">
            اللون
          </Label>
          <Input
            id="filter-color"
            type="text"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="مثال: أسود"
            className="h-10 text-xs"
          />
        </div>
        <div>
          <Label htmlFor="filter-size" className="text-xs">
            المقاس
          </Label>
          <Input
            id="filter-size"
            type="text"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="مثال: L"
            className="h-10 text-xs"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-sand-deep bg-sand-light/60 px-3.5 py-2.5 text-sm font-semibold text-charcoal">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="h-4 w-4 accent-clay-dark"
          />
          <span>المتوفر فقط</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-sand-deep bg-sand-light/60 px-3.5 py-2.5 text-sm font-semibold text-charcoal">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => setOnSale(e.target.checked)}
            className="h-4 w-4 accent-clay-dark"
          />
          <span>عليه خصم فقط</span>
        </label>
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <Button type="submit" fullWidth>
          تطبيق الفلاتر
        </Button>
        <Button type="button" variant="ghost" fullWidth onClick={handleReset}>
          إعادة تعيين
        </Button>
      </div>
    </form>
  );

  return (
    <>
      {/* Toolbar (top of results) */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-deep/65 bg-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>تصفية</span>
            {activeFiltersCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-dark px-1 text-[11px] text-white">
                {activeFiltersCount}
              </span>
            )}
          </Button>
          <p className="text-sm font-semibold text-charcoal-muted">
            {total} {total === 1 ? "منتج" : "منتج"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="hidden text-xs font-semibold text-charcoal-soft sm:inline">
            ترتيب حسب:
          </label>
          <select
            id="sort-select"
            value={currentSort}
            onChange={(e) => applyParams({ sort: e.target.value })}
            className="h-9 cursor-pointer rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal focus:border-clay focus:outline-none sm:text-sm"
          >
            <option value="newest">الأحدث</option>
            <option value="top_rated">الأعلى تقييماً</option>
            <option value="price_asc">الأقل سعراً</option>
            <option value="price_desc">الأعلى سعراً</option>
            <option value="oldest">الأقدم</option>
          </select>
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border border-sand-deep/70 bg-surface p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-sand pb-3">
            <SlidersHorizontal className="h-4 w-4 text-clay" />
            <h2 className="text-sm font-bold text-charcoal">تصفية النتائج</h2>
          </div>
          {filterForm}
        </div>
      </aside>

      {/* Mobile filter drawer */}
      {drawerOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="تصفية النتائج"
          >
            <div
              className="animate-backdrop fixed inset-0 bg-charcoal/55 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="animate-sheet-up relative z-10 max-h-[85dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-cream px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand-deep" />
              <div className="mb-4 flex items-center justify-between border-b border-sand-deep pb-3">
                <h2 className="text-base font-extrabold text-charcoal">تصفية النتائج</h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-sand-light text-charcoal hover:bg-sand"
                  aria-label="إغلاق"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterForm}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function PaginationBar({
  page,
  pages,
}: {
  page: number;
  pages: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (pages <= 1) return null;

  const goTo = (nextPage: number) => {
    const sp = new URLSearchParams(searchParams.toString());
    sp.set("page", String(nextPage));
    router.push(`${pathname}?${sp.toString()}`);
  };

  return (
    <div className="mt-10 flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => goTo(page - 1)}
      >
        السابق
      </Button>
      <span className="px-3 text-sm font-bold text-charcoal">
        صفحة {page} من {pages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= pages}
        onClick={() => goTo(page + 1)}
      >
        التالي
      </Button>
    </div>
  );
}
