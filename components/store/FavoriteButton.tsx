"use client";

import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/lib/auth-store";
import { useFavoritesStore } from "@/lib/favorites-store";
import { getArabicErrorMessage } from "@/lib/api";

interface FavoriteButtonProps {
  productId: string;
  initialIsFavorite?: boolean;
  variant?: "overlay" | "button";
  className?: string;
}

export function FavoriteButton({
  productId,
  initialIsFavorite = false,
  variant = "overlay",
  className = "",
}: FavoriteButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const loadedForUserId = useFavoritesStore((s) => s.loadedForUserId);
  const isInStore = useFavoritesStore((s) => s.ids.includes(productId));
  const pending = useFavoritesStore((s) => Boolean(s.pending[productId]));

  const isFavorite = user
    ? loadedForUserId === user.id
      ? isInStore
      : initialIsFavorite
    : false;

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.info("سجّل الدخول لحفظ المنتجات في المفضلة", {
        action: {
          label: "دخول",
          onClick: () =>
            router.push(`/login?next=${encodeURIComponent(pathname || "/")}`),
        },
      });
      return;
    }

    if (pending) return;

    try {
      const added = await useFavoritesStore.getState().toggle(productId);
      toast.success(added ? "اتضاف المنتج للمفضلة" : "اتشال المنتج من المفضلة");
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
        className={`inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold transition-all disabled:opacity-60 ${
          isFavorite
            ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
            : "border-sand-deep bg-surface text-charcoal hover:border-clay hover:text-clay-dark"
        } ${className}`}
      >
        <Heart
          className={`h-5 w-5 transition-transform ${
            isFavorite ? "scale-105 fill-rose-600 text-rose-600" : ""
          }`}
        />
        <span className="hidden sm:inline">
          {isFavorite ? "في المفضلة" : "المفضلة"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all active:scale-95 disabled:opacity-60 ${
        isFavorite
          ? "border-rose-200 bg-rose-50/95 text-rose-600 hover:bg-rose-100"
          : "border-sand-deep/70 bg-surface/90 text-charcoal hover:border-clay hover:text-clay-dark"
      } ${className}`}
    >
      <Heart
        className={`h-4 w-4 ${isFavorite ? "fill-rose-600 text-rose-600" : ""}`}
      />
    </button>
  );
}
