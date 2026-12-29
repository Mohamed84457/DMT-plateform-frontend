import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "DMT Market | تسوق أونلاين بسهولة",
    template: "%s | DMT Market",
  },
  description:
    "متجر DMT للمنتجات المختارة. اطلب في أقل من دقيقة مع شحن لكل محافظات مصر والدفع عند الاستلام أو فودافون كاش أو إنستاباي.",
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "DMT Market",
    title: "DMT Market | تسوق أونلاين بسهولة",
    description:
      "متجر DMT للمنتجات المختارة — اطلب في أقل من دقيقة بدون حساب.",
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFBF4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-cream font-sans text-charcoal antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
