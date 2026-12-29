import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { getPublicCategories, getPublicProducts } from "@/lib/server-api";
import { egpStringToPiasters } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { CatalogFilters, PaginationBar } from "@/components/store/CatalogFilters";
import { EmptyState, Spinner } from "@/components/ui/StateViews";

export const metadata: Metadata = {
  title: "كل المنتجات والبحث",
  description: "ابحث وتصفح كل منتجات DMT Market حسب القسم والسعر والتوفر.",
};

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstStr(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

async function SearchResults({ searchParams }: SearchPageProps) {
  const [sp, { categories }] = await Promise.all([
    searchParams,
    getPublicCategories(),
  ]);

  const q = firstStr(sp.q)?.trim();
  const color = firstStr(sp.color)?.trim();
  const size = firstStr(sp.size)?.trim();
  const category = firstStr(sp.category)?.trim();
  const minPriceEgp = firstStr(sp.minPrice);
  const maxPriceEgp = firstStr(sp.maxPrice);
  const inStockParam = firstStr(sp.inStock) === "true" ? "true" : undefined;
  const onSaleParam = firstStr(sp.onSale) === "true" ? "true" : undefined;
  const sortRaw = firstStr(sp.sort);
  const sort =
    sortRaw === "oldest" ||
    sortRaw === "price_asc" ||
    sortRaw === "price_desc" ||
    sortRaw === "top_rated"
      ? sortRaw
      : "newest";
  const page = Math.max(1, Number(firstStr(sp.page)) || 1);

  const minPrice =
    minPriceEgp && Number.isFinite(egpStringToPiasters(minPriceEgp))
      ? egpStringToPiasters(minPriceEgp)
      : undefined;
  const maxPrice =
    maxPriceEgp && Number.isFinite(egpStringToPiasters(maxPriceEgp))
      ? egpStringToPiasters(maxPriceEgp)
      : undefined;

  const { products, pagination } = await getPublicProducts({
    q,
    color,
    size,
    category,
    minPrice,
    maxPrice,
    inStock: inStockParam,
    onSale: onSaleParam,
    sort,
    page,
    limit: 20,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          {q ? `نتائج البحث عن "${q}"` : "كل المنتجات"}
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          استخدم الفلاتر للوصول للمنتج المناسب بسرعة
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <CatalogFilters
            categories={categories}
            showCategoryFilter
            total={pagination.total}
          />
        </div>

        <div className="lg:col-span-9">
          {products.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
                {products.map((p, idx) => (
                  <ProductCard key={p._id} product={p} priority={idx < 3} />
                ))}
              </div>
              <PaginationBar page={pagination.page} pages={pagination.pages} />
            </>
          ) : (
            <EmptyState
              icon={<SearchX className="h-7 w-7" />}
              title="ملقيناش منتجات مطابقة"
              description="جرب كلمات بحث أبسط أو امسح الفلاتر عشان تشوف كل المتاح."
              action={
                <Link
                  href="/search"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-clay-dark px-5 text-sm font-bold text-white hover:bg-clay-hover"
                >
                  عرض كل المنتجات
                </Link>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<Spinner />}>
      <SearchResults {...props} />
    </Suspense>
  );
}
