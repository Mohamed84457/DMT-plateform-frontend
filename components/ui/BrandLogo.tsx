import Link from "next/link";

interface BrandLogoProps {
  variant?: "dark" | "light";
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-8",
  md: "h-10",
  lg: "h-12",
} as const;

/**
 * Default replaceable brand logo.
 * Replace public/logo.svg (for light backgrounds) and public/logo-light.svg (for dark backgrounds)
 * anytime without editing components.
 */
export function BrandLogo({
  variant = "dark",
  href = "/",
  size = "md",
  className = "",
}: BrandLogoProps) {
  const src = variant === "light" ? "/logo-light.svg" : "/logo.svg";

  const img = (
    // Using <img> keeps custom SVG logo replacement zero-config with Cloudinary image loader
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="DMT Market"
      className={`${SIZE_MAP[size]} w-auto select-none ${className}`}
    />
  );

  if (!href) return img;
  return (
    <Link
      href={href}
      aria-label="العودة للرئيسية - DMT Market"
      className="inline-flex shrink-0 items-center rounded-xl transition-opacity hover:opacity-90"
    >
      {img}
    </Link>
  );
}
