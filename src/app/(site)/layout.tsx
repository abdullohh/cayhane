import { Header } from "@/components/site/Header";
import { Dock } from "@/components/site/Dock";
import { Footer } from "@/components/site/Footer";
import { Ambient } from "@/components/site/Ambient";
import { getChrome } from "@/lib/chrome";
import { dictionaries } from "@/lib/i18n";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const chrome = await getChrome();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-cream focus:p-3">
        {dictionaries[chrome.locale].nav.skip}
      </a>
      <Ambient />
      <Header {...chrome} />
      <main id="main" className="relative">{children}</main>
      <Footer {...chrome} />
      <Dock {...chrome} />
    </>
  );
}
