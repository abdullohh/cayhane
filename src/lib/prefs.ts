import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { DEFAULT_LOCALE, dictionaries, isLocale, type Locale } from "./i18n";

export const LOCALE_COOKIE = "cay_locale";
export const BRANCH_COOKIE = "cay_branch";

export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
});

export const getDict = async () => dictionaries[await getLocale()];

export const getBranches = cache(() =>
  db.branch.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { openingHours: { orderBy: { dayOfWeek: "asc" } } } }),
);

/** The visitor's chosen branch (cookie), falling back to the first active one. */
export const getBranch = cache(async () => {
  const branches = await getBranches();
  const slug = (await cookies()).get(BRANCH_COOKIE)?.value;
  return branches.find((b) => b.slug === slug) ?? branches[0] ?? null;
});

export type BranchWithHours = Awaited<ReturnType<typeof getBranches>>[number];
