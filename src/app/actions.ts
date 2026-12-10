"use server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n";
import { BRANCH_COOKIE, LOCALE_COOKIE } from "@/lib/prefs";

const YEAR = 60 * 60 * 24 * 365;

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: YEAR, sameSite: "lax" });
}

export async function setBranch(slug: string) {
  const exists = await db.branch.findFirst({ where: { slug, isActive: true }, select: { id: true } });
  if (!exists) return;
  (await cookies()).set(BRANCH_COOKIE, slug, { path: "/", maxAge: YEAR, sameSite: "lax" });
}
