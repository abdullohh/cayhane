import Link from "next/link";
import { setFeedbackStatus } from "@/app/admin/actions";
import { PageTitle, Status, statusLabel } from "@/components/admin/Status";
import { MiniSubmit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dictionaries } from "@/lib/i18n";
import { displayPhone } from "@/lib/settings";

export const metadata = { title: "Обращения" };
const STATUSES = ["NEW", "IN_PROGRESS", "RESOLVED"] as const;
const NEXT: Record<string, [string, string][]> = { NEW: [["IN_PROGRESS", "В работу"], ["RESOLVED", "Решено"]], IN_PROGRESS: [["RESOLVED", "Решено"]], RESOLVED: [["NEW", "Открыть снова"]] };

export default async function Feedback({ searchParams }: { searchParams: Promise<{ status?: string; topic?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const status = STATUSES.find((s) => s === q.status);
  const topics = dictionaries.ru.contacts.topics;
  const topic = Object.keys(topics).find((k) => k === q.topic) as keyof typeof topics | undefined;
  const rows = await db.feedback.findMany({ where: { status, topic: topic as never }, orderBy: { createdAt: "desc" }, take: 200, include: { branch: true } });

  return (
    <>
      <PageTitle title="Обращения" />
      <nav className="mb-6 flex flex-wrap gap-2 text-sm">
        {[undefined, ...STATUSES].map((s) => (
          <Link key={s ?? "all"} href={s ? `?status=${s}` : "?"} className={`px-3 py-1.5 ${status === s ? "bg-navy text-cream" : "ring-1 ring-line"}`}>{s ? statusLabel(s) : "Все"}</Link>
        ))}
        <span className="mx-2 w-px bg-line" />
        {Object.entries(topics).map(([k, label]) => (
          <Link key={k} href={`?${status ? `status=${status}&` : ""}topic=${k}`} className={`px-3 py-1.5 ${topic === k ? "bg-burgundy text-cream" : "ring-1 ring-line"}`}>{label}</Link>
        ))}
      </nav>
      {!rows.length ? (
        <p className="py-16 text-center text-muted">Обращений нет</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line bg-cream">
          {rows.map((f) => (
            <li key={f.id} className="grid gap-3 px-4 py-5 md:grid-cols-[1fr_auto]">
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <Status value={f.status} />
                  <span className="kicker text-burgundy">{topics[f.topic]}</span>
                  <span className="text-xs text-muted">{f.createdAt.toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" })}{f.branch && ` · ${f.branch.nameRu}`}</span>
                </p>
                <p className="mt-2 font-semibold">{f.name} · <a className="font-normal underline" href={`mailto:${f.email}`}>{f.email}</a>{f.phone && <> · <a className="font-normal" href={`tel:${f.phone}`}>{displayPhone(f.phone)}</a></>}</p>
                <p className="mt-2 whitespace-pre-line text-navy/85">{f.message}</p>
              </div>
              <div className="flex gap-2 md:flex-col">
                {NEXT[f.status].map(([s, label]) => (
                  <form key={s} action={setFeedbackStatus}>
                    <input type="hidden" name="id" value={f.id} />
                    <input type="hidden" name="status" value={s} />
                    <MiniSubmit tone={s === "RESOLVED" ? "primary" : "plain"}>{label}</MiniSubmit>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
