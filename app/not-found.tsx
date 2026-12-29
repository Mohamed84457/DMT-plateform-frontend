import Link from "next/link";
import { Compass } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center px-4 py-16 text-center">
      <BrandLogo size="lg" className="mb-8" />
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-sand text-clay">
        <Compass className="h-8 w-8" strokeWidth={1.6} />
      </div>
      <p className="text-sm font-bold tracking-wider text-clay-dark">404</p>
      <h1 className="mt-1 text-2xl font-extrabold text-charcoal sm:text-3xl">
        الصفحة مش موجودة
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal-muted">
        يبدو أن الرابط اتغير أو الصفحة اتمسحت. تقدر ترجع للرئيسية أو تتصفح أحدث المنتجات.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white transition-colors hover:bg-clay-hover"
        >
          العودة للرئيسية
        </Link>
        <Link
          href="/search"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-sand-deep bg-surface px-6 text-sm font-semibold text-charcoal transition-colors hover:border-clay hover:text-clay-dark"
        >
          تصفح المنتجات
        </Link>
      </div>
    </main>
  );
}
