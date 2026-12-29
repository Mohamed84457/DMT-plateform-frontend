"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Heart,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Store,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCartStore } from "@/lib/cart-store";
import { useFavoritesStore } from "@/lib/favorites-store";
import { useAuthStore } from "@/lib/auth-store";
import { apiFetch } from "@/lib/api";
import { safeDecodeSegment } from "@/lib/format";
import type { Category } from "@/types/api";

interface StoreHeaderProps {
  categories: Category[];
  storeName?: string;
}

export function StoreHeader({ categories, storeName = "DMT Market" }: StoreHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [searchPath, setSearchPath] = useState<string | null>(null);
  const [accountPath, setAccountPath] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const menuOpen = menuPath === pathname;
  const searchOpen = searchPath === pathname;
  const accountOpen = accountPath === pathname;

  // Lock page scroll and allow Escape to close the mobile drawer
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Close desktop account dropdown on outside click or Escape
  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountPath(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountPath(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const cartItems = useCartStore((s) => s.items);
  const cartHydrated = useCartStore((s) => s.hydrated);
  const favoriteCount = useFavoritesStore((s) => s.ids.length);
  const user = useAuthStore((s) => s.user);
  const authHydrated = useAuthStore((s) => s.hydrated);

  const totalCount = cartHydrated
    ? cartItems.reduce((sum, i) => sum + i.qty, 0)
    : 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchPath(null);
    setMenuPath(null);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  const handleLogout = async () => {
    setAccountPath(null);
    setMenuPath(null);
    try {
      await apiFetch("/api/auth/logout", { method: "POST", auth: "optional" });
    } catch {
      // Clear local session regardless
    }
    useAuthStore.getState().clearSession();
    toast.success("تم تسجيل الخروج");
    router.push("/");
  };

  const isStaff = user?.role === "admin" || user?.role === "manager";
  const topCategories = categories.slice(0, 6);
  const decodedPathname = safeDecodeSegment(pathname);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-sand-deep/70 bg-cream/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Right side (RTL start): Mobile menu button + Logo */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMenuPath(pathname)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-charcoal transition-colors hover:bg-sand lg:hidden"
            aria-label="فتح القائمة"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo size="md" />
        </div>

        {/* Center nav (desktop) */}
        <nav
          aria-label="الأقسام الرئيسية"
          className="hidden items-center gap-1 lg:flex"
        >
          <Link
            href="/"
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              pathname === "/"
                ? "bg-sand text-clay-dark"
                : "text-charcoal hover:bg-sand-light hover:text-clay-dark"
            }`}
          >
            الرئيسية
          </Link>
          <Link
            href="/search"
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              pathname === "/search"
                ? "bg-sand text-clay-dark"
                : "text-charcoal hover:bg-sand-light hover:text-clay-dark"
            }`}
          >
            كل المنتجات
          </Link>
          {topCategories.map((cat) => {
            const active = decodedPathname === `/category/${cat.slug}`;
            return (
              <Link
                key={cat._id}
                href={`/category/${cat.slug}`}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? "bg-sand text-clay-dark"
                    : "text-charcoal hover:bg-sand-light hover:text-clay-dark"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </nav>

        {/* Left side (RTL end): Search, Account, Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Desktop search form */}
          <form onSubmit={handleSearch} className="relative hidden md:block">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن منتج..."
              aria-label="البحث عن منتج"
              className="h-10 w-44 rounded-full border border-sand-deep bg-surface ps-9 pe-3.5 text-sm text-charcoal placeholder:text-charcoal-soft/80 transition-all focus:w-56 focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/15"
            />
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
          </form>

          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => setSearchPath(searchOpen ? null : pathname)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-charcoal transition-colors hover:bg-sand md:hidden"
            aria-label="بحث"
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          {/* Favorites shortcut */}
          {authHydrated && user && (
            <Link
              href="/favorites"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-charcoal transition-colors hover:bg-sand hover:text-rose-700"
              aria-label={`المفضلة (${favoriteCount} منتج)`}
            >
              <Heart className="h-5 w-5" />
              {favoriteCount > 0 && (
                <span className="absolute -top-0.5 end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white">
                  {favoriteCount}
                </span>
              )}
            </Link>
          )}

          {/* Account menu */}
          <div className="relative" ref={accountMenuRef}>
            {authHydrated && user ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountPath(accountOpen ? null : pathname)}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-sand-deep bg-surface px-2.5 text-sm font-semibold text-charcoal transition-colors hover:border-clay"
                  aria-label="حسابي"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-clay-soft text-xs font-bold text-clay-dark">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-24 truncate sm:inline">
                    {user.name.split(" ")[0]}
                  </span>
                </button>

                {accountOpen && (
                  <div className="absolute end-0 top-12 z-50 w-56 rounded-2xl border border-sand-deep bg-surface p-2 shadow-lg">
                      <div className="border-b border-sand px-3 py-2">
                        <p className="truncate text-sm font-bold text-charcoal">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-charcoal-soft" dir="ltr">
                          {user.email}
                        </p>
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {isStaff && (
                          <Link
                            href="/admin"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-clay-dark transition-colors hover:bg-clay-soft"
                          >
                            <LayoutDashboard className="h-4 w-4" />
                            <span>لوحة الإدارة</span>
                          </Link>
                        )}
                        <Link
                          href="/favorites"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-sand-light"
                        >
                          <Heart className="h-4 w-4 text-rose-600" />
                          <span>المفضلة</span>
                        </Link>
                        <Link
                          href="/account/orders"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-sand-light"
                        >
                          <Package className="h-4 w-4 text-charcoal-muted" />
                          <span>طلباتي</span>
                        </Link>
                        <Link
                          href="/account/addresses"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-sand-light"
                        >
                          <User className="h-4 w-4 text-charcoal-muted" />
                          <span>حسابي وعناويني</span>
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>تسجيل الخروج</span>
                        </button>
                      </div>
                    </div>
                )}
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-sand sm:px-3"
                aria-label="تسجيل الدخول"
              >
                <User className="h-5 w-5" />
                <span className="hidden sm:inline">دخول</span>
              </Link>
            )}
          </div>

          {/* Cart button */}
          <Link
            href="/cart"
            className="relative inline-flex h-10 items-center gap-1.5 rounded-xl bg-charcoal px-3 text-sm font-bold text-cream transition-colors hover:bg-clay-dark"
            aria-label={`سلة التسوق (${totalCount} منتج)`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">السلة</span>
            <span
              className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-extrabold ${
                totalCount > 0 ? "bg-clay text-white" : "bg-cream/20 text-cream"
              }`}
            >
              {totalCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Expandable mobile search bar */}
      {searchOpen && (
        <div className="border-t border-sand-deep/60 bg-cream px-4 py-3 md:hidden">
          <form onSubmit={handleSearch} className="relative flex gap-2">
            <div className="relative flex-1">
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن منتج بالاسم..."
                className="h-11 w-full rounded-xl border border-sand-deep bg-surface ps-10 pe-3 text-sm text-charcoal focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/15"
              />
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
            </div>
            <button
              type="submit"
              className="h-11 cursor-pointer rounded-xl bg-clay-dark px-4 text-sm font-bold text-white"
            >
              بحث
            </button>
          </form>
        </div>
      )}

      </header>

      {/* Mobile slide-over drawer rendered in body portal so header backdrop-blur never traps it */}
      {menuOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="قائمة التنقل"
          >
            <div
              className="animate-backdrop fixed inset-0 bg-charcoal/55 backdrop-blur-[2px]"
              onClick={() => setMenuPath(null)}
            />
            <aside className="animate-drawer-start relative z-10 flex h-dvh w-[84vw] max-w-xs flex-col bg-cream shadow-2xl">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-sand-deep/80 bg-surface px-4 pb-3.5 pt-[max(0.875rem,env(safe-area-inset-top))]">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMenuPath(null)}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-sand-light text-charcoal transition-colors hover:bg-sand"
                  aria-label="إغلاق القائمة"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
                {/* User Summary */}
                {user && (
                  <div className="mb-4 flex items-center gap-3 rounded-2xl border border-sand-deep/70 bg-surface p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-sm font-extrabold text-clay-dark">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-charcoal">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-charcoal-soft" dir="ltr">
                        {user.email}
                      </p>
                    </div>
                  </div>
                )}

                {/* Quick Search inside drawer */}
                <form onSubmit={handleSearch} className="relative mb-4">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`ابحث في ${storeName}...`}
                    aria-label="البحث عن منتج"
                    className="h-11 w-full rounded-xl border border-sand-deep bg-surface ps-10 pe-3 text-sm text-charcoal placeholder:text-charcoal-soft/80 focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/15"
                  />
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
                </form>

                {/* Main links */}
                <div className="space-y-1">
                  <Link
                    href="/"
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                      pathname === "/"
                        ? "bg-clay-dark text-white shadow-xs"
                        : "text-charcoal hover:bg-sand"
                    }`}
                  >
                    <Home className="h-4 w-4 shrink-0" />
                    <span>الرئيسية</span>
                  </Link>
                  <Link
                    href="/search"
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                      pathname === "/search"
                        ? "bg-clay-dark text-white shadow-xs"
                        : "text-charcoal hover:bg-sand"
                    }`}
                  >
                    <Store className="h-4 w-4 shrink-0" />
                    <span>كل المنتجات</span>
                  </Link>
                  <Link
                    href="/favorites"
                    className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                      pathname === "/favorites"
                        ? "bg-clay-dark text-white shadow-xs"
                        : "text-charcoal hover:bg-sand"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Heart className="h-4 w-4 shrink-0" />
                      <span>المفضلة</span>
                    </span>
                    {favoriteCount > 0 && (
                      <span
                        className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold ${
                          pathname === "/favorites"
                            ? "bg-cream text-clay-dark"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {favoriteCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/cart"
                    className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                      pathname === "/cart"
                        ? "bg-clay-dark text-white shadow-xs"
                        : "text-charcoal hover:bg-sand"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <ShoppingBag className="h-4 w-4 shrink-0" />
                      <span>سلة التسوق</span>
                    </span>
                    {totalCount > 0 && (
                      <span
                        className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold ${
                          pathname === "/cart"
                            ? "bg-cream text-clay-dark"
                            : "bg-clay-dark text-white"
                        }`}
                      >
                        {totalCount}
                      </span>
                    )}
                  </Link>
                </div>

                {/* Categories */}
                {categories.length > 0 && (
                  <div className="mt-5">
                    <p className="mb-2 px-3.5 text-[11px] font-extrabold uppercase tracking-wide text-charcoal-soft">
                      الأقسام
                    </p>
                    <div className="space-y-1">
                      {categories.map((cat) => {
                        const active = decodedPathname === `/category/${cat.slug}`;
                        return (
                          <Link
                            key={cat._id}
                            href={`/category/${cat.slug}`}
                            onClick={() => setMenuPath(null)}
                            className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                              active
                                ? "bg-sand text-clay-dark"
                                : "text-charcoal hover:bg-sand-light"
                            }`}
                          >
                            <span className="truncate">{cat.name}</span>
                            <ChevronLeft className="h-4 w-4 shrink-0 text-charcoal-soft" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Account / Staff links */}
                {user && (
                  <div className="mt-5 border-t border-sand-deep/80 pt-4">
                    <p className="mb-2 px-3.5 text-[11px] font-extrabold uppercase tracking-wide text-charcoal-soft">
                      حسابي
                    </p>
                    <div className="space-y-1">
                      {isStaff && (
                        <Link
                          href="/admin"
                          className="flex min-h-11 items-center gap-3 rounded-xl bg-clay-soft px-3.5 py-2.5 text-sm font-bold text-clay-dark"
                        >
                          <LayoutDashboard className="h-4 w-4 shrink-0" />
                          <span>لوحة الإدارة</span>
                        </Link>
                      )}
                      <Link
                        href="/account/orders"
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-sand"
                      >
                        <Package className="h-4 w-4 shrink-0 text-charcoal-muted" />
                        <span>طلباتي</span>
                      </Link>
                      <Link
                        href="/account/addresses"
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-sand"
                      >
                        <MapPin className="h-4 w-4 shrink-0 text-charcoal-muted" />
                        <span>عناويني</span>
                      </Link>
                      <Link
                        href="/account/security"
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-charcoal hover:bg-sand"
                      >
                        <KeyRound className="h-4 w-4 shrink-0 text-charcoal-muted" />
                        <span>الأمان وكلمة المرور</span>
                      </Link>
                    </div>
                  </div>
                )}
              </nav>

              {/* Drawer Footer */}
              <div className="border-t border-sand-deep/80 bg-surface px-3 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-100"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark text-sm font-bold text-white"
                    >
                      دخول
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-sand-deep bg-cream text-sm font-bold text-charcoal"
                    >
                      حساب جديد
                    </Link>
                  </div>
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
