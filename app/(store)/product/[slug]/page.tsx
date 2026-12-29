import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getRelatedProducts } from "@/lib/server-api";
import { formatPrice, safeDecodeSegment } from "@/lib/format";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ProductReviewsSection } from "@/components/store/ProductReviewsSection";
import { ProductCard } from "@/components/store/ProductCard";
import { Spinner } from "@/components/ui/StateViews";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

function buildCloudinaryOgUrl(publicId: string | undefined): string | undefined {
  if (!publicId) return undefined;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloud) return undefined;
  return `https://res.cloudinary.com/${cloud}/image/upload/f_jpg,q_auto,c_limit,w_1200/${publicId.replace(/^\/+/, "")}`;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(safeDecodeSegment(slug));
  if (!product) {
    return { title: "المنتج غير موجود" };
  }

  const ogImage = buildCloudinaryOgUrl(product.images[0]?.publicId);
  const description =
    product.description?.slice(0, 160) ||
    `${product.title} بسعر ${formatPrice(product.price)} — اطلب الآن من DMT Market.`;

  return {
    title: product.title,
    description,
    openGraph: {
      title: `${product.title} | ${formatPrice(product.price)}`,
      description,
      type: "website",
      locale: "ar_EG",
      ...(ogImage ? { images: [{ url: ogImage, alt: product.title }] } : {}),
    },
  };
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const { product, notFound: isMissing, offline } = await getProductBySlug(
    safeDecodeSegment(slug),
  );

  if (isMissing) {
    notFound();
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-xl font-extrabold text-charcoal">
          {offline ? "تعذر الاتصال بالسيرفر" : "المنتج غير متاح حالياً"}
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          حاول إعادة تحميل الصفحة بعد قليل.
        </p>
      </div>
    );
  }

  const { products: related } = await getRelatedProducts(product.slug, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <ProductDetailClient product={product} />

      <ProductReviewsSection productSlug={product.slug} />

      {related.length > 0 && (
        <section className="mt-14 border-t border-sand-deep/60 pt-10">
          <h2 className="mb-6 text-xl font-extrabold text-charcoal sm:text-2xl">
            منتجات ممكن تعجبك
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<Spinner />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
