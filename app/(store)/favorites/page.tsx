"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useFavoritesStore } from "@/lib/favorites-store";
import { formatPrice } from "@/lib/format";
import type { FavoritesResponse } from "@/types/api";
import { ProductImage } from "@/components/ui/ProductImage";
import { RatingBadge } from "@/components/store/RatingStars";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

function FavoritesContent() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["my-favorites", page],
    queryFn: () =>
      apiFetch<FavoritesResponse>(`/api/me/favorites?page=${page}&limit=12`, {
        auth: "required",
      }),
  });

  const handleRemove = async (productId: string) => {
    setRemovingId(productId);
    try {
      await apiFetch(`/api/me/favorites/${encodeURIComponent(productId)}`, {
        method: "DELETE",
        auth: "required",
      });
      useFavoritesStore.getState().setFavorite(productId, false);
      toast.success("تمت إزالة المنتج من المفضلة");
      await queryClient.invalidateQueries({ queryKey: ["my-favorites"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setRemovingId(null);
    }
  };

  const favorites = query.data?.favorites ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
            المفضلة
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            المنتجات اللي حفظتها عشان ترجعلها بسرعة
          </p>
        </div>
        {pagination && pagination.total > 0 && (
          <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-charcoal">
            {pagination.total} منتج
          </span>
        )}
      </div>

      {query.isLoading && <Spinner label="جاري تحميل المفضلة..." />}
      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.data && favorites.length === 0 && (
        <EmptyState
          icon={<Heart className="h-7 w-7" />}
          title="قائمة المفضلة فاضية"
          description="اضغط على علامة القلب على أي منتج يعجبك عشان تحفظه هنا."
          action={
            <Link
              href="/search"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white hover:bg-clay-hover"
            >
              تصفح المنتجات
            </Link>
          }
        />
      )}

      {favorites.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {favorites.map((fav) => {
              const p = fav.product;
              const unavailable = !fav.isAvailable || !p;
              return (
                <article
                  key={fav._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-sand-deep/70 bg-surface"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-sand-light">
                    {p && fav.isAvailable ? (
                      <Link href={`/product/${p.slug}`} className="block h-full w-full">
                        <ProductImage
                          publicId={p.images[0]?.publicId}
                          alt={p.title}
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        />
                      </Link>
                    ) : (
                      <ProductImage
                        publicId={p?.images?.[0]?.publicId}
                        alt={p?.title ?? "منتج غير متاح"}
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="opacity-50"
                      />
                    )}

                    {unavailable && (
                      <div className="absolute inset-0 flex items-center justify-center bg-charcoal/40">
                        <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-charcoal">
                          غير متاح حالياً
                        </span>
                      </div>
                    )}
                    {!unavailable && p && !p.inStock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-charcoal/35">
                        <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-charcoal">
                          نفدت الكمية
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={removingId === fav.productId}
                      onClick={() => void handleRemove(fav.productId)}
                      aria-label="إزالة من المفضلة"
                      className="absolute end-2.5 top-2.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-rose-200 bg-surface/95 text-rose-600 shadow-sm hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    {p && (
                      <div className="mb-1">
                        <RatingBadge
                          ratingAverage={p.ratingAverage}
                          ratingCount={p.ratingCount}
                          reviewCount={p.reviewCount}
                          compact
                        />
                      </div>
                    )}
                    {p && fav.isAvailable ? (
                      <Link
                        href={`/product/${p.slug}`}
                        className="line-clamp-2 text-sm font-bold text-charcoal hover:text-clay-dark"
                      >
                        {p.title}
                      </Link>
                    ) : (
                      <p className="line-clamp-2 text-sm font-bold text-charcoal-muted">
                        {p?.title ?? "هذا المنتج لم يعد متوفراً"}
                      </p>
                    )}

                    {p && (
                      <p className="mt-auto pt-3 text-base font-extrabold text-clay-dark">
                        {formatPrice(p.price)}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                السابق
              </Button>
              <span className="px-3 text-sm font-bold text-charcoal">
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
        </>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <AuthGuard>
      <FavoritesContent />
    </AuthGuard>
  );
}
