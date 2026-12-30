"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  calcDiscountPercent,
  formatPrice,
  formatVariantLabel,
} from "@/lib/format";
import { useCartStore } from "@/lib/cart-store";
import { addCartItemOnServer } from "@/lib/api";
import { getProductCategoryInfo } from "@/lib/categories";
import type { Product, ProductVariant } from "@/types/api";
import { ProductImage } from "@/components/ui/ProductImage";
import { FavoriteButton } from "@/components/store/FavoriteButton";
import { RatingBadge } from "@/components/store/RatingStars";
import { Button } from "@/components/ui/Button";

export function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { parent: parentCategory, category } = getProductCategoryInfo(
    product.categoryId,
  );

  const firstInStock =
    product.variants.find((v) => v.available > 0) ?? product.variants[0];

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstInStock?._id || "",
  );
  const [qty, setQty] = useState(1);

  const selectedVariant: ProductVariant | undefined = useMemo(
    () =>
      product.variants.find((v) => v._id === selectedVariantId) ??
      product.variants[0],
    [product.variants, selectedVariantId],
  );

  const colors = useMemo(
    () =>
      Array.from(
        new Set(product.variants.map((v) => v.color).filter(Boolean) as string[]),
      ),
    [product.variants],
  );
  const sizes = useMemo(
    () =>
      Array.from(
        new Set(product.variants.map((v) => v.size).filter(Boolean) as string[]),
      ),
    [product.variants],
  );

  const showMatrix = colors.length > 0 || sizes.length > 0;
  const maxQty = Math.max(0, Math.min(100, selectedVariant?.available ?? 0));
  const outOfStock = !selectedVariant || selectedVariant.available <= 0;
  const discount = calcDiscountPercent(product.price, product.compareAtPrice);
  const activeImage = product.images[selectedImageIdx] ?? product.images[0];

  const pickColor = (color: string) => {
    const exact = product.variants.find(
      (v) => v.color === color && v.size === selectedVariant?.size,
    );
    const inStockMatch = product.variants.find(
      (v) => v.color === color && v.available > 0,
    );
    const anyMatch = product.variants.find((v) => v.color === color);
    const next = exact ?? inStockMatch ?? anyMatch;
    if (next) {
      setSelectedVariantId(next._id);
      setQty(1);
    }
  };

  const pickSize = (size: string) => {
    const exact = product.variants.find(
      (v) => v.size === size && v.color === selectedVariant?.color,
    );
    const inStockMatch = product.variants.find(
      (v) => v.size === size && v.available > 0,
    );
    const anyMatch = product.variants.find((v) => v.size === size);
    const next = exact ?? inStockMatch ?? anyMatch;
    if (next) {
      setSelectedVariantId(next._id);
      setQty(1);
    }
  };

  const addToCart = (goToCheckout = false) => {
    if (!selectedVariant || outOfStock) return;
    useCartStore.getState().addItem({
      productId: product._id,
      variantId: selectedVariant._id,
      qty,
    });
    void addCartItemOnServer({
      productId: product._id,
      variantId: selectedVariant._id,
      qty,
    });

    if (goToCheckout) {
      router.push("/checkout");
    } else {
      toast.success(`اتضاف "${product.title}" للسلة`, {
        action: {
          label: "عرض السلة",
          onClick: () => router.push("/cart"),
        },
      });
    }
  };

  return (
    <div className="pb-24 lg:pb-6">
      {/* Breadcrumb */}
      <nav
        aria-label="مسار الصفحة"
        className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-charcoal-soft"
      >
        <Link href="/" className="hover:text-clay-dark">
          الرئيسية
        </Link>
        <ChevronRight className="h-3.5 w-3.5 rotate-180" />
        {parentCategory && (
          <>
            <Link
              href={`/category/${parentCategory.slug}`}
              className="hover:text-clay-dark"
            >
              {parentCategory.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 rotate-180" />
          </>
        )}
        {category && (
          <>
            <Link
              href={`/category/${category.slug}`}
              className="hover:text-clay-dark"
            >
              {category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 rotate-180" />
          </>
        )}
        <span className="truncate font-semibold text-charcoal">
          {product.title}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-sand-deep/65 bg-sand-light sm:aspect-square">
            <ProductImage
              publicId={activeImage?.publicId}
              alt={activeImage?.alt || product.title}
              sizes="(max-width: 1024px) 100vw, 55vw"
              priority
            />
            {discount && (
              <span className="absolute start-4 top-4 rounded-full bg-clay-dark px-3 py-1 text-xs font-bold text-white shadow-sm">
                خصم {discount}%
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img.publicId}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 transition-all ${
                    idx === selectedImageIdx
                      ? "border-clay shadow-sm"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                  aria-label={`عرض صورة ${idx + 1}`}
                >
                  <ProductImage
                    publicId={img.publicId}
                    alt={img.alt || product.title}
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Buy Box */}
        <div className="flex flex-col lg:col-span-5">
          {category && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {parentCategory && (
                <>
                  <Link
                    href={`/category/${parentCategory.slug}`}
                    className="inline-flex w-fit rounded-full bg-sand-light px-3 py-1 text-xs font-semibold text-charcoal-muted transition-colors hover:bg-sand hover:text-clay-dark"
                  >
                    {parentCategory.name}
                  </Link>
                  <span className="text-xs text-charcoal-soft">/</span>
                </>
              )}
              <Link
                href={`/category/${category.slug}`}
                className="inline-flex w-fit rounded-full bg-sand px-3 py-1 text-xs font-bold text-clay-dark transition-colors hover:bg-sand-deep"
              >
                {category.name}
              </Link>
            </div>
          )}

          <h1 className="text-2xl font-extrabold leading-tight text-charcoal sm:text-3xl">
            {product.title}
          </h1>

          {/* Rating summary */}
          {((product.ratingCount ?? 0) > 0 || (product.reviewCount ?? 0) > 0) && (
            <div className="mt-2.5">
              <a href="#reviews" className="inline-flex items-center hover:opacity-80">
                <RatingBadge
                  ratingAverage={product.ratingAverage}
                  ratingCount={product.ratingCount}
                  reviewCount={product.reviewCount}
                />
              </a>
            </div>
          )}

          {/* Price */}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-clay-dark">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-base font-medium text-charcoal-soft line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          {/* Stock badge */}
          <div className="mt-4">
            {outOfStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800">
                نفدت الكمية لهذا الاختيار
              </span>
            ) : selectedVariant && selectedVariant.available <= 5 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                متبقي {selectedVariant.available} قطع فقط — اطلب قبل ما تخلص
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <Check className="h-3.5 w-3.5" />
                متوفر في المخزون
              </span>
            )}
          </div>

          {/* Variant selectors */}
          <div className="mt-6 space-y-5 border-t border-sand-deep/60 pt-5">
            {showMatrix ? (
              <>
                {colors.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-sm font-bold text-charcoal">
                      اللون:{" "}
                      <span className="font-semibold text-charcoal-muted">
                        {selectedVariant?.color}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {colors.map((color) => {
                        const active = selectedVariant?.color === color;
                        const hasStock = product.variants.some(
                          (v) => v.color === color && v.available > 0,
                        );
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => pickColor(color)}
                            className={`h-10 cursor-pointer rounded-xl border px-4 text-sm font-semibold transition-all ${
                              active
                                ? "border-clay-dark bg-clay-soft text-clay-dark ring-1 ring-clay/30"
                                : "border-sand-deep bg-surface text-charcoal hover:border-clay/60"
                            } ${!hasStock ? "opacity-45 line-through" : ""}`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sizes.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-sm font-bold text-charcoal">
                      المقاس:{" "}
                      <span className="font-semibold text-charcoal-muted">
                        {selectedVariant?.size}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((size) => {
                        const active = selectedVariant?.size === size;
                        const exact = product.variants.find(
                          (v) =>
                            v.size === size &&
                            (!colors.length || v.color === selectedVariant?.color),
                        );
                        const hasStock = exact ? exact.available > 0 : product.variants.some((v) => v.size === size && v.available > 0);
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => pickSize(size)}
                            className={`min-w-12 h-10 cursor-pointer rounded-xl border px-3.5 text-sm font-bold transition-all ${
                              active
                                ? "border-clay-dark bg-charcoal text-cream"
                                : "border-sand-deep bg-surface text-charcoal hover:border-clay/60"
                            } ${!hasStock ? "opacity-40 line-through" : ""}`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              product.variants.length > 1 && (
                <div>
                  <p className="mb-2.5 text-sm font-bold text-charcoal">الاختيار</p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const active = selectedVariant?._id === v._id;
                      return (
                        <button
                          key={v._id}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(v._id);
                            setQty(1);
                          }}
                          className={`h-10 cursor-pointer rounded-xl border px-4 text-sm font-semibold transition-all ${
                            active
                              ? "border-clay-dark bg-clay-soft text-clay-dark"
                              : "border-sand-deep bg-surface text-charcoal hover:border-clay/60"
                          } ${v.available <= 0 ? "opacity-45 line-through" : ""}`}
                        >
                          {formatVariantLabel(v)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            )}

            {/* Quantity */}
            <div className="flex items-center gap-4">
              <span className="text-sm font-bold text-charcoal">الكمية:</span>
              <div className="inline-flex h-11 items-center rounded-xl border border-sand-deep bg-surface p-1">
                <button
                  type="button"
                  disabled={qty <= 1 || outOfStock}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="تقليل الكمية"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-extrabold text-charcoal">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={qty >= maxQty || outOfStock}
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-charcoal hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {selectedVariant && (
                <span className="text-xs text-charcoal-soft" dir="ltr">
                  SKU: {selectedVariant.sku}
                </span>
              )}
            </div>

            {/* CTAs (desktop) */}
            <div className="hidden gap-2.5 pt-2 sm:flex sm:flex-row">
              <Button
                size="lg"
                fullWidth
                disabled={outOfStock}
                onClick={() => addToCart(false)}
              >
                <ShoppingBag className="h-5 w-5" />
                <span>أضف للسلة</span>
              </Button>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                disabled={outOfStock}
                onClick={() => addToCart(true)}
              >
                <Zap className="h-5 w-5 text-clay-dark" />
                <span>اطلب الآن</span>
              </Button>
              <FavoriteButton
                productId={product._id}
                initialIsFavorite={Boolean(product.isFavorite)}
                variant="button"
              />
            </div>
          </div>

          {/* Trust notes */}
          <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-sand-deep/60 bg-sand-light/70 p-4">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
              <div>
                <p className="text-xs font-bold text-charcoal">شحن لكل مصر</p>
                <p className="text-[11px] text-charcoal-muted">توصيل آمن وسريع</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
              <div>
                <p className="text-xs font-bold text-charcoal">دفع مرن وآمن</p>
                <p className="text-[11px] text-charcoal-muted">عند الاستلام أو تحويل</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mt-7 border-t border-sand-deep/60 pt-5">
              <h2 className="mb-2.5 text-sm font-extrabold text-charcoal">
                وصف المنتج
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal-muted">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Mobile sticky CTA bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-deep bg-cream/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(42,38,34,0.08)] backdrop-blur-md sm:hidden">
        <div className="flex items-center gap-2.5">
          <div className="shrink-0">
            <p className="text-[11px] text-charcoal-soft">السعر</p>
            <p className="text-base font-extrabold text-clay-dark">
              {formatPrice(product.price * qty)}
            </p>
          </div>
          <Button
            fullWidth
            size="md"
            disabled={outOfStock}
            onClick={() => addToCart(false)}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{outOfStock ? "نفدت الكمية" : "أضف للسلة"}</span>
          </Button>
          <FavoriteButton
            productId={product._id}
            initialIsFavorite={Boolean(product.isFavorite)}
            variant="button"
            className="h-11 w-11 px-0"
          />
        </div>
      </div>
    </div>
  );
}
