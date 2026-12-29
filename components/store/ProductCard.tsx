import Link from "next/link";
import { calcDiscountPercent, formatPrice } from "@/lib/format";
import type { CategoryRef, Product } from "@/types/api";
import { ProductImage } from "@/components/ui/ProductImage";
import { FavoriteButton } from "@/components/store/FavoriteButton";
import { RatingBadge } from "@/components/store/RatingStars";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const firstImage = product.images[0];
  const discount = calcDiscountPercent(product.price, product.compareAtPrice);
  const inStock =
    product.inStock ?? product.variants.some((v) => v.available > 0);
  const categoryName =
    typeof product.categoryId === "object" && product.categoryId
      ? (product.categoryId as CategoryRef).name
      : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-sand-deep/65 bg-surface shadow-[0_1px_3px_rgba(42,38,34,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-deep hover:shadow-[0_10px_28px_rgba(42,38,34,0.08)]">
      {/* Favorite toggle positioned outside Link so clicks don't navigate */}
      <div className="absolute end-2.5 top-2.5 z-10">
        <FavoriteButton
          productId={product._id}
          initialIsFavorite={Boolean(product.isFavorite)}
          variant="overlay"
        />
      </div>

      <Link
        href={`/product/${product.slug}`}
        className="flex flex-1 flex-col"
      >
        {/* Image */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-sand-light">
          <ProductImage
            publicId={firstImage?.publicId}
            alt={firstImage?.alt || product.title}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />

          {/* Badges */}
          <div className="absolute start-2.5 top-2.5 flex flex-col gap-1.5">
            {discount && inStock && (
              <span className="rounded-full bg-clay-dark px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                خصم {discount}%
              </span>
            )}
            {product.featured && !discount && inStock && (
              <span className="rounded-full bg-charcoal/85 px-2.5 py-0.5 text-[11px] font-semibold text-cream backdrop-blur-sm">
                مميز
              </span>
            )}
          </div>

          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-charcoal/35 backdrop-blur-[1px]">
              <span className="rounded-full bg-surface px-3.5 py-1 text-xs font-bold text-charcoal shadow-sm">
                نفدت الكمية
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <div className="mb-1 flex items-center justify-between gap-2">
            {categoryName ? (
              <span className="truncate text-[11px] font-semibold text-charcoal-soft">
                {categoryName}
              </span>
            ) : (
              <span />
            )}
            <RatingBadge
              ratingAverage={product.ratingAverage}
              ratingCount={product.ratingCount}
              reviewCount={product.reviewCount}
              compact
            />
          </div>

          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-charcoal transition-colors group-hover:text-clay-dark sm:text-[15px]">
            {product.title}
          </h3>

          <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-3">
            <span className="text-base font-extrabold text-clay-dark">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs font-medium text-charcoal-soft line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
