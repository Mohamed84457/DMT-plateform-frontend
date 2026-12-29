import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CopyrightYear } from "@/components/ui/CopyrightYear";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-hero-glow">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandLogo size="md" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-surface/80 px-3.5 py-2 text-sm font-semibold text-charcoal shadow-xs backdrop-blur transition-colors hover:bg-surface hover:text-clay-dark"
        >
          <ArrowRight className="h-4 w-4" />
          <span>المتجر</span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4">
        <div className="w-full max-w-md animate-fade-in rounded-3xl border border-sand-deep/80 bg-surface p-6 shadow-[0_12px_40px_rgba(42,38,34,0.06)] sm:p-8">
          {children}
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-charcoal-soft">
        © <Suspense fallback="2026"><CopyrightYear /></Suspense> DMT Market — يمكنك الطلب كضيف بدون حساب في أي وقت
      </footer>
    </div>
  );
}
