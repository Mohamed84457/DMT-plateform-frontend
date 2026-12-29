"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Heart, KeyRound, LayoutDashboard, LogOut, MapPin, MessageSquare, Package } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuthStore } from "@/lib/auth-store";
import { apiFetch } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/account/orders", label: "طلباتي", icon: Package },
  { href: "/favorites", label: "المفضلة", icon: Heart },
  { href: "/account/reviews", label: "تعليقاتي", icon: MessageSquare },
  { href: "/account/addresses", label: "حسابي وعناويني", icon: MapPin },
  { href: "/account/security", label: "الأمان", icon: KeyRound },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isStaff = user?.role === "admin" || user?.role === "manager";

  const handleLogout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST", auth: "optional" });
    } catch {
      // Clear local session regardless
    }
    useAuthStore.getState().clearSession();
    toast.success("تم تسجيل الخروج");
    router.replace("/");
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-cream">
        <header className="sticky top-0 z-30 border-b border-sand-deep/70 bg-cream/92 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <BrandLogo size="sm" />
            <div className="flex items-center gap-2">
              {isStaff && (
                <Link
                  href="/admin"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-clay-soft px-3 text-xs font-bold text-clay-dark hover:bg-clay-dark hover:text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>لوحة الإدارة</span>
                </Link>
              )}
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sand-deep bg-surface px-3 text-xs font-bold text-charcoal hover:border-clay"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>المتجر</span>
              </Link>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-12 lg:gap-6">
          {/* Mobile compact user strip + horizontal pill nav */}
          <div className="space-y-3 lg:hidden">
            {user && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand-deep/75 bg-surface p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-sm font-extrabold text-clay-dark">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-charcoal">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-charcoal-soft" dir="ltr">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100"
                  aria-label="تسجيل الخروج"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}

            <nav
              aria-label="أقسام الحساب"
              className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
            >
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${
                      active
                        ? "border-clay-dark bg-clay-dark text-white shadow-xs"
                        : "border-sand-deep bg-surface text-charcoal hover:bg-sand-light"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop Sidebar */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24 rounded-3xl border border-sand-deep/75 bg-surface p-4">
              {user && (
                <div className="mb-4 border-b border-sand px-2 pb-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-clay-soft text-base font-extrabold text-clay-dark">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <p className="mt-2.5 truncate text-sm font-extrabold text-charcoal">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-charcoal-soft" dir="ltr">
                    {user.email}
                  </p>
                </div>
              )}

              <nav className="flex flex-col gap-1.5">
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                        active
                          ? "bg-clay-dark text-white"
                          : "text-charcoal hover:bg-sand-light"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 inline-flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-start text-sm font-bold text-rose-700 transition-colors hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>خروج</span>
                </button>
              </nav>
            </div>
          </aside>

          {/* Content */}
          <main className="lg:col-span-9">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
