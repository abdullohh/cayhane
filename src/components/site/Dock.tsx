"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { dictionaries, LOCALES } from "@/lib/i18n";
import type { ChromeProps } from "./types";
import { usePrefs } from "./usePrefs";

const SHEET = { type: "spring", stiffness: 380, damping: 38 } as const;
type Panel = "main" | "lang" | "branch";

/** Mobile navigation: a bottom dock that expands into a sheet with sliding sub-panels (ref. 2). */
export function Dock({ locale, branches, branchSlug, phone, telegram, instagram }: ChromeProps) {
  const t = dictionaries[locale];
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>("main");
  const prefs = usePrefs();
  const branch = branches.find((b) => b.slug === branchSlug) ?? branches[0];
  const navRef = useRef<HTMLElement>(null);
  useFocusTrap(navRef, open);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return setPanel("main");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; };
  }, [open]);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/menu", label: t.nav.menu },
    { href: "/booking", label: t.nav.booking },
    { href: "/contacts", label: t.nav.contacts },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open && (
          <motion.div key="scrim" className="fixed inset-0 z-40 bg-espresso/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
        )}
      </AnimatePresence>

      <nav ref={navRef} aria-label={t.nav.mobile} className="fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)] text-cream">
        <AnimatePresence>
          {open && (
            <motion.div
              key="sheet"
              id="dock-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={t.nav.more}
              className="absolute inset-x-0 bottom-full overflow-hidden bg-espresso"
              initial={{ y: "100%", opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.6 }}
              transition={SHEET}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => (i.offset.y > 80 || i.velocity.y > 400) && setOpen(false)}
            >
              <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-cream/25" aria-hidden />
              <motion.div className="flex w-[200%]" animate={{ x: panel === "main" ? "0%" : "-50%" }} transition={SHEET}>
                {/* Main panel */}
                <div className="w-1/2 px-6 pb-6 pt-4" aria-hidden={panel !== "main"}>
                  <ul className="divide-y divide-cream/15 border-y border-cream/15">
                    {links.map((l, i) => (
                      <motion.li key={l.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                        <Link href={l.href} className={`display flex items-center justify-between py-4 text-[28px] leading-none ${isActive(l.href) ? "text-cream" : "text-cream/85"}`} aria-current={isActive(l.href) ? "page" : undefined} tabIndex={panel === "main" ? 0 : -1}>
                          {l.label}
                          {isActive(l.href) ? <span className="size-2 bg-burgundy" aria-hidden /> : <span className="text-base text-cream/40" aria-hidden>→</span>}
                        </Link>
                      </motion.li>
                    ))}
                  </ul>
                  <div className="mt-2 divide-y divide-cream/15">
                    <PanelRow label={t.nav.language} value={t.langName} onClick={() => setPanel("lang")} disabled={panel !== "main"} />
                    <PanelRow label={t.nav.branch} value={branch?.name ?? ""} onClick={() => setPanel("branch")} disabled={panel !== "main"} />
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                    <a href={`tel:${phone}`} className="kicker border border-cream/20 py-3.5">{t.contacts.call}</a>
                    <a href={telegram} target="_blank" rel="noopener noreferrer" className="kicker border border-cream/20 py-3.5">Telegram</a>
                    <a href={instagram} target="_blank" rel="noopener noreferrer" className="kicker border border-cream/20 py-3.5">Instagram</a>
                  </div>
                </div>
                {/* Sub-panel: language or branch */}
                <div className="w-1/2 px-6 pb-6 pt-4" aria-hidden={panel === "main"}>
                  <button type="button" onClick={() => setPanel("main")} className="kicker -ml-1 flex h-11 items-center gap-2 text-cream/70" tabIndex={panel === "main" ? -1 : 0}>
                    <span aria-hidden>←</span> {t.nav.back}
                  </button>
                  <p className="display mt-2 text-[34px]">{panel === "branch" ? t.nav.branch : t.nav.language}</p>
                  <ul className="mt-4 divide-y divide-cream/15 border-y border-cream/15" aria-label={panel === "branch" ? t.nav.branch : t.nav.language}>
                    {(panel === "branch"
                      ? branches.map((b) => ({ value: b.slug, label: b.name, hint: `${b.address} · ${b.hours}`, on: b.slug === branchSlug }))
                      : LOCALES.map((l) => ({ value: l, label: dictionaries[l].langName, hint: "", on: l === locale }))
                    ).map((o) => (
                      <li key={o.value}>
                        <button
                          type="button"
                          tabIndex={panel === "main" ? -1 : 0}
                          disabled={prefs.pending}
                          aria-pressed={o.on}
                          onClick={() => {
                            if (!o.on) (panel === "branch" ? prefs.setBranch : prefs.setLocale)(o.value);
                            setOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-4 py-4 text-left"
                        >
                          <span>
                            <span className="block text-lg font-semibold">{o.label}</span>
                            {o.hint && <span className="block text-sm text-cream/60">{o.hint}</span>}
                          </span>
                          <span className={`grid size-6 flex-none place-items-center rounded-full border ${o.on ? "border-burgundy bg-burgundy" : "border-cream/30"}`} aria-hidden>
                            {o.on && <span className="size-2 rounded-full bg-cream" />}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative grid h-[var(--dock-h)] grid-cols-[1fr_1.35fr_1fr] bg-espresso shadow-[0_-12px_30px_-18px_rgb(36_23_18/0.6)]">
          <DockLink href="/menu" active={isActive("/menu")} label={t.nav.menu} />
          <Link href="/booking" className="btn btn-primary h-full min-h-0 px-2 text-[11px]" aria-current={isActive("/booking") ? "page" : undefined}>
            {t.nav.booking}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="dock-sheet"
            onClick={() => setOpen((o) => !o)}
            className="kicker relative flex flex-col items-center justify-center gap-1.5 active:bg-cream/5"
          >
            <span className="relative block h-2.5 w-5" aria-hidden>
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "top-1 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${open ? "top-1 -rotate-45" : "top-2.5"}`} />
            </span>
            {open ? t.nav.close : t.nav.more}
          </button>
        </div>
      </nav>
    </div>
  );
}

function DockLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className="kicker relative flex flex-col items-center justify-center gap-1.5 active:bg-cream/5" aria-current={active ? "page" : undefined}>
      <span className={`h-[3px] w-5 transition-colors ${active ? "bg-burgundy" : "bg-cream/30"}`} aria-hidden />
      {label}
    </Link>
  );
}

function PanelRow({ label, value, onClick, disabled }: { label: string; value: string; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} tabIndex={disabled ? -1 : 0} className="flex w-full items-center justify-between py-4 text-left">
      <span className="kicker text-cream/60">{label}</span>
      <span className="flex items-center gap-3 font-semibold">{value} <span aria-hidden>→</span></span>
    </button>
  );
}
