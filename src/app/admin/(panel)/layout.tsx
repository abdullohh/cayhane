import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { logout } from "../actions";

export const metadata: Metadata = { title: { default: "Админ", template: "%s — Админ Cayhane" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [pending, fresh] = await Promise.all([db.reservation.count({ where: { status: "PENDING" } }), db.feedback.count({ where: { status: "NEW" } })]);
  return (
    <div className="min-h-svh bg-cream-2 text-navy lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-cream lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:px-6 lg:py-7">
          <Link href="/admin" aria-label="Обзор"><Logo className="h-6 w-auto lg:h-7" /></Link>
          <div className="flex items-center gap-4 lg:mt-2 lg:block">
            <p className="kicker text-muted">Админ</p>
            {/* phones: the sidebar footer is hidden, so logout lives here */}
            <form action={logout} className="lg:hidden"><button className="text-xs underline">Выйти</button></form>
          </div>
        </div>
        <AdminNav counts={{ reservations: pending, feedback: fresh }} />
        <div className="hidden border-t border-line px-6 py-5 text-sm lg:absolute lg:inset-x-0 lg:bottom-0 lg:block">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
          <div className="mt-3 flex gap-4 text-xs">
            <Link href="/" className="underline" target="_blank">Сайт ↗</Link>
            <form action={logout}><button className="underline">Выйти</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
