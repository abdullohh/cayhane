import type { Metadata, Viewport } from "next";
import { Marcellus_SC, Forum, Montserrat } from "next/font/google";
import { getDict, getLocale } from "@/lib/prefs";
import "./globals.css";

// Marcellus SC is the brand display face but has no Cyrillic; Forum (same Roman-inscription lineage) fills Cyrillic glyphs.
const marcellus = Marcellus_SC({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-marcellus", display: "swap" });
const forum = Forum({ weight: "400", subsets: ["cyrillic"], variable: "--font-forum", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-montserrat", display: "swap" });

// Localized per visitor language (cookie), so uz/en visitors and their link previews aren't Russian.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title: { default: t.meta.title, template: "%s — Cayhane" },
    description: t.meta.description,
    openGraph: { type: "website", siteName: "Cayhane", title: t.meta.title, description: t.meta.description, images: ["/brand/hero-poster.jpg"] },
    icons: { icon: "/brand/hero-logo-icon.png" },
  };
}

export const viewport: Viewport = { themeColor: "#f9efe5", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${marcellus.variable} ${forum.variable} ${montserrat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
