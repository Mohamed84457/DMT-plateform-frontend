"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { Spinner } from "@/components/ui/StateViews";
import type { UserRole } from "@/types/api";

interface AuthGuardProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

/**
 * Client-side guard for JWT-in-localStorage sessions (no httpOnly cookies).
 * The Express API enforces real authentication and authorization on every request.
 */
export function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const hydrated = useAuthStore((s) => s.hydrated);

  const hasSession = Boolean(user && (accessToken || refreshToken));

  useEffect(() => {
    if (!hydrated) return;
    if (!hasSession) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [hydrated, hasSession, pathname, router]);

  if (!hydrated || !hasSession) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="جاري التحقق من الجلسة..." />
      </div>
    );
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">
          ليس لديك صلاحية للوصول لهذه الصفحة
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          حسابك الحالي لا يملك الصلاحية المطلوبة لفتح هذا القسم.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-6 text-sm font-bold text-white transition-colors hover:bg-clay-hover"
        >
          العودة للمتجر
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
