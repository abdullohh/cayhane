import type { Metadata } from "next";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { Words } from "@/components/Reveal";
import { PageHeader } from "@/components/layout";
import { getMenu } from "@/lib/menu";
import { getDict, getLocale } from "@/lib/prefs";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: t.menu.title, description: t.meta.description };
}

export default async function MenuPage() {
  const [locale, t, s] = await Promise.all([getLocale(), getDict(), getSettings()]);
  const categories = await getMenu(locale);
  const total = categories.reduce((n, c) => n + c.dishes.length, 0);

  return (
    <div className="pt-topbar">
      <PageHeader kicker={`Çayhane · ${t.menu.items(total)}`} title={<Words text={t.menu.title} />} note={t.menu.priceNote} fitText={t.menu.title} />
      <MenuBrowser categories={categories} locale={locale} telegram={s.telegramBot} />
    </div>
  );
}
