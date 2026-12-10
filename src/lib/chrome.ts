import "server-only";
import { uniformHours, isOpenAt } from "./hours";
import { loc } from "./i18n";
import { getBranch, getBranches, getLocale } from "./prefs";
import { getSettings } from "./settings";
import type { ChromeProps, BranchLite } from "@/components/site/types";

export async function getChrome(): Promise<ChromeProps> {
  const [locale, branches, branch, s] = await Promise.all([getLocale(), getBranches(), getBranch(), getSettings()]);
  const lite: BranchLite[] = branches.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: loc(b, "name", locale),
    address: loc(b, "address", locale),
    hours: uniformHours(b.openingHours) ?? "",
    open: isOpenAt(b.openingHours),
    phone: b.phone,
    lat: b.lat,
    lng: b.lng,
  }));
  return { locale, branches: lite, branchSlug: branch?.slug ?? "", phone: s.phone, telegram: s.telegramBot, instagram: s.instagram };
}
