"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MessageSquare, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Pagination, PopulatedReview, ReviewProductRef } from "@/types/api";
import { Input } from "@/components/ui/FormFields";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "@/components/ui/StateViews";

function AdminReviewsContent() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin-reviews", q, rating, page],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: "20" });
      if (q.trim()) sp.set("q", q.trim());
      if (rating) sp.set("rating", rating);
      return apiFetch<{ reviews: PopulatedReview[]; pagination: Pagination }>(
        `/api/admin/reviews?${sp.toString()}`,
        { auth: "required" },
      );
    },
  });

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا التعليق نهائياً؟")) return;
    setDeletingId(id);
    try {
      await apiFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
        auth: "required",
      });
      toast.success("تم حذف التعليق");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-reviews"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
      ]);
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const reviews = query.data?.reviews ?? [];
  const pagination = query.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          إدارة التعليقات والتقييمات
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          مراجعة وحذف تعليقات وتقييمات العملاء على المنتجات
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-deep/75 bg-surface p-3.5">
        <div className="relative min-w-52 flex-1">
          <Input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث بنص التعليق أو اسم العميل..."
            className="h-10 ps-9"
          />
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
        </div>

        <select
          value={rating}
          onChange={(e) => {
            setRating(e.target.value);
            setPage(1);
          }}
          aria-label="تصفية بالتقييم"
          className="h-10 rounded-xl border border-sand-deep bg-cream px-3 text-xs font-bold text-charcoal"
        >
          <option value="">كل التقييمات</option>
          <option value="5">5 نجوم</option>
          <option value="4">4 نجوم</option>
          <option value="3">3 نجوم</option>
          <option value="2">نجمتان</option>
          <option value="1">نجمة واحدة</option>
        </select>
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
          title="لا توجد تعليقات مطابقة"
          description="ستظهر هنا تعليقات العملاء الموثّقين بعد استلام طلباتهم."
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
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-charcoal">
                        {review.userName}
                      </span>
                      {review.verifiedPurchase && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <BadgeCheck className="h-3 w-3" />
                          مشتري موثّق
                        </span>
                      )}
                      {product ? (
                        <Link
                          href={`/product/${product.slug}#reviews`}
                          target="_blank"
                          className="text-xs font-bold text-clay-dark hover:underline"
                        >
                          {product.title}
                        </Link>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-charcoal-soft">
                      {formatDate(review.createdAt)}
                      {review.isEdited ? " • تم التعديل" : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {review.rating !== null && (
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`التقييم ${review.rating} من 5`}
                      >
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
                    <Button
                      variant="danger"
                      size="sm"
                      loading={deletingId === review._id}
                      onClick={() => void handleDelete(review._id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </Button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal-muted">
                  {review.comment}
                </p>
              </article>
            );
          })}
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

export default function AdminReviewsPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <AdminReviewsContent />
    </AuthGuard>
  );
}
