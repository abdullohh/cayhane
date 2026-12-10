import type { Locale } from "@/lib/i18n";

/** Branch info as the client chrome needs it (already localized, serializable). */
export type BranchLite = { id: number; slug: string; name: string; address: string; hours: string; open: boolean; phone: string; lat: number; lng: number };
export type ChromeProps = { locale: Locale; branches: BranchLite[]; branchSlug: string; phone: string; telegram: string; instagram: string };
