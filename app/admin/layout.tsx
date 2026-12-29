"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuthStore } from "@/lib/auth-store";
import { apiFetch } from "@/lib/api";
import { USER_ROLE_LABEL } from "@/lib/format";

const ALL_NAV = [
  { href: "/admin", label: "ملخص المتجر", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/products", label: "المنتجات", icon: Package, adminOnly: false },
  { href: "/admin/categories", label: "الأقسام", icon: FolderTree, adminOnly: false },
  { href: "/admin/orders", label: "الطلبات", icon: ShoppingBag, adminOnly: true },
  { href: "/admin/reviews", label: "التعليقات", icon: MessageSquare, adminOnly: true },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings, adminOnly: true },
  { href: "/admin/users", label: "المستخدمين", icon: Users, adminOnly: true },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const navItems = ALL_NAV.filter(
    (item) => !item.adminOnly || user?.role === "admin",
  );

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

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-cream/10 px-4 pb-3.5 pt-[max(1rem,env(safe-area-inset-top))] lg:px-5">
        <BrandLogo variant="light" size="sm" href="/admin" />
        <button
          type="button"
          onClick={() => setDrawerPath(null)}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-cream/10 text-sand hover:bg-cream/20 lg:hidden"
          aria-label="إغلاق"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                active
                  ? "bg-clay text-white shadow-xs"
                  : "text-sand/85 hover:bg-cream/10 hover:text-cream"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-cream/10 px-3 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        {user && (
          <div className="mb-2 rounded-xl bg-cream/8 px-3 py-2.5">
            <p className="truncate text-sm font-bold text-cream">{user.name}</p>
            <p className="text-[11px] font-semibold text-sand/80">
              {USER_ROLE_LABEL[user.role]}
            </p>
          </div>
        )}
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-sand/85 hover:bg-cream/10 hover:text-cream"
        >
          <ArrowRight className="h-4 w-4" />
          <span>عرض المتجر</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-0.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-rose-300 hover:bg-rose-500/15"
        >
          <LogOut className="h-4 w-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );

  return (
    <AuthGuard allowedRoles={["admin", "manager"]}>
      <div className="flex min-h-screen bg-cream">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-charcoal lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className="fixed inset-0 z-[100] flex lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="قائمة لوحة الإدارة"
            >
              <div
                className="animate-backdrop fixed inset-0 bg-charcoal/55 backdrop-blur-[2px]"
                onClick={() => setDrawerPath(null)}
              />
              <aside className="animate-drawer-start relative z-10 h-dvh w-[84vw] max-w-72 bg-charcoal shadow-2xl">
                {sidebarContent}
              </aside>
            </div>,
            document.body,
          )}

        {/* Main area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sand-deep/70 bg-cream/92 px-4 backdrop-blur-md lg:hidden">
            <button
              type="button"
              onClick={() => setDrawerPath(pathname)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-charcoal hover:bg-sand"
              aria-label="فتح قائمة الإدارة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo size="sm" href="/admin" />
            <Link
              href="/"
              className="rounded-lg bg-sand px-2.5 py-1.5 text-xs font-bold text-charcoal"
            >
              المتجر
            </Link>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
