"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";

const Pending = createContext(false);

type Action = (s: ActionState, fd: FormData) => Promise<ActionState>;

/** Form bound to a server action that returns { ok | error }; shows the result inline. */
export function ActionForm({ action, children, className = "", resetOnOk = false }: { action: Action; children: React.ReactNode; className?: string; resetOnOk?: boolean }) {
  const [state, run, pending] = useActionState(action, null);
  const [key, setKey] = useState(0);
  useEffect(() => { if (state?.ok && resetOnOk) setKey((k) => k + 1); }, [state, resetOnOk]);
  return (
    // onSubmit instead of action={run}: React resets action forms, which would wipe input on a validation error
    <form key={key} className={className} aria-busy={pending} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => run(fd)); }}>
      <Pending.Provider value={pending}>{children}</Pending.Provider>
      {state && (
        <p role={state.error ? "alert" : "status"} className={`mt-3 text-sm ${state.error ? "text-burgundy" : "text-navy/70"}`}>
          {state.error ?? `✓ ${state.ok}`}
        </p>
      )}
    </form>
  );
}

export function Submit({ children = "Сохранить", className = "", confirm }: { children?: React.ReactNode; className?: string; confirm?: string }) {
  const ctx = useContext(Pending);
  const pending = useFormStatus().pending || ctx;
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      className={`inline-flex h-10 items-center gap-2 bg-burgundy px-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-cream transition-[background-color,transform] hover:bg-burgundy-deep active:scale-[0.97] disabled:opacity-60 ${className}`}
    >
      {pending && <span className="size-3 animate-spin rounded-full border-2 border-cream/40 border-t-cream" aria-hidden />}
      {children}
    </button>
  );
}

/** Small button that submits a plain server action form (status changes, reorder, delete). */
export function MiniSubmit({ children, title, confirm, tone = "plain" }: { children: React.ReactNode; title?: string; confirm?: string; tone?: "plain" | "danger" | "primary" }) {
  const ctx = useContext(Pending);
  const pending = useFormStatus().pending || ctx;
  const tones = { plain: "ring-1 ring-line hover:ring-navy/50", danger: "text-burgundy ring-1 ring-burgundy/40 hover:bg-burgundy hover:text-cream", primary: "bg-navy text-cream hover:bg-navy/85" };
  return (
    <button type="submit" title={title} aria-label={title} disabled={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      className={`inline-flex h-8 min-w-8 items-center justify-center px-2 text-xs font-semibold transition-colors disabled:opacity-50 ${tones[tone]}`}>
      {children}
    </button>
  );
}
