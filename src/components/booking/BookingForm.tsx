"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dictionaries, type Locale } from "@/lib/i18n";
import { formatPhone } from "@/lib/format";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { addDays, restaurantNow, slotsFor, toMin, type Hours } from "@/lib/hours";

export type BookingTable = { id: number; label: string; zone: string | null; seats: number; posX: number; posY: number };
export type BookingBranch = { id: number; slug: string; name: string; address: string; hours: Hours[]; tables: BookingTable[] };
type Errors = Partial<Record<"branchId" | "date" | "time" | "name" | "phone" | "email" | "consent" | "form", string>>;

const DAYS_AHEAD = 30;

export function BookingForm({ locale, branches, initialBranchId }: { locale: Locale; branches: BookingBranch[]; initialBranchId: number }) {
  const t = dictionaries[locale];
  const tb = t.booking;
  const [branchId, setBranchId] = useState(initialBranchId);
  const branch = branches.find((b) => b.id === branchId) ?? branches[0];
  const today = restaurantNow().date;
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(2);
  const [tableId, setTableId] = useState<number | null>(null);
  const [busy, setBusy] = useState<number[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ code: string; origin: { x: number; y: number } } | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const anotherRef = useRef<HTMLButtonElement>(null);
  useFocusTrap(doneRef, !!done);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => anotherRef.current?.focus({ preventScroll: true }), 1200); // after the flood animation
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && reset();
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setMounted(true), []);
  const formRef = useRef<HTMLFormElement>(null);

  const dates = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)), [today]);
  const slots = useMemo(() => (branch ? slotsFor(branch.hours, date) : []), [branch, date]);
  const opensAt = branch?.hours.find((h) => !h.isClosed)?.opensAt ?? "00:00";

  // Keep the chosen time valid when the branch or date changes
  useEffect(() => { if (time && !slots.includes(time)) setTime(""); }, [slots, time]);
  useEffect(() => { setTableId(null); }, [branchId]);
  // a table too small for the party can't stay selected
  useEffect(() => { setTableId((cur) => (cur && (branch?.tables.find((x) => x.id === cur)?.seats ?? 0) < guests ? null : cur)); }, [guests, branch]);

  // Which tables are already held at this date/time
  useEffect(() => {
    if (!branch?.tables.length || !time) return setBusy([]);
    const ctrl = new AbortController();
    fetch(`/api/availability?branchId=${branch.id}&date=${date}&time=${time}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => { setBusy(d.busy ?? []); setTableId((cur) => (cur && d.busy?.includes(cur) ? null : cur)); })
      .catch(() => {});
    return () => ctrl.abort();
  }, [branch, date, time]);

  const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn" : locale, { ...opts, timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));

  function validate(): Errors {
    const e: Errors = {};
    if (!time) e.time = t.form.required;
    if (name.trim().length < 2) e.name = name.trim() ? t.form.tooShort : t.form.required;
    if (!/^\+998\d{9}$/.test("+" + phone.replace(/\D/g, ""))) e.phone = t.form.invalidPhone;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t.form.invalidEmail;
    if (!consent) e.consent = t.form.consent;
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${Object.keys(e)[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    const fd = new FormData(formRef.current!);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ branchId, date, time, guests, tableId, name, phone, email, comment, consent, locale, website: fd.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201 && data.code) {
        const r = submitRef.current?.getBoundingClientRect();
        setDone({ code: data.code, origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 } });
      } else if (res.status === 409) {
        setErrors({ form: t.form.conflict });
        setTableId(null);
      } else if (data.error === "seats") {
        setErrors({ form: t.form.seats });
        setTableId(null);
      } else if (res.status === 429) {
        setErrors({ form: t.form.rateLimited });
      } else if (res.status === 422 && data.fields) {
        setErrors(Object.fromEntries(Object.entries(data.fields as Record<string, string>).map(([k, v]) => [k, (t.form as Record<string, string>)[v] ?? t.form.required])));
      } else {
        setErrors({ form: t.form.failed });
      }
    } catch {
      setErrors({ form: t.form.failed });
    } finally {
      setSending(false);
    }
  }

  const reset = () => { setDone(null); setTime(""); setTableId(null); setComment(""); setConsent(false); };
  const zones = branch ? groupBy(branch.tables, (x) => x.zone ?? "") : [];

  return (
    <>
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-14 lg:space-y-16">
        {/* honeypot */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        <Step n={1} title={tb.branch}>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={tb.branch} data-field="branchId">
            {branches.map((b) => (
              <button key={b.id} type="button" role="radio" aria-checked={b.id === branchId} onClick={() => setBranchId(b.id)}
                className={`relative min-h-[88px] p-4 text-left ring-1 transition-[background-color,color,box-shadow] duration-300 ${b.id === branchId ? "bg-navy text-cream ring-navy" : "ring-line hover:ring-navy/40"}`}>
                <span className="display block text-[26px] leading-none">{b.name}</span>
                <span className={`mt-2 block text-[13px] ${b.id === branchId ? "text-cream/75" : "text-muted"}`}>{b.address}</span>
              </button>
            ))}
          </div>
        </Step>

        <Step n={2} title={tb.date}>
          <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 lg:pb-3 lg:[scrollbar-width:thin]" role="radiogroup" aria-label={tb.date}>
            {dates.map((d, i) => {
              const on = d === date;
              const disabled = branch ? slotsFor(branch.hours, d).length === 0 : true;
              return (
                <button key={d} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => setDate(d)}
                  className={`flex h-[84px] w-[76px] flex-none snap-start flex-col items-center justify-center gap-1 ring-1 ring-inset transition-colors disabled:opacity-35 ${on ? "bg-burgundy text-cream ring-burgundy" : "ring-line hover:ring-navy/40"}`}>
                  <span className="kicker text-[10px] tracking-[0.1em] opacity-80">{i === 0 ? tb.today : i === 1 ? tb.tomorrow : fmtDay(d, { weekday: "short" })}</span>
                  <span className="display text-[28px] leading-none">{fmtDay(d, { day: "numeric" })}</span>
                  <span className="text-[11px] opacity-80">{fmtDay(d, { month: "short" })}</span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step n={3} title={tb.time} error={errors.time} field="time">
          {slots.length === 0 ? (
            <p className="text-muted">{tb.noSlots}</p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8" role="radiogroup" aria-label={tb.time}>
              {slots.map((s) => {
                const night = toMin(s) < toMin(opensAt);
                return (
                  <button key={s} type="button" role="radio" aria-checked={s === time} onClick={() => setTime(s)} title={night ? tb.afterMidnight : undefined}
                    className={`relative h-12 text-[15px] font-semibold tabular-nums ring-1 transition-colors ${s === time ? "bg-burgundy text-cream ring-burgundy" : "ring-line hover:ring-navy/40"} ${night ? "bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(29_58_102/0.05)_6px_7px)]" : ""}`}>
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </Step>

        <Step n={4} title={tb.guests}>
          <div className="flex items-center gap-6">
            <button type="button" aria-label={tb.fewer} onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} className="grid size-14 place-items-center text-2xl ring-1 ring-navy/30 transition-transform active:scale-90 disabled:opacity-30">−</button>
            <output className="display min-w-24 text-center text-[56px] leading-none tabular-nums" aria-live="polite">{guests}</output>
            <button type="button" aria-label={tb.more} onClick={() => setGuests((g) => Math.min(20, g + 1))} disabled={guests >= 20} className="grid size-14 place-items-center text-2xl ring-1 ring-navy/30 transition-transform active:scale-90 disabled:opacity-30">+</button>
            <span className="text-muted">{tb.guestsN(guests).replace(/^\d+\s*/, "")}</span>
          </div>
        </Step>

        {branch && branch.tables.length > 0 && (
          <Step n={5} title={tb.table} note={tb.tableOptional}>
            <button type="button" onClick={() => setTableId(null)} aria-pressed={tableId === null}
              className={`kicker mb-5 h-11 px-4 ring-1 transition-colors ${tableId === null ? "bg-navy text-cream ring-navy" : "ring-line"}`}>
              {tb.anyTable} {tableId === null && "✓"}
            </button>
            {/* Phones: tables grouped by zone */}
            <div className="space-y-5 md:hidden">
              {zones.map(([zone, list]) => (
                <div key={zone}>
                  <p className="kicker text-muted">{tb.zones[zone] ?? zone}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {list.map((tbl) => <TableChip key={tbl.id} tbl={tbl} on={tableId === tbl.id} busy={busy.includes(tbl.id)} small={tbl.seats < guests} onPick={setTableId} locale={locale} />)}
                  </div>
                </div>
              ))}
            </div>
            {/* Tablet & desktop: the floor plan */}
            <div className="relative hidden aspect-[16/9] bg-sand ring-1 ring-line md:block" aria-label={tb.table}>
              <span className="absolute inset-x-[2.5%] top-[2.5%] grid h-[8.5%] place-items-center bg-[repeating-linear-gradient(90deg,rgb(29_58_102/0.18)_0_2px,transparent_2px_14px)] kicker text-navy/70"><span className="bg-sand px-2">{tb.planRiver}</span></span>
              <span className="absolute left-[12.5%] top-[55%] grid h-[18%] w-[22%] place-items-center bg-[repeating-linear-gradient(0deg,rgb(74_55_40/0.2)_0_2px,transparent_2px_10px)] kicker text-brown">{tb.planStairs}</span>
              <span className="absolute left-[35%] top-[67.5%] h-[1.5%] w-[64%] bg-brown/40" title={tb.planRailing} />
              <span className="absolute inset-x-[2.5%] top-[72.5%] grid h-[8.2%] place-items-center border-y border-dashed border-brown/40 kicker text-brown/80">{tb.planPath}</span>
              {branch.tables.map((tbl) => (
                <div key={tbl.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${tbl.posX + 3}%`, top: `${tbl.posY}%` }}>
                  <TableChip tbl={tbl} on={tableId === tbl.id} busy={busy.includes(tbl.id)} small={tbl.seats < guests} onPick={setTableId} locale={locale} compact />
                </div>
              ))}
            </div>
          </Step>
        )}

        <Step n={branch?.tables.length ? 6 : 5} title={tb.details}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Field label={tb.name} error={errors.name} field="name">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={tb.namePh} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} />
            </Field>
            <Field label={tb.phone} error={errors.phone} field="phone">
              <input className="input tabular-nums" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} inputMode="tel" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} />
            </Field>
            <Field label={`${tb.email} · ${tb.emailOptional}`} error={errors.email} field="email">
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" aria-invalid={!!errors.email} />
            </Field>
            <Field label={tb.comment}>
              <input className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={tb.commentPh} maxLength={500} />
            </Field>
          </div>
        </Step>

        <div className="space-y-6 border-t border-line pt-8">
          <label className="flex cursor-pointer items-start gap-3 text-sm" data-field="consent">
            <input type="checkbox" className="check mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent} />
            <span>
              {tb.consent} · <Link href="/privacy" className="underline" target="_blank">{t.footer.privacy}</Link>
              {errors.consent && <span className="error mt-1 block">{errors.consent}</span>}
            </span>
          </label>
          <p className="text-sm text-muted" aria-live="polite">
            {branch?.name} · {fmtDay(date, { weekday: "short", day: "numeric", month: "long" })}{time && ` · ${time}`} · {tb.guestsN(guests)}
            {tableId && ` · ${tb.table} ${branch?.tables.find((x) => x.id === tableId)?.label}`}
          </p>
          <AnimatePresence>
            {errors.form && (
              <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
                {errors.form}
              </motion.p>
            )}
          </AnimatePresence>
          <button ref={submitRef} type="submit" disabled={sending} className="btn btn-primary w-full lg:w-auto lg:min-w-80">
            {sending ? <><span className="size-3 animate-spin rounded-full border-2 border-cream/40 border-t-cream" aria-hidden /> {tb.sending}</> : <>{tb.submit} <span className="arrow" aria-hidden>→</span></>}
          </button>
        </div>
      </form>

      {/* Success: the screen floods from the button (ref. 7) — only after the server stored the booking */}
      {mounted && createPortal(<AnimatePresence>
        {done && (
          <motion.div
            ref={doneRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-done-title"
            className="fixed inset-0 z-[90] flex items-center bg-navy px-[var(--gutter)] text-cream"
            initial={{ clipPath: `circle(0px at ${done.origin.x}px ${done.origin.y}px)` }}
            animate={{ clipPath: `circle(150% at ${done.origin.x}px ${done.origin.y}px)` }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
          >
            <div className="mx-auto w-full max-w-3xl">
              <motion.p className="kicker text-cream/60" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>{branch?.name} · {fmtDay(date, { day: "numeric", month: "long" })} · {time} · {tb.guestsN(guests)}</motion.p>
              <motion.h2 id="booking-done-title" className="display mt-4 text-[clamp(44px,12vw,104px)] leading-[1]" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>{tb.successTitle}</motion.h2>
              <motion.p className="mt-6 max-w-md text-cream/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>{tb.successText}</motion.p>
              <motion.p className="display mt-3 text-[clamp(40px,11vw,80px)] tracking-wider text-cream" initial={{ opacity: 0, letterSpacing: "0.3em" }} animate={{ opacity: 1, letterSpacing: "0.06em" }} transition={{ delay: 0.9, duration: 0.8 }} data-testid="booking-code">{done.code}</motion.p>
              <motion.div className="mt-10 flex flex-col gap-3 sm:flex-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
                <Link href="/menu" className="btn btn-light">{t.home.toMenu} <span className="arrow" aria-hidden>→</span></Link>
                <button ref={anotherRef} type="button" onClick={reset} className="btn btn-ghost [--ghost-fill:var(--color-cream)] [--ghost-text:var(--color-navy)]">{tb.another}</button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}

function Step({ n, title, note, error, field, children }: { n: number; title: string; note?: string; error?: string; field?: string; children: React.ReactNode }) {
  return (
    <fieldset data-field={field}>
      <legend className="mb-5 flex w-full items-baseline gap-3 border-b border-line pb-3">
        <span className="kicker text-burgundy">0{n}</span>
        <span className="display text-[26px] leading-none">{title}</span>
        {note && <span className="text-sm text-muted">· {note}</span>}
      </legend>
      {children}
      {error && <p className="error mt-3" role="alert">{error}</p>}
    </fieldset>
  );
}

function Field({ label, error, field, children }: { label: string; error?: string; field?: string; children: React.ReactNode }) {
  return (
    <label className="field" data-field={field}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="error" role="alert">{error}</span>}
    </label>
  );
}

/** Disabled when taken at that time or too small for the party; the reason is in the accessible name. */
function TableChip({ tbl, on, busy, small, onPick, locale, compact }: { tbl: BookingTable; on: boolean; busy: boolean; small: boolean; onPick: (id: number) => void; locale: Locale; compact?: boolean }) {
  const tb = dictionaries[locale].booking;
  const status = busy ? tb.tableBusy : tb.seats(tbl.seats);
  return (
    <button type="button" disabled={busy || small} aria-pressed={on} onClick={() => onPick(tbl.id)} title={status} aria-label={`${tb.tableLabel(tbl.label)}, ${status}`}
      className={`grid ${compact ? "size-10 text-sm" : "size-12 text-[15px]"} place-items-center font-semibold tabular-nums transition-[background-color,color,transform] duration-200 active:scale-90 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-navy/30 disabled:line-through ${on ? "bg-burgundy text-cream" : "bg-cream ring-1 ring-navy/30 hover:ring-navy"}`}>
      {tbl.label}
    </button>
  );
}

function groupBy<T>(list: T[], key: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of list) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m];
}
