"use client";

export default function cloudinaryLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  if (!src) return "";
  // Local static assets (e.g. /logo.svg)
  if (src.startsWith("/")) return `${src}?w=${width}`;
  // External absolute URLs (e.g. Google profile photo, already-signed URLs)
  if (src.startsWith("http://") || src.startsWith("https://")) return src;

  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloud) return "";

  const safeSrc = src.replace(/^\/+/, "");
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${safeSrc}`;
}
