"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { dictionaries, LOCALES, type Locale } from "@/lib/i18n";
import type { BranchLite, ChromeProps } from "./types";
import { usePrefs } from "./usePrefs";

/** Short codes for the language segments. */
const CODE: Record<Locale, string> = { ru: "РУ", uz: "UZ", en: "EN" };

export function Header({ locale, branches, branchSlug }: ChromeProps) {
  const t = dictionaries[locale];
  const pathname = usePathname();
  const overHero = pathname === "/";
  const [solid, setSolid] = useState(!overHero);
  const prefs = usePrefs();
  const branch = branches.find((b) => b.slug === branchSlug) ?? branches[0];

  useEffect(() => {
    if (!overHero) return setSolid(true);
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overHero]);

  const light = !solid; // cream text over the hero video
  const nav = [
    { href: "/menu", label: t.nav.menu },
    { href: "/contacts", label: t.nav.contacts },
  ];

  return (
    <>
      {/* Mobile top bar: static, scrolls away — the dock is the persistent nav on phones */}
      <div className={`container-page absolute inset-x-0 top-0 z-30 flex h-[var(--topbar-h)] items-center justify-between lg:hidden ${overHero ? "text-cream" : "text-navy"}`}>
        <Link href="/" aria-label="Cayhane" className="py-2.5"><Logo className="h-6 w-auto" /></Link>
        <span className="kicker flex items-center gap-2 opacity-90">
          <Pin />
          {branch?.name}
          <OpenDot open={!!branch?.open} />
        </span>
      </div>

      {/* Desktop bar: fixed, transparent over the hero, solid cream with a hairline after */}
      <header
        className={`fixed inset-x-0 top-0 z-40 hidden h-[var(--header-h)] lg:block transition-[background-color,color,box-shadow] duration-500 ${
          light ? "text-cream" : "bg-cream/80 backdrop-blur-sm text-navy shadow-[0_1px_0_var(--color-line)]"
        }`}
      >
        <div className="container-page grid h-full grid-cols-[auto_1fr_auto] items-center gap-6 xl:grid-cols-[1fr_auto_1fr]">
          <nav aria-label={t.nav.main} className="flex gap-8">
            {nav.map((n) => {
              const on = pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`kicker relative flex h-11 items-center text-[12px] after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 after:ease-[var(--ease-out)] ${
                    on ? "after:h-[2px] after:scale-x-100 after:!bg-burgundy" : "after:scale-x-0 hover:after:scale-x-100"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <Link href="/" aria-label="Cayhane" className="justify-self-center"><Logo className="h-7 w-auto" /></Link>
          <div className="flex items-center justify-end gap-3">
            <LangSwitch label={t.nav.language} locale={locale} onSelect={prefs.setLocale} disabled={prefs.pending} />
            <BranchMenu label={t.nav.branch} branches={branches} branch={branch} openLabel={t.openNow} closedLabel={t.closedNow} onSelect={prefs.setBranch} />
            <Link href="/booking" className={`btn ${light ? "btn-ghost text-cream [--ghost-fill:var(--color-cream)] [--ghost-text:var(--color-burgundy)]" : "btn-primary"} min-h-11 px-6`}>
              {t.nav.booking}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

/** Location glyph. */
function Pin() {
  return (
    <svg width="11" height="14" viewBox="0 0 12 14" aria-hidden className="flex-none">
      <path d="M6 13s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C1.5 8.8 6 13 6 13z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="6" cy="5.5" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** Filled, softly pulsing dot = open now; hollow ring = closed. Brand colours only. */
export function OpenDot({ open }: { open: boolean }) {
  return open ? (
    <span className="relative flex size-2" aria-hidden>
      <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-40" />
      <span className="relative size-2 rounded-full bg-current" />
    </span>
  ) : (
    <span className="size-2 rounded-full ring-1 ring-current" aria-hidden />
  );
}

/** Segmented control РУ | UZ | EN: 1px frame, solid burgundy active segment; ←/→ move between segments. */
function LangSwitch({ label, locale, onSelect, disabled }: { label: string; locale: Locale; onSelect: (l: string) => void; disabled: boolean }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex h-11 border border-current/35"
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length]?.focus();
      }}
    >
      {LOCALES.map((l, i) => {
        const on = l === locale;
        return (
          <button
            key={l}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => !on && onSelect(l)}
            className={`kicker w-11 text-[11px] tracking-[0.12em] transition-colors duration-300 ${i ? "border-l border-current/35" : ""} ${
              on ? "bg-burgundy text-cream" : "hover:bg-current/10"
            }`}
          >
            {CODE[l]}<span className="sr-only"> — {dictionaries[l].langName}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Branch picker: bordered trigger (pin · name · open dot · chevron) and a solid cream panel with a burgundy active marker. */
function BranchMenu({ label, branches, branch, openLabel, closedLabel, onSelect }: { label: string; branches: BranchLite[]; branch?: BranchLite; openLabel: string; closedLabel: string; onSelect: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // focus the current choice when the menu opens; Esc closes and returns focus to the trigger
    ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") { setOpen(false); ref.current?.querySelector<HTMLElement>("button")?.focus(); }
      } else if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className={`kicker flex h-11 items-center gap-2.5 border px-4 text-[11px] transition-colors duration-300 ${open ? "border-current" : "border-current/35 hover:border-current"}`}
      >
        <Pin />
        {branch?.name}
        <OpenDot open={!!branch?.open} />
        <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden className={`ml-1 transition-transform duration-300 ${open ? "rotate-180" : ""}`}><path d="M1 1l3.5 3.5L8 1" stroke="currentColor" fill="none" strokeWidth="1.4" /></svg>
      </button>
      <ul
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
          const i = items.indexOf(document.activeElement as HTMLElement);
          items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
        }}
        className={`absolute right-0 top-full mt-2 w-80 origin-top divide-y divide-line border border-line bg-cream text-navy shadow-[0_20px_50px_-24px_rgb(36_23_18/0.45)] transition-[opacity,transform] duration-300 ${open ? "opacity-100" : "pointer-events-none -translate-y-1 opacity-0"}`}
      >
        {branches.map((b) => {
          const on = b.slug === branch?.slug;
          return (
            <li key={b.slug}>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                aria-pressed={on}
                onClick={() => { setOpen(false); if (!on) onSelect(b.slug); }}
                className={`block w-full border-l-2 px-5 py-4 text-left transition-colors hover:bg-sand ${on ? "border-burgundy" : "border-transparent"}`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className={`display text-[22px] leading-none ${on ? "text-burgundy" : ""}`}>{b.name}</span>
                  <span className="kicker flex flex-none items-center gap-1.5 text-[10px] text-muted"><OpenDot open={b.open} />{b.open ? openLabel : closedLabel}</span>
                </span>
                <span className="mt-2 block text-xs text-muted">{b.address}</span>
                <span className="mt-0.5 block text-xs tabular-nums text-muted">{b.hours}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
