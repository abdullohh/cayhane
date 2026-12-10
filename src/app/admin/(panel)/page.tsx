import Link from "next/link";
import { ReservationList } from "@/components/admin/ReservationList";
import { PageTitle } from "@/components/admin/Status";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { restaurantNow } from "@/lib/hours";

export const metadata = { title: "Обзор" };

export default async function Overview() {
  await requireAdmin();
  const today = restaurantNow().date;
  const [todayList, pending, newFeedback, products, unavailable] = await Promise.all([
    db.reservation.findMany({ where: { date: today, status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: { time: "asc" }, include: { branch: true, table: true } }),
    db.reservation.count({ where: { status: "PENDING" } }),
    db.feedback.count({ where: { status: "NEW" } }),
    db.product.count(),
    db.product.count({ where: { isAvailable: false } }),
  ]);
  const stats = [
    { label: "Брони сегодня", value: todayList.length, href: `/admin/reservations?date=${today}` },
    { label: "Ждут подтверждения", value: pending, href: "/admin/reservations?status=PENDING" },
    { label: "Новые обращения", value: newFeedback, href: "/admin/feedback?status=NEW" },
    { label: "Блюд в меню", value: products, note: unavailable ? `${unavailable} нет в наличии` : undefined, href: "/admin/products" },
  ];
  return (
    <>
      <PageTitle title="Обзор"><p className="text-sm text-muted">{today}</p></PageTitle>
      <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group bg-cream p-5 transition-colors hover:bg-sand">
            <p className="kicker text-muted">{s.label}</p>
            <p className="display mt-3 text-5xl leading-none tabular-nums group-hover:text-burgundy">{s.value}</p>
            {s.note && <p className="mt-2 text-xs text-burgundy">{s.note}</p>}
          </Link>
        ))}
      </div>
      <h2 className="kicker mb-3 mt-12 text-muted">Сегодня</h2>
      <ReservationList rows={todayList} />
    </>
  );
}
