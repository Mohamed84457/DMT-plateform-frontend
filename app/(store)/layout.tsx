import { Suspense } from "react";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import {
  FALLBACK_PUBLIC_SETTINGS,
  getPublicCategories,
  getPublicSettings,
} from "@/lib/server-api";

async function HeaderWithData() {
  const [{ categories }, { settings }] = await Promise.all([
    getPublicCategories(),
    getPublicSettings(),
  ]);
  return <StoreHeader categories={categories} storeName={settings.store.name} />;
}

async function FooterWithData() {
  const [{ categories }, { settings }] = await Promise.all([
    getPublicCategories(),
    getPublicSettings(),
  ]);
  return <StoreFooter categories={categories} settings={settings} />;
}

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<StoreHeader categories={[]} storeName="DMT Market" />}>
        <HeaderWithData />
      </Suspense>

      <main className="flex-1">{children}</main>

      <Suspense
        fallback={
          <StoreFooter categories={[]} settings={FALLBACK_PUBLIC_SETTINGS} />
        }
      >
        <FooterWithData />
      </Suspense>
    </div>
  );
}
