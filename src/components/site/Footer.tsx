import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Container, Grid } from "@/components/layout";
import { dictionaries } from "@/lib/i18n";
import { displayPhone } from "@/lib/settings";
import type { ChromeProps } from "./types";

/**
 * Footer on the shared grid. Phones (4 cols): brand → nav + contacts side by side → branches side by side.
 * Tablet (8): brand 8 → three columns. Desktop (12): brand 4 · nav 2 · contacts 2 · branches 2+2.
 */
export function Footer({ locale, branches, phone, telegram, instagram }: ChromeProps) {
  const t = dictionaries[locale];
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
  const nav: [string, string][] = [["/menu", t.nav.menu], ["/booking", t.nav.booking], ["/contacts", t.nav.contacts], ["/privacy", t.footer.privacy]];
  const contacts: [string, string, boolean][] = [[`tel:${phone}`, displayPhone(phone), false], [telegram, "Telegram", true], [instagram, "Instagram", true], ["/contacts#feedback-form", t.contacts.leaveReview, false]];

  return (
    <footer className="bg-espresso pb-[calc(var(--dock-h)+env(safe-area-inset-bottom))] text-cream">
      <Container className="pb-8 pt-16 lg:pt-24">
        <Grid className="gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-4">
            <Link href="/" aria-label="Cayhane" className="inline-block"><Logo className="h-8 w-auto text-cream" /></Link>
            <p className="mt-4 max-w-[18rem] text-sm leading-relaxed text-cream/70">{t.slogan}</p>
          </div>

          <FooterCol title="Cayhane" className="col-span-2 md:col-span-2 lg:col-span-2">
            {nav.map(([href, label]) => <li key={href}><Link href={href} className="link-line inline-block py-2">{label}</Link></li>)}
          </FooterCol>

          <FooterCol title={t.nav.contacts} className="col-span-2 md:col-span-2 lg:col-span-2">
            {contacts.map(([href, label, external], i) => (
              <li key={i}><a href={href} {...(external ? ext : {})} className={`link-line inline-block py-2 ${i === 0 ? "font-semibold tabular-nums" : ""}`}>{label}</a></li>
            ))}
          </FooterCol>

          {branches.map((b) => (
            <FooterCol key={b.slug} title={`${t.nav.branch} · ${b.name}`} className="col-span-2 md:col-span-2 lg:col-span-2">
              <li className="leading-relaxed">{b.address}</li>
              <li className="text-cream/70">{t.everyDay} <span className="whitespace-nowrap">{b.hours}</span></li>
            </FooterCol>
          ))}
        </Grid>

        <p className="mt-16 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-cream/15 pt-6 text-xs text-cream/50">
          <span>© {new Date().getFullYear()} Cayhane</span>
          <span>{t.footer.made}</span>
        </p>
      </Container>
    </footer>
  );
}

function FooterCol({ title, className, children }: { title: string; className: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <p className="kicker text-cream/50">{title}</p>
      <ul className="mt-3 space-y-1 text-sm">{children}</ul>
    </div>
  );
}
