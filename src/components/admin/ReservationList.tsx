import { setReservationStatus } from "@/app/admin/actions";
import { displayPhone } from "@/lib/settings";
import { MiniSubmit } from "./ui";
import { Status } from "./Status";

type Row = { id: number; code: string; date: string; time: string; guests: number; name: string; phone: string; email: string | null; comment: string | null; status: string; createdAt: Date; branch: { nameRu: string }; table: { label: string } | null };

const NEXT: Record<string, [string, string, "primary" | "plain" | "danger"][]> = {
  PENDING: [["CONFIRMED", "Подтвердить", "primary"], ["CANCELLED", "Отменить", "danger"]],
  CONFIRMED: [["COMPLETED", "Завершить", "plain"], ["CANCELLED", "Отменить", "danger"]],
  CANCELLED: [["PENDING", "Вернуть", "plain"]],
  COMPLETED: [],
};

export function ReservationList({ rows }: { rows: Row[] }) {
  if (!rows.length) return <p className="py-16 text-center text-muted">Броней нет</p>;
  return (
    <ul className="divide-y divide-line border-y border-line bg-cream">
      {rows.map((r) => (
        <li key={r.id} className="grid gap-3 px-4 py-4 md:grid-cols-[150px_1fr_auto] md:items-center md:gap-6">
          <div>
            <p className="display text-2xl leading-none tabular-nums">{r.time}</p>
            <p className="mt-1 text-xs text-muted">{r.date} · {r.branch.nameRu}</p>
          </div>
          <div className="min-w-0 text-sm">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{r.name}</span>
              <a href={`tel:${r.phone}`} className="tabular-nums underline-offset-2 hover:underline">{displayPhone(r.phone)}</a>
              <Status value={r.status} />
            </p>
            <p className="mt-1 text-muted">
              {r.guests} гост. · {r.table ? `стол ${r.table.label}` : "любой стол"} · {r.code}
              {r.email && <> · {r.email}</>}
            </p>
            {r.comment && <p className="mt-1 italic text-navy/80">«{r.comment}»</p>}
          </div>
          <div className="flex gap-2">
            {NEXT[r.status].map(([status, label, tone]) => (
              <form key={status} action={setReservationStatus}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="status" value={status} />
                <MiniSubmit tone={tone} confirm={status === "CANCELLED" ? `Отменить бронь ${r.code}?` : undefined}>{label}</MiniSubmit>
              </form>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
