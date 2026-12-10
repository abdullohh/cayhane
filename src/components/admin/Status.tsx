const LABELS: Record<string, string> = {
  PENDING: "Ожидает", CONFIRMED: "Подтверждена", CANCELLED: "Отменена", COMPLETED: "Завершена",
  NEW: "Новое", IN_PROGRESS: "В работе", RESOLVED: "Решено",
};
const STYLES: Record<string, string> = {
  PENDING: "bg-burgundy text-cream", NEW: "bg-burgundy text-cream",
  CONFIRMED: "bg-navy text-cream", IN_PROGRESS: "bg-navy text-cream",
  COMPLETED: "bg-brown/15 text-brown", RESOLVED: "bg-brown/15 text-brown",
  CANCELLED: "text-muted line-through ring-1 ring-line",
};
export const statusLabel = (s: string) => LABELS[s] ?? s;

export function Status({ value }: { value: string }) {
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${STYLES[value] ?? ""}`}>{statusLabel(value)}</span>;
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <h1 className="display text-[clamp(34px,6vw,52px)] leading-none">{title}</h1>
      {children}
    </header>
  );
}
