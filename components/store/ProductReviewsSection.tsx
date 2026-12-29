"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  MessageSquare,
  Pencil,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatDate, formatRating } from "@/lib/format";
import { reviewSchema } from "@/schemas";
import type { ProductReviewsResponse, Review } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Label, Textarea } from "@/components/ui/FormFields";
import { ErrorState, Spinner } from "@/components/ui/StateViews";
import { StarPicker } from "@/components/store/RatingStars";

type ReviewSort = "newest" | "oldest" | "highest_rating" | "lowest_rating";

export function ProductReviewsSection({ productSlug }: { productSlug: string }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const authHydrated = useAuthStore((s) => s.hydrated);

  const [sort, setSort] = useState<ReviewSort>("newest");
  const [page, setPage] = useState(1);

  // Create form state
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState<number | null>(5);
  const [newError, setNewError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editComment, setEditComment] = useState("");
  const [editRating, setEditRating] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["product-reviews", productSlug, sort, page, user?.id ?? "guest"],
    enabled: authHydrated,
    queryFn: () =>
      apiFetch<ProductReviewsResponse>(
        `/api/products/${encodeURIComponent(productSlug)}/reviews?sort=${sort}&page=${page}&limit=10`,
        { auth: "optional" },
      ),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["product-reviews", productSlug],
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewError(null);
    const parsed = reviewSchema.safeParse({
      comment: newComment,
      rating: newRating,
    });
    if (!parsed.success) {
      setNewError(parsed.error.issues[0]?.message || "تحقق من البيانات");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: "POST",
        auth: "required",
        body: {
          comment: parsed.data.comment,
          rating: parsed.data.rating ?? null,
        },
      });
      setNewComment("");
      setNewRating(5);
      setPage(1);
      toast.success("تم نشر تعليقك بنجاح");
      await invalidate();
    } catch (err) {
      const msg = getArabicErrorMessage(err);
      setNewError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review: Review) => {
    setEditingId(review._id);
    setEditComment(review.comment);
    setEditRating(review.rating ?? null);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setEditError(null);

    const parsed = reviewSchema.safeParse({
      comment: editComment,
      rating: editRating,
    });
    if (!parsed.success) {
      setEditError(parsed.error.issues[0]?.message || "تحقق من البيانات");
      return;
    }

    setSavingEdit(true);
    try {
      await apiFetch(`/api/reviews/${encodeURIComponent(editingId)}`, {
        method: "PATCH",
        auth: "required",
        body: {
          comment: parsed.data.comment,
          rating: parsed.data.rating ?? null,
        },
      });
      setEditingId(null);
      toast.success("تم تعديل تعليقك");
      await invalidate();
    } catch (err) {
      const msg = getArabicErrorMessage(err);
      setEditError(msg);
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا التعليق؟")) return;
    setDeletingId(reviewId);
    try {
      await apiFetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
        auth: "required",
      });
      if (editingId === reviewId) setEditingId(null);
      toast.success("تم حذف التعليق");
      await invalidate();
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const data = query.data;
  const summary = data?.summary;
  const eligibility = data?.eligibility;
  const reviews = data?.reviews ?? [];
  const pagination = data?.pagination;
  const isAdmin = user?.role === "admin";

  return (
    <section
      id="reviews"
      className="mt-14 border-t border-sand-deep/60 pt-10"
      aria-labelledby="reviews-heading"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="reviews-heading"
            className="text-xl font-extrabold text-charcoal sm:text-2xl"
          >
            آراء وتقييمات العملاء
          </h2>
          <p className="mt-1 text-sm text-charcoal-muted">
            تقييمات موثّقة من عملاء استلموا المنتج فعلياً
          </p>
        </div>

        {reviews.length > 0 && (
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as ReviewSort);
              setPage(1);
            }}
            aria-label="ترتيب التعليقات"
            className="h-9 cursor-pointer rounded-xl border border-sand-deep bg-surface px-3 text-xs font-bold text-charcoal focus:border-clay focus:outline-none sm:text-sm"
          >
            <option value="newest">الأحدث</option>
            <option value="oldest">الأقدم</option>
            <option value="highest_rating">الأعلى تقييماً</option>
            <option value="lowest_rating">الأقل تقييماً</option>
          </select>
        )}
      </div>

      {query.isLoading && !data && <Spinner label="جاري تحميل التعليقات..." />}
      {query.isError && (
        <ErrorState
          message={getArabicErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      )}

      {data && summary && eligibility && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Summary + Form / Eligibility */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-3xl border border-sand-deep/75 bg-surface p-5">
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <p className="text-4xl font-extrabold text-charcoal">
                    {summary.ratingCount > 0
                      ? formatRating(summary.ratingAverage)
                      : "—"}
                  </p>
                  <div className="mt-1 flex items-center justify-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          summary.ratingCount > 0 &&
                          star <= Math.round(summary.ratingAverage)
                            ? "fill-amber-400 text-amber-500"
                            : "text-sand-deep"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="min-w-0 flex-1 border-s border-sand ps-4 text-sm">
                  <p className="font-extrabold text-charcoal">
                    {summary.reviewCount} تعليق
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    {summary.ratingCount} تقييم بالنجوم
                  </p>
                </div>
              </div>

              {summary.ratingCount > 0 && (
                <div className="mt-5 space-y-2 border-t border-sand pt-4">
                  {(["5", "4", "3", "2", "1"] as const).map((starKey) => {
                    const count = summary.distribution[starKey] ?? 0;
                    const pct =
                      summary.ratingCount > 0
                        ? Math.round((count / summary.ratingCount) * 100)
                        : 0;
                    return (
                      <div key={starKey} className="flex items-center gap-2 text-xs">
                        <span className="flex w-7 shrink-0 items-center gap-0.5 font-bold text-charcoal">
                          {starKey}
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-light">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 shrink-0 text-end font-semibold text-charcoal-soft">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Eligibility / New Review Form */}
            {eligibility.canReview ? (
              <form
                onSubmit={handleCreate}
                className="rounded-3xl border border-clay/25 bg-clay-soft/45 p-5"
                noValidate
              >
                <h3 className="mb-3 text-base font-extrabold text-charcoal">
                  اكتب تقييمك وتعليقك
                </h3>
                <div className="space-y-3.5">
                  <div>
                    <Label>التقييم (اختياري)</Label>
                    <StarPicker
                      value={newRating}
                      onChange={setNewRating}
                      disabled={submitting}
                    />
                  </div>
                  <div>
                    <Label htmlFor="review-comment" required>
                      تعليقك
                    </Label>
                    <Textarea
                      id="review-comment"
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="شاركنا تجربتك مع جودة المنتج والمقاس..."
                      invalid={Boolean(newError)}
                    />
                    <FieldError message={newError ?? undefined} />
                  </div>
                  <Button type="submit" fullWidth loading={submitting}>
                    نشر التعليق
                  </Button>
                </div>
              </form>
            ) : (
              <div className="rounded-3xl border border-sand-deep/75 bg-sand-light/70 p-5 text-sm">
                {eligibility.reason === "UNAUTHENTICATED" && (
                  <div className="space-y-3">
                    <p className="font-bold text-charcoal">
                      سجّل الدخول لإضافة تعليقك
                    </p>
                    <p className="text-xs leading-relaxed text-charcoal-muted">
                      متاح للعملاء الذين اشتروا واستلموا المنتج فقط.
                    </p>
                    <Link
                      href={`/login?next=${encodeURIComponent(`${pathname}#reviews`)}`}
                      className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-clay-dark text-sm font-bold text-white hover:bg-clay-hover"
                    >
                      تسجيل الدخول
                    </Link>
                  </div>
                )}

                {eligibility.reason === "NOT_PURCHASED" && (
                  <div className="space-y-1.5">
                    <p className="font-bold text-charcoal">
                      التعليقات متاحة للمشترين فقط
                    </p>
                    <p className="text-xs leading-relaxed text-charcoal-muted">
                      يمكن فقط للعملاء الذين استلموا هذا المنتج كتابة تعليق أو تقييم لضمان المصداقية.
                    </p>
                  </div>
                )}

                {eligibility.reason === "ALREADY_REVIEWED" && eligibility.myReview && (
                  <div className="space-y-2.5">
                    <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                      <BadgeCheck className="h-4 w-4" />
                      <span>قمت بتقييم هذا المنتج من قبل</span>
                    </p>
                    <p className="rounded-xl bg-surface p-3 text-xs leading-relaxed text-charcoal-muted">
                      {eligibility.myReview.comment}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(eligibility.myReview!)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={deletingId === eligibility.myReview._id}
                        onClick={() => void handleDelete(eligibility.myReview!._id)}
                        className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reviews List */}
          <div className="space-y-4 lg:col-span-8">
            {/* Edit Modal / Inline Card */}
            {editingId && (
              <form
                onSubmit={handleSaveEdit}
                className="rounded-3xl border border-clay/40 bg-surface p-5 shadow-sm"
                noValidate
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-charcoal">
                    تعديل تعليقك
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-sand"
                    aria-label="إغلاق التعديل"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <Label>التقييم (اختياري)</Label>
                    <StarPicker
                      value={editRating}
                      onChange={setEditRating}
                      disabled={savingEdit}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-review-comment" required>
                      التعليق
                    </Label>
                    <Textarea
                      id="edit-review-comment"
                      rows={3}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      invalid={Boolean(editError)}
                    />
                    <FieldError message={editError ?? undefined} />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" loading={savingEdit}>
                      حفظ التعديل
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      إلغاء
                    </Button>
                  </div>
                </div>
              </form>
            )}

            {reviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-sand-deep bg-sand-light/50 px-6 py-12 text-center">
                <MessageSquare className="mb-3 h-8 w-8 text-clay/70" />
                <p className="text-base font-bold text-charcoal">
                  لسه مفيش تعليقات على المنتج ده
                </p>
                <p className="mt-1 text-xs text-charcoal-muted">
                  أول عميل يستلم المنتج يقدر يشارك رأيه هنا.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => {
                  const canEdit = Boolean(review.isMine);
                  const canDelete = Boolean(review.isMine || isAdmin);
                  return (
                    <article
                      key={review._id}
                      className="rounded-2xl border border-sand-deep/70 bg-surface p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sand text-sm font-extrabold text-charcoal">
                            {review.userName.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-sm font-extrabold text-charcoal">
                                {review.userName}
                              </p>
                              {review.verifiedPurchase && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  <BadgeCheck className="h-3 w-3" />
                                  مشتري موثّق
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-charcoal-soft">
                              {formatDate(review.createdAt)}
                              {review.isEdited ? " • تم التعديل" : ""}
                            </p>
                          </div>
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

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => startEdit(review)}
                              aria-label="تعديل التعليق"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-charcoal-muted hover:bg-sand hover:text-charcoal"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              disabled={deletingId === review._id}
                              onClick={() => void handleDelete(review._id)}
                              aria-label="حذف التعليق"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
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
        </div>
      )}
    </section>
  );
}
