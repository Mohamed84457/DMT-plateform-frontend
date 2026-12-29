"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled UI error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 text-rose-600">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-extrabold text-charcoal">
        حدث خطأ غير متوقع
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal-muted">
        حصلت مشكلة أثناء عرض الصفحة. جرب إعادة المحاولة أو ارجع للصفحة الرئيسية.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>إعادة المحاولة</Button>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-sand-deep bg-surface px-5 text-sm font-semibold text-charcoal transition-colors hover:border-clay"
        >
          الصفحة الرئيسية
        </Link>
      </div>
    </main>
  );
}
