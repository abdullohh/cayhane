"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { dictionaries, type Locale } from "@/lib/i18n";
import { formatPhone } from "@/lib/format";

type Errors = Partial<Record<"topic" | "name" | "phone" | "email" | "message" | "consent" | "form", string>>;
const TOPICS = ["ORDER", "BOOKING", "COMPLAINT", "OTHER"] as const;

export function FeedbackForm({ locale, branchId }: { locale: Locale; branchId?: number }) {
  const t = dictionaries[locale];
  const [v, setV] = useState({ topic: "", name: "", phone: "+998 ", email: "", message: "", consent: false });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const ref = useRef<HTMLFormElement>(null);
  const focusError = useRef(false);
  // after a failed submit, move focus to the first invalid field once React has rendered the errors
  useEffect(() => {
    if (!focusError.current) return;
    focusError.current = false;
    ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [errors]);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((s) => ({ ...s, [k]: k === "phone" ? formatPhone(e.target.value) : e.target.value }));

  function validate(): Errors {
    const e: Errors = {};
    const digits = v.phone.replace(/\D/g, "");
    if (!v.topic) e.topic = t.form.required;
    if (v.name.trim().length < 2) e.name = v.name.trim() ? t.form.tooShort : t.form.required;
    if (digits.length > 3 && !/^998\d{9}$/.test(digits)) e.phone = t.form.invalidPhone;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = v.email ? t.form.invalidEmail : t.form.required;
    if (v.message.trim().length < 10) e.message = t.form.tooShort;
    if (!v.consent) e.consent = t.form.consent;
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { focusError.current = true; return; }
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...v, branchId, locale, website: new FormData(ref.current!).get("website") }),
      });
      if (res.status === 201) return setState("sent");
      const data = await res.json().catch(() => ({}));
      setErrors(res.status === 429 ? { form: t.form.rateLimited } : data.fields ? Object.fromEntries(Object.entries(data.fields as Record<string, string>).map(([k, m]) => [k, (t.form as Record<string, string>)[m] ?? t.form.required])) : { form: t.form.failed });
    } catch {
      setErrors({ form: t.form.failed });
    }
    setState("idle");
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "sent" ? (
        <motion.div key="sent" role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="border-t-2 border-burgundy pt-8">
          <p className="display text-[clamp(36px,9vw,64px)] leading-none">{t.contacts.sent}</p>
          <button type="button" onClick={() => { setV({ topic: "", name: "", phone: "+998 ", email: "", message: "", consent: false }); setState("idle"); }} className="btn btn-ghost mt-8 text-navy">
            {t.contacts.another} →
          </button>
        </motion.div>
      ) : (
        <motion.form key="form" ref={ref} onSubmit={submit} noValidate exit={{ opacity: 0, y: -10 }} className="grid gap-7 sm:grid-cols-2">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <label className="field sm:col-span-2">
            <span className="label">{t.contacts.topic}</span>
            <select className="input" value={v.topic} onChange={set("topic")} aria-invalid={!!errors.topic}>
              <option value="" disabled>—</option>
              {TOPICS.map((k) => <option key={k} value={k}>{t.contacts.topics[k]}</option>)}
            </select>
            {errors.topic && <span className="error" role="alert">{errors.topic}</span>}
          </label>
          <Input label={t.booking.name} error={errors.name}><input className="input" value={v.name} onChange={set("name")} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} /></Input>
          <Input label={`${t.booking.phone} · ${t.booking.emailOptional}`} error={errors.phone}><input className="input tabular-nums" type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} aria-invalid={!!errors.phone} /></Input>
          <Input label={t.booking.email} error={errors.email} wide><input className="input" type="email" inputMode="email" autoComplete="email" value={v.email} onChange={set("email")} aria-invalid={!!errors.email} /></Input>
          <Input label={t.contacts.message} error={errors.message} wide><textarea className="input" rows={4} value={v.message} onChange={set("message")} placeholder={t.contacts.messagePh} maxLength={2000} aria-invalid={!!errors.message} /></Input>
          <label className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" className="check mt-0.5" checked={v.consent} onChange={(e) => setV((s) => ({ ...s, consent: e.target.checked }))} aria-invalid={!!errors.consent} />
            <span>
              {t.booking.consent} · <Link href="/privacy" className="underline" target="_blank">{t.footer.privacy}</Link>
              {errors.consent && <span className="error mt-1 block">{errors.consent}</span>}
            </span>
          </label>
          {errors.form && <p role="alert" className="border-l-2 border-burgundy bg-burgundy/5 px-4 py-3 text-sm text-burgundy sm:col-span-2">{errors.form}</p>}
          <button type="submit" disabled={state === "sending"} className="btn btn-primary sm:col-span-2 sm:justify-self-start">
            {state === "sending" ? <span className="size-3 animate-spin rounded-full border-2 border-cream/40 border-t-cream" aria-hidden /> : null}
            {t.contacts.send} <span className="arrow" aria-hidden>→</span>
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function Input({ label, error, wide, children }: { label: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`field ${wide ? "sm:col-span-2" : ""}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="error" role="alert">{error}</span>}
    </label>
  );
}
