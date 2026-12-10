import Link from "next/link";
import { dictionaries, type Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import type { Dish } from "@/lib/menu";
import { DishImage } from "./DishImage";

// One product system, three presentations. Proportions are fixed per variant so every card of a
// kind matches: feature 4:5 arch, tile 3:4 arch, row 60×76 arch thumbnail.

export function Price({ value, locale, className = "" }: { value: number; locale: Locale; className?: string }) {
  return <span className={`price ${className}`}>{formatPrice(value)}<small>{dictionaries[locale].currency}</small></span>;
}

type Common = { dish: Dish; locale: Locale };
type Action = { onOpen?: (id: number) => void; href?: string };

/** Link when there's an href (server pages), button that opens the dish sheet otherwise (menu). */
function Shell({ onClick, href, label, className, children }: { onClick: () => void; href?: string; label: string; className: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className={className} aria-label={label}>{children}</Link>
  ) : (
    <button type="button" onClick={onClick} className={className} aria-label={label}>{children}</button>
  );
}

/** Large card that opens a chapter: arch photo, title and price below it, aligned to the image edge. */
export function FeatureCard({ dish, locale, onOpen, href, priority, sizes = "(min-width:1024px) 320px, (min-width:768px) 260px, 72vw" }: Common & Action & { sizes?: string; priority?: boolean }) {
  return (
    <Shell href={href} onClick={() => onOpen?.(dish.id)} label={dish.name} className="group block w-full text-left">
      <DishImage src={dish.image} alt={dish.name} sizes={sizes} priority={priority} className="aspect-[4/5] w-full" />
      <span className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-4">
        <span className={`display min-w-0 text-[24px] leading-[1.05] ${dish.available ? "" : "text-muted line-through"}`}>{dish.name}</span>
        <Price value={dish.price} locale={locale} className="flex-none bg-burgundy px-3 py-2 text-[15px] text-cream [&_small]:opacity-90" />
      </span>
    </Shell>
  );
}

/** Compact card for horizontal rails: photo · divider · name (display face) · price row with an arrow marker. */
export function TileCard({ dish, locale, href, onOpen }: Common & Action) {
  return (
    <Shell href={href} onClick={() => onOpen?.(dish.id)} label={dish.name} className="group flex h-full w-full flex-col text-left">
      <DishImage src={dish.image} alt={dish.name} sizes="(min-width:1024px) 240px, 176px" className="aspect-[3/4] w-full" />
      <span className="mt-4 flex flex-1 flex-col border-t border-navy/15 pt-3">
        <span className="display min-h-[2.3em] text-[19px] leading-[1.15] transition-colors group-hover:text-burgundy">{dish.name}</span>
        <span className="mt-3 flex items-center justify-between gap-3">
          <Price value={dish.price} locale={locale} className="text-[15px] text-burgundy" />
          <span className="grid size-8 flex-none place-items-center rounded-full text-sm ring-1 ring-navy/25 transition-colors group-hover:bg-burgundy group-hover:text-cream group-hover:ring-burgundy" aria-hidden>→</span>
        </span>
      </span>
    </Shell>
  );
}

/** Printed-menu ledger line: thumbnail · name · dotted leader · price. */
export function RowCard({ dish, locale, onOpen }: Common & Action) {
  const t = dictionaries[locale];
  return (
    <button type="button" onClick={() => onOpen?.(dish.id)} className="group flex w-full items-center gap-4 border-b border-line py-3 text-left transition-colors active:bg-sand/60">
      <DishImage src={dish.image} alt="" name={dish.name} sizes="64px" arch="arch-sm" className="h-[76px] w-[60px] flex-none" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline">
          <span className={`text-[15px] font-semibold leading-snug ${dish.available ? "" : "text-muted line-through"}`}>{dish.name}</span>
          <span className="leader" aria-hidden />
          <Price value={dish.price} locale={locale} className="text-[15px] text-burgundy" />
        </span>
        {!dish.available && <span className="kicker mt-1 block text-muted">{t.menu.unavailable}</span>}
      </span>
    </button>
  );
}
