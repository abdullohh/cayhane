"use client";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dictionaries, type Locale } from "@/lib/i18n";
import type { Dish, MenuCategory } from "@/lib/menu";
import { FeatureCard, RowCard } from "./ProductCard";
import { Container, Grid } from "@/components/layout";
import { DishSheet } from "./DishSheet";
import { Reveal } from "@/components/Reveal";

export function MenuBrowser({ categories, locale, telegram }: { categories: MenuCategory[]; locale: Locale; telegram: string }) {
  const t = dictionaries[locale];
  const flat = useMemo(() => categories.flatMap((c) => c.dishes), [categories]);
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const chipBar = useRef<HTMLDivElement>(null);
  const clicking = useRef(false);

  const openDish = useCallback((id: number) => {
    const i = flat.findIndex((d) => d.id === id);
    if (i < 0) return;
    setOpen(i);
    history.replaceState(null, "", `?dish=${id}`);
  }, [flat]);
  const close = () => { setOpen(null); history.replaceState(null, "", location.pathname); };

  // Deep link: /menu?dish=ID (used by the home page)
  useEffect(() => {
    const id = Number(new URLSearchParams(location.search).get("dish"));
    if (id) openDish(id);
  }, [openDish]);

  // Scroll-spy: the chapter crossing the upper third of the screen is active
  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(`cat-${c.slug}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        if (clicking.current) return;
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id.slice(4));
      },
      { rootMargin: "-30% 0px -65% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    const top = () => { if (!clicking.current && window.scrollY < (sections[0]?.offsetTop ?? 0) - window.innerHeight * 0.3) setActive("all"); };
    window.addEventListener("scroll", top, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", top); };
  }, [categories, query]);

  // Keep the active chip visible in the horizontal bar
  useEffect(() => {
    // scrollTo on the bar only: scrollIntoView would also cancel the page's own smooth scroll
    const bar = chipBar.current, el = bar?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (bar && el) bar.scrollTo({ left: el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  const jump = (slug: string) => {
    setQuery("");
    setActive(slug);
    clicking.current = true;
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // "All" goes to the page top: at the list top the first chapter would sit in the scroll-spy band
    if (slug === "all") window.scrollTo({ top: 0, behavior });
    else document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior, block: "start" });
    setTimeout(() => (clicking.current = false), 900);
  };

  const q = query.trim().toLowerCase();
  const results = q ? flat.filter((d) => d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)) : [];
  const chips = [{ slug: "all", name: t.menu.all }, ...categories.map((c) => ({ slug: c.slug, name: c.name }))];

  return (
    <>
      {/* Phones & tablets: sticky chip bar (sticks at the very top — the top bar scrolls away) */}
      <div className="sticky top-[var(--sticky-top)] z-30 border-b border-line bg-cream/80 backdrop-blur-sm lg:hidden">
        <div ref={chipBar} className="no-scrollbar flex overflow-x-auto px-[calc(var(--gutter)-var(--space-3))]" role="tablist" aria-label={t.menu.category}>
          {chips.map((c) => (
            <button
              key={c.slug}
              data-chip={c.slug}
              role="tab"
              aria-selected={active === c.slug}
              onClick={() => jump(c.slug)}
              className={`relative flex h-12 flex-none items-center px-3 text-[13px] font-semibold transition-colors ${active === c.slug ? "text-burgundy" : "text-navy/85"}`}
            >
              {c.name}
              {active === c.slug && <motion.span layoutId="chip-bar" className="absolute inset-x-3 bottom-0 h-[3px] bg-burgundy" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            </button>
          ))}
        </div>
      </div>

      <Container>
        <Grid>
          {/* Desktop: sticky chapter index — 3 of 12 columns */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-[calc(var(--sticky-top)+var(--space-10))] mb-10 mt-8 flex flex-col border border-line bg-cream px-6 pb-6 pt-6 lg:min-h-[calc(100svh-var(--header-h)-var(--space-16))]">
              <SearchField value={query} onChange={setQuery} placeholder={t.menu.search} />
              {/* the index stretches to fill the panel so a short list doesn't leave the tall column empty below */}
              <nav className="mt-8 flex flex-1 flex-col" aria-label={t.menu.category}>
                <ol className="flex flex-1 flex-col justify-between">
                  {chips.map((c, i) => {
                    const count = c.slug === "all" ? flat.length : categories.find((x) => x.slug === c.slug)?.dishes.length;
                    const on = active === c.slug && !q;
                    return (
                      <li key={c.slug}>
                        <button onClick={() => jump(c.slug)} aria-current={on ? "true" : undefined} className="group grid w-full grid-cols-[24px_1fr_auto] items-baseline gap-3 border-b border-line py-2 text-left [li:last-child_&]:border-b-0">
                          <span className="kicker text-muted">{String(i).padStart(2, "0")}</span>
                          <span className={`display text-[18px] leading-tight transition-[color,transform] duration-300 ${on ? "translate-x-1 text-burgundy" : "group-hover:translate-x-1"}`}>{c.name}</span>
                          <span className="text-xs tabular-nums text-muted">{count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>
          </aside>

          {/* Chapters — 4 / 8 / 9 columns, children align to the page grid through subgrid */}
          <div id="menu-top" className="col-span-4 grid grid-cols-subgrid content-start pb-16 md:col-span-8 lg:col-span-9 lg:pb-24">
            <div className="col-span-full pt-6 lg:hidden">
              <SearchField value={query} onChange={setQuery} placeholder={t.menu.search} />
            </div>

            {q ? (
              <section className="col-span-full mt-6 border border-line bg-sand p-5 md:p-8 lg:mt-8 lg:p-12" aria-live="polite">
                <p className="kicker text-muted">{t.menu.items(results.length)}</p>
                {results.length ? (
                  <ul className="mt-4 lg:max-w-[calc(100%*6/9)]">{results.map((d) => <li key={d.id}><RowCard dish={d} onOpen={openDish} locale={locale} /></li>)}</ul>
                ) : (
                  <div className="py-20 text-center">
                    <p className="display text-4xl">{t.menu.nothing}</p>
                    <p className="mt-3 text-muted">{t.menu.nothingHint}</p>
                  </div>
                )}
              </section>
            ) : (
              categories.map((c, i) => <Chapter key={c.slug} cat={c} index={i} total={categories.length} onOpen={openDish} locale={locale} />)
            )}
          </div>
        </Grid>
      </Container>

      <DishSheet dishes={flat} index={open} onIndex={(i) => { setOpen(i); history.replaceState(null, "", `?dish=${flat[i].id}`); }} onClose={close} locale={locale} telegram={telegram} />
    </>
  );
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{placeholder}</span>
      <svg className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M11 11l4 4" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-7" enterKeyHint="search" />
    </label>
  );
}

/** One category = one magazine chapter: number, title, a feature card, then the ledger. */
function Chapter({ cat, index, total, onOpen, locale }: { cat: MenuCategory; index: number; total: number; onOpen: (id: number) => void; locale: Locale }) {
  const t = dictionaries[locale];
  const feature = cat.dishes.find((d) => d.featured && d.image) ?? cat.dishes.find((d) => d.image) ?? cat.dishes[0];
  const rest = cat.dishes.filter((d) => d !== feature);

  return (
    <section
      id={`cat-${cat.slug}`}
      aria-labelledby={`h-${cat.slug}`}
      className="col-span-full mt-6 grid scroll-mt-16 grid-cols-subgrid border border-line bg-sand px-5 pb-6 pt-8 md:p-8 lg:mt-8 lg:scroll-mt-[calc(var(--sticky-top)+var(--space-6))] lg:p-12 lg:pt-14"
    >
      <header className="col-span-full mb-[var(--block-gap)]">
        <p className="kicker flex justify-between text-muted">
          <span className="flex items-center gap-3"><svg width="12" height="16" viewBox="0 0 12 16" aria-hidden className="text-burgundy"><path d="M1 16V6a5 5 0 0 1 10 0v10" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
          <span>{t.menu.items(cat.dishes.length)}</span>
        </p>
        <h2 id={`h-${cat.slug}`} className="display mt-6 text-[clamp(34px,10vw,56px)] leading-[1.02] [text-wrap:balance] lg:mt-8 lg:text-[clamp(52px,3.8vw,68px)]">{cat.name}</h2>
      </header>

      {!feature ? (
        <p className="col-span-full text-muted">{t.menu.empty}</p>
      ) : (
        <>
          <Reveal
            variant="rise"
            className="col-span-4 md:col-span-3 md:col-start-1 md:row-start-2 lg:col-span-3"
          >
            <FeatureCard dish={feature} locale={locale} onOpen={onOpen} priority={index === 0} />
          </Reveal>
          {rest.length > 0 && (
            // On desktop the feature card sets the row height; this list is pinned to that same box
            // (absolute, so it never stretches the row) and scrolls inside it when the dishes overrun.
            // Every chapter card ends up the same height, with no dead space beside a short list.
            <div className="col-span-4 mt-[var(--block-gap)] md:col-span-5 md:col-start-4 md:row-start-2 md:mt-0 lg:col-span-5 lg:col-start-5 lg:relative lg:overflow-hidden">
              <ul className="[&>li:last-child>button]:border-b-0 lg:absolute lg:inset-0 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin] lg:[scrollbar-color:var(--color-line)_transparent]">
                {rest.map((d) => <li key={d.id}><RowCard dish={d} onOpen={onOpen} locale={locale} /></li>)}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
