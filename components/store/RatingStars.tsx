"use client";

import { Star } from "lucide-react";
import { formatRating } from "@/lib/format";

export function RatingBadge({
  ratingAverage = 0,
  ratingCount = 0,
  reviewCount = 0,
  compact = false,
}: {
  ratingAverage?: number;
  ratingCount?: number;
  reviewCount?: number;
  compact?: boolean;
}) {
  if (ratingCount === 0 && reviewCount === 0) return null;

  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-charcoal-muted">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
      {ratingCount > 0 ? (
        <>
          <span className="text-charcoal">{formatRating(ratingAverage)}</span>
          <span className="text-charcoal-soft">({ratingCount})</span>
        </>
      ) : (
        <span className="text-charcoal-soft">
          {compact ? reviewCount : `${reviewCount} تعليق`}
        </span>
      )}
    </span>
  );
}

export function StarPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="اختر التقييم">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = value !== null && star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(value === star ? null : star)}
            aria-label={`${star} من 5`}
            aria-pressed={active}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              active
                ? "border-amber-300 bg-amber-50 text-amber-500"
                : "border-sand-deep bg-surface text-charcoal-soft hover:border-amber-300"
            }`}
          >
            <Star className={`h-4 w-4 ${active ? "fill-amber-400" : ""}`} />
          </button>
        );
      })}
      {value !== null && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="ms-1 cursor-pointer text-xs font-semibold text-charcoal-soft underline hover:text-charcoal"
        >
          مسح التقييم
        </button>
      )}
    </div>
  );
}
