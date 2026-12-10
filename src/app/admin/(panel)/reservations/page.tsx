import { ReservationList } from "@/components/admin/ReservationList";
import { PageTitle, statusLabel } from "@/components/admin/Status";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Брони" };
const STATUSES = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"] as const;

export default async function Reservations({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const q = await searchParams;
  const where: Prisma.ReservationWhereInput = {};
  if (STATUSES.includes(q.status as (typeof STATUSES)[number])) where.status = q.status as (typeof STATUSES)[number];
  if (q.branch) where.branchId = Number(q.branch) || undefined;
  if (q.date && /^\d{4}-\d{2}-\d{2}$/.test(q.date)) where.date = q.date;
  if (q.q) where.OR = [{ name: { contains: q.q, mode: "insensitive" } }, { phone: { contains: q.q.replace(/\D/g, "") || q.q } }, { code: { contains: q.q.toUpperCase() } }];

  const [rows, branches] = await Promise.all([
    db.reservation.findMany({ where, orderBy: [{ date: "desc" }, { time: "asc" }], take: 200, include: { branch: true, table: true } }),
    db.branch.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <>
      <PageTitle title="Брони"><p className="text-sm text-muted">{rows.length === 200 ? "показаны последние 200" : `${rows.length} шт.`}</p></PageTitle>
      <form className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] lg:items-end">
        <label className="field"><span className="label">Статус</span>
          <select name="status" defaultValue={q.status ?? ""} className="input"><option value="">Все</option>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        </label>
        <label className="field"><span className="label">Филиал</span>
          <select name="branch" defaultValue={q.branch ?? ""} className="input"><option value="">Все</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.nameRu}</option>)}</select>
        </label>
        <label className="field"><span className="label">Дата</span><input type="date" name="date" defaultValue={q.date ?? ""} className="input" /></label>
        <label className="field"><span className="label">Поиск</span><input name="q" defaultValue={q.q ?? ""} placeholder="Имя, телефон, код" className="input" /></label>
        <button className="h-11 bg-navy px-5 text-xs font-semibold uppercase tracking-[0.12em] text-cream">Показать</button>
      </form>
      <ReservationList rows={rows} />
    </>
  );
}
