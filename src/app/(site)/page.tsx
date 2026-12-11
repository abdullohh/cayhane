import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { Deck } from "@/components/home/Deck";
import { Rail } from "@/components/home/Rail";
import { DishImage } from "@/components/menu/DishImage";
import { Price, TileCard } from "@/components/menu/ProductCard";
import { Container, Grid, Section, SectionHeading } from "@/components/layout";
import { Reveal, Words } from "@/components/Reveal";
import { db } from "@/lib/db";
import { fitCols, fitVw, formatPrice, longest } from "@/lib/format";
import { isOpenAt, uniformHours } from "@/lib/hours";
import { loc, type Locale } from "@/lib/i18n";
import { toDish, type Dish } from "@/lib/menu";
import { getBranch, getBranches, getDict, getLocale } from "@/lib/prefs";
import { getSettings } from "@/lib/settings";

// Tea items that illustrate the three ritual verbs (Poster ids from the original menu).
const RITUAL_PRODUCTS = ["24", "20", "23"];

async function getHome(locale: Locale, promoSlugs: string[], promoCount: number) {
  const include = { category: true } as const;
  const lite = (rows: Awaited<ReturnType<typeof db.product.findMany<{ include: typeof include }>>>) =>
    rows.map((p) => toDish(p, loc(p.category, "name", locale), p.category.slug, locale));

  const [signature, ritual, promoPool, drinks] = await Promise.all([
    db.product.findMany({ where: { isFeatured: true, isAvailable: true, descriptionRu: { not: null }, category: { isVisible: true } }, include, orderBy: { sortOrder: "asc" }, take: 3 }),
    db.product.findMany({ where: { externalId: { in: RITUAL_PRODUCTS } }, include }),
    db.product.findMany({ where: { isAvailable: true, image: { not: null }, category: { slug: { in: promoSlugs }, isVisible: true } }, include }),
    db.product.findMany({ where: { isAvailable: true, image: { not: null }, category: { slug: "hot-drinks", isVisible: true } }, include, orderBy: { sortOrder: "asc" }, take: 8 }),
  ]);
  const shuffled = promoPool.sort(() => Math.random() - 0.5).slice(0, promoCount);
  const byExt = new Map(ritual.map((r) => [r.externalId, r]));
  return {
    signature: lite(signature),
    ritual: lite(RITUAL_PRODUCTS.map((id) => byExt.get(id)).filter((x): x is NonNullable<typeof x> => !!x)),
    promo: lite(shuffled),
    drinks: lite(drinks),
  };
}

export default async function HomePage() {
  const [locale, t, s, branch] = await Promise.all([getLocale(), getDict(), getSettings(), getBranch()]);
  const home = await getHome(locale, s.promo.categories, s.promo.enabled ? s.promo.count : 0);
  const hours = branch ? uniformHours(branch.openingHours) ?? "" : "";
  const open = branch ? isOpenAt(branch.openingHours) : false;
  // all three verbs share one size on desktop, set by the longest
  const longestRitual = t.home.rituals.map((r) => r.word).reduce((a, b) => (b.length > a.length ? b : a));

  // schema.org Restaurant data for search engines (one entry per branch)
  const allBranches = await getBranches();
  const jsonLd = allBranches.map((b) => ({
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: `Cayhane ${b.nameRu}`,
    servesCuisine: ["Turkish", "Uzbek"],
    telephone: b.phone,
    url: process.env.SITE_URL ?? undefined,
    menu: process.env.SITE_URL ? `${process.env.SITE_URL}/menu` : undefined,
    acceptsReservations: true,
    address: { "@type": "PostalAddress", streetAddress: b.addressRu, addressLocality: "Tashkent", addressCountry: "UZ" },
    geo: { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng },
    openingHoursSpecification: b.openingHours.filter((h) => !h.isClosed).map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][h.dayOfWeek],
      opens: h.opensAt,
      closes: h.closesAt,
    })),
  }));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero
        title={s.heroTitle[locale] || "Çayhane"}
        kicker={t.home.heroKicker}
        line={s.heroLine[locale] || t.home.heroLine}
        tagline={t.tagline[0]}
        scroll={t.home.scroll}
        branch={{ name: branch ? loc(branch, "name", locale) : "", address: branch ? loc(branch, "address", locale) : "", hours: `${t.everyDay} ${hours}`, open, openLabel: open ? t.openNow : t.closedNow }}
      />

      {/* Marquee band (kept from the original) */}
      <div className="overflow-hidden bg-brown py-4 text-cream" aria-hidden>
        <div className="marquee display text-[20px] lg:text-[26px]">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="flex flex-none items-center gap-8 pr-8">
              <span>{t.tagline[0]}</span><span className="text-burgundy">◆</span>
              <span>çayhane.uz</span><span className="text-burgundy">◆</span>
              <span>{t.tagline[1]}</span><span className="text-burgundy">◆</span>
            </span>
          ))}
        </div>
      </div>

      {/* Ritual — giant verbs behind arch photos (ref. 4) */}
      <Section labelledBy="ritual" className="overflow-hidden">
        <p id="ritual" className="kicker mb-[var(--block-gap)] text-muted">{t.home.ritualTitle}</p>
        {/* three equal cards on the grid: verb, photo filling the column, name + price, text */}
        <ol className="grid-layout gap-y-16">
          {t.home.rituals.map((r, i) => {
            const dish = home.ritual[i];
            return (
              <li key={r.word} className="col-span-4 flex flex-col" style={{ "--stagger": `${i * 180}ms` } as React.CSSProperties}>
                <p className="kicker text-burgundy">0{i + 1}</p>
                <h3
                  className="display mt-4 text-[length:var(--t)] leading-[1.02] lg:text-[length:var(--t-lg)]"
                  style={{ "--t": `min(clamp(32px, 10vw, 56px), ${fitVw(longestRitual, 100)})`, "--t-lg": `min(clamp(48px, 3.6vw, 64px), ${fitCols(longestRitual, 4, 999)})` }}
                >
                  <Words text={r.word} />
                </h3>
                {dish && (
                  <Link href={`/menu?dish=${dish.id}`} className="group mt-8 block">
                    <Reveal variant="arch">
                      <DishImage src={dish.image} alt={dish.name} sizes="(min-width:1024px) 560px, (min-width:768px) 50vw, 92vw" className="aspect-[4/5] w-full lg:aspect-square" />
                    </Reveal>
                    <span className="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-4">
                      <span className="display text-[22px] leading-[1.1] transition-colors group-hover:text-burgundy lg:text-[24px]">{dish.name}</span>
                      <Price value={dish.price} locale={locale} className="flex-none text-base text-burgundy" />
                    </span>
                  </Link>
                )}
                <Reveal as="p" delay={150} className="mt-4 leading-relaxed text-muted">{r.text}</Reveal>
              </li>
            );
          })}
        </ol>
      </Section>

      {/* Signature desserts — night chapter, three equal columns (one per row on phones, full width) */}
      {home.signature.length > 0 && (
        <Section tone="espresso" labelledBy="signature">
          <SectionHeading id="signature" kicker={t.home.signatureKicker} kickerClass="text-cream/60" title={<Words text={t.home.signatureTitle} />} fitText={t.home.signatureTitle} className="max-w-4xl" />
          <Grid className="gap-y-16 pt-12 lg:pt-16">
            {home.signature.map((d, i) => (
              <article key={d.id} className="col-span-4" style={{ "--stagger": `${i * 180}ms` } as React.CSSProperties}>
                <div className="relative">
                  <span className="display outline-text pointer-events-none absolute -top-12 left-0 z-10 text-[96px] leading-none [--stroke:var(--color-cream)] lg:-top-16 lg:text-[120px]" aria-hidden>
                    0{i + 1}
                  </span>
                  <Reveal variant="arch">
                    <DishImage src={d.image} alt={d.name} sizes="(min-width:1024px) 560px, (min-width:768px) 50vw, 92vw" className="aspect-[4/5] w-full" />
                  </Reveal>
                </div>
                <Reveal className="mt-6">
                  <h3 className="display text-[28px] leading-[1.05] lg:text-[32px]">{d.name}</h3>
                  <div className="mt-5 flex items-center justify-between gap-4 border-t border-cream/15 pt-4">
                    <p className="display price text-[32px] text-burgundy">{formatPrice(d.price)}<small className="font-sans text-sm normal-case">{t.currency}</small></p>
                    <Link href={`/menu?dish=${d.id}`} className="kicker link-line py-3">{t.home.seeInMenu} →</Link>
                  </div>
                </Reveal>
              </article>
            ))}
          </Grid>
        </Section>
      )}

      {/* Recommended deck (replaces the original's auto-opening pop-up) */}
      {home.promo.length > 0 && (
        <Section labelledBy="recommend" className="overflow-hidden">
          <Grid className="items-center gap-y-12">
            <div className="col-span-4 md:col-span-8 lg:col-span-5 lg:col-start-2">
              <SectionHeading id="recommend" kicker={`Çayhane · ${t.menu.title}`} kickerClass="text-burgundy" title={<Words text={t.home.recommendTitle} />} fitText={t.home.recommendTitle} cols={5} className="!mb-6" />
              <p className="max-w-md leading-relaxed text-muted">{t.home.recommendText}</p>
              <Link href="/menu" className="btn btn-primary mt-8">{t.home.fullMenu} <span className="arrow" aria-hidden>→</span></Link>
            </div>
            <div className="col-span-4 md:col-span-4 md:col-start-3 lg:col-span-4 lg:col-start-8">
              <Deck dishes={home.promo} currency={t.currency} hint={t.home.recommendHint} prevLabel={t.menu.prev} nextLabel={t.menu.next} />
            </div>
          </Grid>
        </Section>
      )}

      {/* Tea rail — starts on the container edge, bleeds off the right */}
      {home.drinks.length > 0 && (
        <Section tone="sand" bleed labelledBy="drinks" className="border-t border-line">
          <Container>
            <SectionHeading id="drinks" title={t.home.drinksTitle} aside={<Link href="/menu#cat-hot-drinks" className="kicker link-line inline-block py-3">{t.home.fullMenu} →</Link>} />
          </Container>
          <Rail prevLabel={t.menu.prev} nextLabel={t.menu.next}>
            {home.drinks.map((d: Dish) => (
              <li key={d.id} className="w-44 flex-none snap-start lg:w-60">
                <TileCard dish={d} locale={locale} href={`/menu?dish=${d.id}`} />
              </li>
            ))}
          </Rail>
        </Section>
      )}

      {/* Burgundy chapter: come to us (ref. 5 — one colour field, numbers as type) */}
      <Section tone="burgundy" labelledBy="come" className="overflow-hidden">
        <Grid className="gap-y-12 lg:gap-y-16">
          <div className="col-span-full">
            <SectionHeading id="come" title={<Words text={t.home.comeTitle} />} fitText={t.home.comeTitle} className="!mb-0" />
          </div>
          <div className="col-span-4 md:col-span-5 lg:col-span-7">
            <p className="kicker text-cream/90">{t.hours} · {branch ? loc(branch, "name", locale) : ""}</p>
            <p className="display mt-4 text-[clamp(44px,13vw,64px)] leading-none tabular-nums lg:text-[80px]">{hours.replace(" – ", "—")}</p>
            <p className="mt-4 max-w-md text-cream/90">{t.home.comeText}</p>
          </div>
          <div className="col-span-4 flex flex-col gap-3 self-end md:col-span-3 lg:col-span-5 lg:flex-row lg:justify-end">
            <Link href="/booking" className="btn btn-light">{t.nav.booking} <span className="arrow" aria-hidden>→</span></Link>
            <Link href="/menu" className="btn btn-ghost [--ghost-fill:var(--color-cream)] [--ghost-text:var(--color-burgundy)]">{t.home.toMenu}</Link>
          </div>
        </Grid>
      </Section>
    </>
  );
}
