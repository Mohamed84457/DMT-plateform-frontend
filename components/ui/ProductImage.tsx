"use client";

import { useState } from "react";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";

interface ProductImageProps {
  publicId?: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  aspectClassName?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  objectFit?: "cover" | "contain";
}

export function ProductImage({
  publicId,
  alt,
  sizes,
  priority = false,
  className = "",
  aspectClassName = "",
  fill = true,
  width,
  height,
  objectFit = "cover",
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const hasCloud = Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);
  const isExternal = Boolean(
    publicId && (publicId.startsWith("/") || publicId.startsWith("http")),
  );
  const canRenderImage = Boolean(publicId && (hasCloud || isExternal) && !failed);

  if (!canRenderImage) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sand-light via-sand to-sand-deep/50 text-charcoal-soft ${aspectClassName} ${fill ? "absolute inset-0 h-full w-full" : ""} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream/80 text-clay/70 shadow-sm">
          <ShoppingBag className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <span className="mt-2 line-clamp-1 px-3 text-center text-[11px] font-medium text-charcoal-muted/80">
          {alt || "صورة المنتج"}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={publicId!}
      alt={alt}
      sizes={sizes}
      priority={priority}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      onError={() => setFailed(true)}
      className={`${objectFit === "contain" ? "object-contain" : "object-cover"} ${className}`}
    />
  );
}
