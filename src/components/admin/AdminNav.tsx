"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Обзор" },
  { href: "/admin/reservations", label: "Брони", count: "reservations" },
  { href: "/admin/products", label: "Блюда" },
  { href: "/admin/categories", label: "Категории" },
  { href: "/admin/branches", label: "Филиалы" },
  { href: "/admin/tables", label: "Столы" },
  { href: "/admin/feedback", label: "Обращения", count: "feedback" },
  { href: "/admin/settings", label: "Настройки" },
] as const;

export function AdminNav({ counts }: { counts: { reservations: number; feedback: number } }) {
  const path = usePathname();
  return (
    <nav aria-label="Админ" className="no-scrollbar flex overflow-x-auto px-3 pb-2 lg:block lg:px-3 lg:pb-0">
      {ITEMS.map((i) => {
        const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        const n = "count" in i ? counts[i.count] : 0;
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
            className={`relative flex flex-none items-center justify-between gap-3 px-3 py-2.5 text-sm font-semibold transition-colors lg:py-2 ${on ? "text-burgundy" : "text-navy/75 hover:text-navy"}`}>
            {on && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-burgundy lg:inset-x-auto lg:inset-y-1.5 lg:left-0 lg:h-auto lg:w-0.5" aria-hidden />}
            {i.label}
            {n > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-burgundy px-1.5 text-[11px] text-cream">{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
