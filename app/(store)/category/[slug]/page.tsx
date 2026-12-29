import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { getPublicCategories, getPublicProducts } from "@/lib/server-api";
import { egpStringToPiasters, safeDecodeSegment } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { CatalogFilters, PaginationBar } from "@/components/store/CatalogFilters";
import { EmptyState, Spinner } from "@/components/ui/StateViews";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstStr(val: string | string[] | undefined): string | undefined {
  return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = safeDecodeSegment(slug).trim().toLowerCase();
  const { categories } = await getPublicCategories();
  const category = categories.find((c) => c.slug.toLowerCase() === decodedSlug);
  const title = category ? category.name : "الأقسام";
  return {
    title,
    description: `تصفح منتجات قسم ${title} في متجر DMT Market مع شحن لكل محافظات مصر.`,
  };
}

async function CategoryCatalog({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, sp, { categories }] = await Promise.all([
    params,
    searchParams,
    getPublicCategories(),
  ]);

  const decodedSlug = safeDecodeSegment(slug).trim();
  const category = categories.find(
    (c) => c.slug.toLowerCase() === decodedSlug.toLowerCase(),
  );
  const q = firstStr(sp.q)?.trim();
  const color = firstStr(sp.color)?.trim();
  const size = firstStr(sp.size)?.trim();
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
    category: decodedSlug.toLowerCase(),
    q,
    color,
    size,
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
        <nav className="mb-2 text-xs font-medium text-charcoal-soft">
          <Link href="/" className="hover:text-clay-dark">
            الرئيسية
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-charcoal">{category?.name ?? decodedSlug}</span>
        </nav>
        <h1 className="text-2xl font-extrabold text-charcoal sm:text-3xl">
          {category?.name ?? "المنتجات"}
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <CatalogFilters total={pagination.total} />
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
              icon={<PackageSearch className="h-7 w-7" />}
              title="مفيش منتجات مطابقة للبحث"
              description="جرب تغير الفلاتر أو تتصفح كل المنتجات المتوفرة في المتجر."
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

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <Suspense fallback={<Spinner />}>
      <CategoryCatalog {...props} />
    </Suspense>
  );
}
