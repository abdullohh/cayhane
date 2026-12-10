import Link from "next/link";
import type { Metadata } from "next";
import { BranchMap } from "@/components/contacts/BranchMap";
import { FeedbackForm } from "@/components/contacts/FeedbackForm";
import { OpenDot } from "@/components/site/Header";
import { Reveal, Words } from "@/components/Reveal";
import { Container, Grid, PageHeader, Section, SectionHeading } from "@/components/layout";
import { isOpenAt, uniformHours } from "@/lib/hours";
import { loc } from "@/lib/i18n";
import { getBranch, getBranches, getDict, getLocale } from "@/lib/prefs";
import { displayPhone, getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: t.contacts.title, description: t.meta.description };
}

export default async function ContactsPage() {
  const [locale, t, s, branches, current] = await Promise.all([getLocale(), getDict(), getSettings(), getBranches(), getBranch()]);
  const ordered = [...branches].sort((a, b) => (a.id === current?.id ? -1 : b.id === current?.id ? 1 : 0));
  const lines = [
    { label: t.contacts.call, value: displayPhone(s.phone), href: `tel:${s.phone}` },
    { label: t.contacts.telegram, value: "@Cayhaneuz_bot", href: s.telegramBot, ext: true },
    { label: t.contacts.instagram, value: "@cayhane.uz", href: s.instagram, ext: true },
  ];

  return (
    <div className="pt-topbar">
      <PageHeader title={<Words text={t.contacts.title} />} fitText={t.contacts.title} />

      {/* Branches — two equal cards (6 + 6), buttons pinned to the bottom so both rows line up */}
      <Container>
        <Grid className="gap-y-6">
          {ordered.map((b, i) => {
            const open = isOpenAt(b.openingHours);
            const route = `https://yandex.uz/maps/?rtext=~${b.lat},${b.lng}&rtt=auto`;
            const map = `https://yandex.uz/maps/?ll=${b.lng},${b.lat}&z=17&pt=${b.lng},${b.lat},pm2rdm`;
            return (
              <Reveal key={b.id} delay={i * 120} className="col-span-4 flex flex-col bg-cream-2 p-6 ring-1 ring-line md:col-span-4 md:p-8 lg:col-span-6 lg:p-12">
                <p className="kicker flex items-center gap-2 text-muted"><OpenDot open={open} /> {open ? t.openNow : t.closedNow}</p>
                <h2 className="display mt-6 text-[clamp(40px,11vw,52px)] leading-[1.02] lg:text-[56px]">{loc(b, "name", locale)}</h2>
                <dl className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div><dt className="kicker text-muted">{t.address}</dt><dd className="mt-2">{loc(b, "address", locale)}</dd></div>
                  <div><dt className="kicker text-muted">{t.hours}</dt><dd className="mt-2">{t.everyDay} <span className="whitespace-nowrap">{uniformHours(b.openingHours)}</span></dd></div>
                </dl>
                <div className="mt-auto flex flex-wrap gap-3 pt-10">
                  <a href={route} target="_blank" rel="noopener noreferrer" className="btn btn-primary">{t.contacts.route} <span className="arrow" aria-hidden>→</span></a>
                  <a href={map} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-navy">{t.contacts.openMap}</a>
                </div>
              </Reveal>
            );
          })}
        </Grid>
      </Container>

      {/* Map — full container width; heading and branch tabs on one row */}
      <Section tone="plain" labelledBy="find">
        <BranchMap
          heading={<h2 id="find" className="display text-[clamp(28px,8vw,44px)] leading-[1.02] lg:text-[clamp(40px,2.8vw,48px)]">{t.contacts.findUs}</h2>}
          branches={branches.map((b) => ({ slug: b.slug, name: loc(b, "name", locale), lat: b.lat, lng: b.lng }))}
          initial={current?.slug ?? ""}
          label={t.contacts.findUs}
        />
      </Section>

      {/* Contact card (6) + feedback (6): two equal, top-aligned columns */}
      <Section tone="plain" id="feedback-form" labelledBy="feedback" className="scroll-mt-24 border-t border-line">
        <Grid className="gap-y-12">
          <aside className="col-span-4 self-start bg-navy p-6 text-cream md:col-span-8 md:p-10 lg:sticky lg:top-[calc(var(--sticky-top)+var(--space-10))] lg:col-span-6 lg:p-12">
            <p className="kicker text-cream/70">{t.contacts.reach}</p>
            <a href={`tel:${s.phone}`} className="display mt-6 block text-[clamp(32px,9vw,48px)] leading-none tabular-nums hover:text-cream/80">{displayPhone(s.phone)}</a>
            <ul className="mt-10 border-t border-cream/20">
              {lines.slice(1).map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="group flex items-baseline gap-4 border-b border-cream/20 py-5">
                    <span className="kicker text-cream/70">{l.label}</span>
                    <span className="leader" aria-hidden />
                    <span className="font-semibold transition-colors group-hover:text-cream/70">{l.value}</span>
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/booking" className="btn btn-light mt-10">{t.nav.booking} <span className="arrow" aria-hidden>→</span></Link>
          </aside>
          <div className="col-span-4 md:col-span-8 lg:col-span-6">
            <SectionHeading id="feedback" size="md" title={<Words text={t.contacts.feedbackTitle} />} fitText={t.contacts.feedbackTitle} cols={6} className="!mb-4" />
            <p className="mb-10 max-w-md text-muted">{t.contacts.feedbackText}</p>
            <FeedbackForm locale={locale} branchId={current?.id} />
          </div>
        </Grid>
      </Section>
    </div>
  );
}
