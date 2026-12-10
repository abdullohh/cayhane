import "server-only";
import { cache } from "react";
import { db } from "./db";
import type { Locale } from "./i18n";

export type Settings = {
  phone: string;
  telegramBot: string;
  instagram: string;
  heroTitle: Record<Locale, string>;
  heroLine: Record<Locale, string>;
  promo: { enabled: boolean; categories: string[]; count: number };
};

const DEFAULTS: Settings = {
  phone: "+998555000555",
  telegramBot: "https://t.me/Cayhaneuz_bot",
  instagram: "https://instagram.com/cayhane.uz",
  heroTitle: { ru: "Çayhane", uz: "Çayhane", en: "Çayhane" },
  heroLine: { ru: "", uz: "", en: "" },
  promo: { enabled: true, categories: [], count: 6 },
};

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.siteSetting.findMany();
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as Settings;
});

export const displayPhone = (p: string) => p.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, "+998 $1 $2-$3-$4");
