import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";
import {
  getPublicCategories,
  getPublicProducts,
  getPublicSettings,
} from "@/lib/server-api";
import { formatPrice } from "@/lib/format";
import { buildCategoryTree } from "@/lib/categories";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductImage } from "@/components/ui/ProductImage";

async function HomeContent() {
  const [{ categories }, { products: featuredProducts }, { products: latestProducts, offline }, { settings }] =
    await Promise.all([
      getPublicCategories(),
      getPublicProducts({ featured: "true", limit: 8, sort: "newest" }),
      getPublicProducts({ limit: 8, sort: "newest" }),
      getPublicSettings(),
    ]);

  const { superCategories } = buildCategoryTree(categories);
  const heroProducts =
    featuredProducts.length > 0 ? featuredProducts : latestProducts;
  const freeThreshold = settings.shipping.freeShippingThreshold;

  return (
    <div className="space-y-14 pb-8 sm:space-y-20">

      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-sand-deep/60 bg-hero-glow">
        <div className="bg-warm-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-clay/20 bg-surface/85 px-3.5 py-1.5 text-xs font-bold text-clay-dark shadow-xs backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              <span>اطلب في أقل من دقيقة — بدون حساب</span>
            </span>

            <h1 className="text-3xl font-extrabold leading-[1.2] tracking-tight text-charcoal sm:text-5xl lg:text-[52px]">
              اختيارات عصرية،
              <span className="block text-clay-dark">توصلك لباب البيت.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
              {settings.store.description ||
                "تصفح أحدث المنتجات المختارة بعناية، واختار طريقة الدفع اللي تريحك: عند الاستلام، فودافون كاش أو إنستاباي. شحن سريع لكل محافظات مصر."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/search"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-clay-dark px-7 text-sm font-bold text-white shadow-sm transition-all hover:bg-clay-hover hover:shadow-md sm:text-base"
              >
                <span>تسوق الآن</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
              {superCategories[0] && (
                <Link
                  href={`/category/${superCategories[0].slug}`}
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-sand-deep bg-surface px-6 text-sm font-bold text-charcoal transition-colors hover:border-clay hover:text-clay-dark"
                >
                  تصفح {superCategories[0].name}
                </Link>
              )}
            </div>

            {freeThreshold && (
              <p className="text-xs font-semibold text-charcoal-muted">
                شحن مجاني للطلبات فوق{" "}
                <span className="font-extrabold text-clay-dark">
                  {formatPrice(freeThreshold)}
                </span>
              </p>
            )}
          </div>

          {/* Hero Visual Cards */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="grid grid-cols-2 gap-4">
              {heroProducts.slice(0, 2).map((item, idx) => (
                <Link
                  key={item._id}
                  href={`/product/${item.slug}`}
                  className={`group overflow-hidden rounded-3xl border border-sand-deep/70 bg-surface shadow-[0_14px_40px_rgba(42,38,34,0.09)] transition-transform duration-300 hover:-translate-y-1 ${
                    idx === 1 ? "mt-8" : ""
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full bg-sand-light">
                    <ProductImage
                      publicId={item.images[0]?.publicId}
                      alt={item.title}
                      sizes="260px"
                      priority={idx === 0}
                      className="transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="line-clamp-1 text-xs font-bold text-charcoal">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-clay-dark">
                      {formatPrice(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
              {heroProducts.length === 0 && (
                <div className="col-span-2 flex aspect-[5/4] flex-col items-center justify-center rounded-3xl border border-sand-deep/70 bg-surface/80 p-8 text-center shadow-sm backdrop-blur">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-sand text-clay">
                    <Sparkles className="h-10 w-10" strokeWidth={1.6} />
                  </div>
                  <p className="mt-4 text-lg font-extrabold text-charcoal">
                    {settings.store.name}
                  </p>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    جودة مضمونة وتجربة طلب سريعة من الموبايل
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              icon: Zap,
              title: "طلب سريع",
              desc: "اطلب كضيف في أقل من دقيقة",
            },
            {
              icon: Truck,
              title: "شحن لكل المحافظات",
              desc: freeThreshold
                ? `مجاني فوق ${formatPrice(freeThreshold)}`
                : "توصيل سريع وآمن",
            },
            {
              icon: CreditCard,
              title: "دفع مرن",
              desc: "كاش أو فودافون كاش أو إنستاباي",
            },
            {
              icon: BadgeCheck,
              title: "جودة مضمونة",
              desc: "متابعة طلبك خطوة بخطوة",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-start gap-3 rounded-2xl border border-sand-deep/65 bg-surface p-4 shadow-[0_1px_2px_rgba(42,38,34,0.03)]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-clay-dark">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-charcoal">{title}</h2>
                <p className="mt-0.5 text-xs text-charcoal-muted">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {superCategories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-charcoal">الأقسام</h2>
              <p className="mt-1 text-sm text-charcoal-muted">
                اختار القسم الرئيسي أو تصفح الأقسام الفرعية مباشرة
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1 text-sm font-bold text-clay-dark hover:underline"
            >
              <span>كل المنتجات</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {superCategories.map((cat) => (
              <div
                key={cat._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-sand-deep/70 bg-surface transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <Link
                  href={`/category/${cat.slug}`}
                  className="group relative flex aspect-[5/3] overflow-hidden bg-sand-light"
                >
                  <ProductImage
                    publicId={cat.imagePublicId}
                    alt={cat.name}
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/25 to-transparent" />
                  <div className="relative z-10 mt-auto flex w-full items-center justify-between p-4">
                    <span className="text-base font-extrabold text-cream">
                      {cat.name}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream/20 text-cream backdrop-blur-sm transition-transform group-hover:-translate-x-1">
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
                {cat.subcategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-sand/70 bg-surface p-2.5">
                    {cat.subcategories.slice(0, 3).map((sub) => (
                      <Link
                        key={sub._id}
                        href={`/category/${sub.slug}`}
                        className="rounded-full bg-sand-light px-2.5 py-0.5 text-[11px] font-semibold text-charcoal-muted transition-colors hover:bg-clay-soft hover:text-clay-dark"
                      >
                        {sub.name}
                      </Link>
                    ))}
                    {cat.subcategories.length > 3 && (
                      <Link
                        href={`/category/${cat.slug}`}
                        className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-charcoal-muted hover:text-clay-dark"
                      >
                        +{cat.subcategories.length - 3}
                      </Link>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-charcoal">
                منتجات مميزة
              </h2>
              <p className="mt-1 text-sm text-charcoal-muted">
                الأكثر طلباً واختياراً من عملائنا
              </p>
            </div>
            <Link
              href="/search?sort=newest"
              className="inline-flex items-center gap-1 text-sm font-bold text-clay-dark hover:underline"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <ProductCard
                key={product._id}
                product={product}
                priority={idx < 2}
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-charcoal">
              وصل حديثاً
            </h2>
            <p className="mt-1 text-sm text-charcoal-muted">
              أحدث المنتجات المضافة للمتجر
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-sm font-bold text-clay-dark hover:underline"
          >
            <span>تصفح المتجر</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        {latestProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {latestProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-sand-deep bg-sand-light/60 px-6 py-14 text-center">
            <h3 className="text-lg font-bold text-charcoal">
              {offline ? "جاري الاتصال بالمتجر..." : "قريباً جداً منتجات جديدة"}
            </h3>
            <p className="mt-1.5 text-sm text-charcoal-muted">
              {offline
                ? "تأكد من تشغيل السيرفر (Express API) على API_URL ثم أعد تحميل الصفحة."
                : "تابعنا على السوشيال ميديا أو ارجع بعد شوية لتشوف أحدث التشكيلات."}
            </p>
          </div>
        )}
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-charcoal px-6 py-10 text-center text-cream sm:px-12 sm:py-14">
          <p className="text-xs font-bold tracking-wider text-sand">
            تجربة تسوق بسيطة وسريعة
          </p>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            جاهز تطلب دلوقتي؟
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-sand/80">
            مش محتاج تعمل حساب. اختار منتجاتك، اكتب بيانات التوصيل، وخلينا نوصلهالك في أسرع وقت.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/search"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-clay-dark px-7 text-sm font-bold text-white transition-colors hover:bg-clay"
            >
              <span>تصفح كل المنتجات</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/cart"
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-cream/25 bg-cream/10 px-6 text-sm font-bold text-cream transition-colors hover:bg-cream/20"
            >
              عرض السلة
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-72 animate-pulse rounded-3xl bg-sand-light" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-sand-light" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-sand-light" />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
