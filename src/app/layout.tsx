import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/env";
import { dirOf } from "@/lib/i18n";
import { getLang } from "@/lib/lang-server";
import { HtmlLangSync } from "@/components/site/client-bits";

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Mazen Ibrahim | Business Growth Strategist",
    template: "%s | Mazen Ibrahim",
  },
  description: "Business Growth Strategist & Sales System Builder.",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14283E",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={dirOf(lang)} className={`${plexArabic.variable} ${inter.variable}`}>
      <body className="min-h-dvh antialiased">
        <HtmlLangSync />
        {children}
      </body>
    </html>
  );
}
