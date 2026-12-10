import type { Metadata } from "next";
import { BookingForm, type BookingBranch } from "@/components/booking/BookingForm";
import { DishImage } from "@/components/menu/DishImage";
import { Words } from "@/components/Reveal";
import { db } from "@/lib/db";
import { loc } from "@/lib/i18n";
import { fitCols, fitVw, longest } from "@/lib/format";
import { Container, Grid } from "@/components/layout";
import { getBranch, getDict, getLocale } from "@/lib/prefs";
import { displayPhone, getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: t.booking.title, description: t.meta.description };
}

export default async function BookingPage() {
  const [locale, t, s, current] = await Promise.all([getLocale(), getDict(), getSettings(), getBranch()]);
  const rows = await db.branch.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { openingHours: true, tables: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
  const branches: BookingBranch[] = rows.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: loc(b, "name", locale),
    address: loc(b, "address", locale),
    hours: b.openingHours.map(({ dayOfWeek, opensAt, closesAt, isClosed }) => ({ dayOfWeek, opensAt, closesAt, isClosed })),
    tables: b.tables.map(({ id, label, zone, seats, posX, posY }) => ({ id, label, zone, seats, posX, posY })),
  }));

  return (
    <div className="pt-topbar">
      <Container className="pb-24 pt-8 lg:pb-30 lg:pt-16">
        <Grid className="gap-y-12">
        <aside className="col-span-4 md:col-span-8 lg:sticky lg:top-[calc(var(--sticky-top)+var(--space-10))] lg:col-span-5 lg:self-start">
          <p className="kicker text-muted">{t.booking.subtitle}</p>
          <h1 className="display mt-4 text-[length:var(--fit)] leading-[0.98] lg:text-[length:var(--fit-lg)]" style={{ "--fit": fitVw(longest(t.booking.title), 16), "--fit-lg": fitCols(longest(t.booking.title), 5, 96) }}><Words text={t.booking.title} /></h1>
          <a href={`tel:${s.phone}`} className="link-line mt-4 inline-block py-2 text-lg font-semibold">{displayPhone(s.phone)}</a>
          <DishImage src="/brand/hero-poster.jpg" alt="" sizes="(min-width:1024px) 320px, 0px" className="mt-12 hidden aspect-[3/4] w-3/5 lg:block" />
        </aside>
        <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-6">
        <BookingForm locale={locale} branches={branches} initialBranchId={current?.id ?? branches[0]?.id} />
        </div>
        </Grid>
      </Container>
    </div>
  );
}
