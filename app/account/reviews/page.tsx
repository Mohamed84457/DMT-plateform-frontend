"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Pagination, PopulatedReview, ReviewProductRef } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

export default function MyReviewsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["my-reviews", page],
    queryFn: () =>
      apiFetch<{ reviews: PopulatedReview[]; pagination: Pagination }>(
        `/api/me/reviews?page=${page}&limit=20`,
        { auth: "required" },
      ),
  });

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا التعليق؟")) return;
    setDeletingId(id);
    try {
      await apiFetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
        auth: "required",
      });
      toast.success("تم حذف التعليق");
      await queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const reviews = query.data?.reviews ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">تعليقاتي وتقييماتي</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          كل التقييمات والتعليقات اللي كتبتها على المنتجات اللي استلمتها
        </p>
      </div>

      {query.isLoading && <Spinner />}
      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.data && reviews.length === 0 && (
        <EmptyState
          icon={<MessageSquare className="h-7 w-7" />}
          title="لسه مكتبتش أي تعليقات"
          description="بعد ما تستلم أي طلب، تقدر تدخل صفحة المنتج وتشارك رأيك."
          action={
            <Link
              href="/account/orders"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white hover:bg-clay-hover"
            >
              عرض طلباتي
            </Link>
          }
        />
      )}

      {reviews.length > 0 && (
        <div className="space-y-3">
          {reviews.map((review) => {
            const product =
              typeof review.productId === "object" && review.productId
                ? (review.productId as ReviewProductRef)
                : null;
            return (
              <article
                key={review._id}
                className="rounded-2xl border border-sand-deep/75 bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    {product ? (
                      <Link
                        href={`/product/${product.slug}#reviews`}
                        className="text-sm font-extrabold text-clay-dark hover:underline"
                      >
                        {product.title}
                      </Link>
                    ) : (
                      <span className="text-sm font-bold text-charcoal-muted">
                        منتج
                      </span>
                    )}
                    <p className="mt-0.5 text-[11px] text-charcoal-soft">
                      {formatDate(review.createdAt)}
                      {review.isEdited ? " • تم التعديل" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {review.rating !== null && (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= review.rating!
                                ? "fill-amber-400 text-amber-500"
                                : "text-sand-deep"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={deletingId === review._id}
                      onClick={() => void handleDelete(review._id)}
                      aria-label="حذف التعليق"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-charcoal-muted">
                  {review.comment}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            السابق
          </Button>
          <span className="px-3 text-xs font-bold text-charcoal">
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
