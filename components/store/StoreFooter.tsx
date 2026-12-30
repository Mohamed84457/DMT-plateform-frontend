import { Suspense } from "react";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { CopyrightYear } from "@/components/ui/CopyrightYear";
import { getSuperCategories } from "@/lib/categories";
import type { Category, PublicSettings } from "@/types/api";

interface StoreFooterProps {
  categories: Category[];
  settings: PublicSettings;
}

export function StoreFooter({ categories, settings }: StoreFooterProps) {
  const { store, payments } = settings;
  const superCategories = getSuperCategories(categories);
  const whatsappDigits = store.whatsapp?.replace(/\D/g, "") || "";
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits.startsWith("0") ? `2${whatsappDigits}` : whatsappDigits}`
    : null;

  return (
    <footer className="mt-16 border-t border-sand-deep/40 bg-charcoal text-cream">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo variant="light" size="md" />
            <p className="max-w-xs text-sm leading-relaxed text-sand/80">
              {store.description ||
                "منتجات مختارة بعناية وجودة عالية، توصيل سريع لكل محافظات مصر مع إمكانية الطلب بدون حساب."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {payments.cod.enabled && (
                <span className="rounded-lg bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-sand">
                  الدفع عند الاستلام
                </span>
              )}
              {payments.vodafoneCash.enabled && (
                <span className="rounded-lg bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-sand">
                  فودافون كاش
                </span>
              )}
              {payments.instapay.enabled && (
                <span className="rounded-lg bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-sand">
                  إنستاباي
                </span>
              )}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-sand">روابط سريعة</h3>
            <ul className="space-y-2.5 text-sm text-cream/80">
              <li>
                <Link href="/" className="transition-colors hover:text-sand">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/search" className="transition-colors hover:text-sand">
                  كل المنتجات
                </Link>
              </li>
              <li>
                <Link href="/cart" className="transition-colors hover:text-sand">
                  سلة التسوق
                </Link>
              </li>
              <li>
                <Link
                  href="/account/orders"
                  className="transition-colors hover:text-sand"
                >
                  متابعة طلباتي
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-sand">الأقسام</h3>
            <ul className="space-y-2.5 text-sm text-cream/80">
              {superCategories.length > 0 ? (
                superCategories.slice(0, 6).map((cat) => (
                  <li key={cat._id}>
                    <Link
                      href={`/category/${cat.slug}`}
                      className="transition-colors hover:text-sand"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li className="text-cream/60">سيتم إضافة الأقسام قريباً</li>
              )}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-sand">تواصل معنا</h3>
            <ul className="space-y-3 text-sm text-cream/80">
              {store.phone && (
                <li>
                  <a
                    href={`tel:${store.phone}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-sand"
                    dir="ltr"
                  >
                    <Phone className="h-4 w-4 text-clay" />
                    <span>{store.phone}</span>
                  </a>
                </li>
              )}
              {whatsappHref && (
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-sand"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-400" />
                    <span>تواصل عبر واتساب</span>
                  </a>
                </li>
              )}
              {store.email && (
                <li>
                  <a
                    href={`mailto:${store.email}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-sand"
                    dir="ltr"
                  >
                    <Mail className="h-4 w-4 text-clay" />
                    <span>{store.email}</span>
                  </a>
                </li>
              )}
              {store.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-clay" />
                  <span>{store.address}</span>
                </li>
              )}
              {!store.phone && !whatsappHref && !store.email && !store.address && (
                <li className="text-cream/60">
                  يسعدنا تواصلك معنا عبر صفحاتنا على السوشيال ميديا.
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-cream/10 pt-6 text-xs text-cream/60 sm:flex-row">
          <p>
            © <Suspense fallback="2026"><CopyrightYear /></Suspense> {store.name || "DMT Market"}. جميع الحقوق محفوظة.
          </p>
          <p>شحن سريع لكل محافظات مصر</p>
        </div>
      </div>
    </footer>
  );
}
