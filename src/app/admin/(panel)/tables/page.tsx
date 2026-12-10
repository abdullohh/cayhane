import { deleteTable, saveTable } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { ActionForm, MiniSubmit, Submit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Столы" };
type T = { label: string; zone: string | null; seats: number; posX: number; posY: number; isActive: boolean };

function Fields({ t }: { t?: T }) {
  const n = (name: "seats" | "posX" | "posY", label: string, max: number) => (
    <input name={name} type="number" min={name === "seats" ? 1 : 0} max={max} step="any" defaultValue={t ? t[name] : name === "seats" ? 4 : 50} aria-label={label} title={label} className="input" />
  );
  return (
    <>
      <input name="label" defaultValue={t?.label} required placeholder="№" aria-label="Номер" className="input" maxLength={10} />
      <select name="zone" defaultValue={t?.zone ?? ""} aria-label="Зона" className="input"><option value="">—</option><option value="river">У речки</option><option value="stairs">У лестницы</option></select>
      {n("seats", "Мест", 40)}{n("posX", "X на плане, %", 100)}{n("posY", "Y на плане, %", 100)}
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isActive" defaultChecked={t?.isActive ?? true} className="accent-burgundy" /> активен</label>
    </>
  );
}

export default async function Tables() {
  await requireAdmin();
  const branches = await db.branch.findMany({ orderBy: { sortOrder: "asc" }, include: { tables: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } } });
  const cols = "grid items-center gap-2 grid-cols-3 sm:grid-cols-[70px_1fr_70px_80px_80px_auto_auto]";
  return (
    <>
      <PageTitle title="Столы"><p className="max-w-md text-sm text-muted">Если у филиала нет активных столов, гости бронируют «любой стол». X/Y — позиция на плане зала в процентах.</p></PageTitle>
      {branches.map((b) => (
        <section key={b.id} className="mb-14">
          <h2 className="display mb-4 text-3xl">{b.nameRu}</h2>
          <p className={`${cols} kicker hidden px-3 text-muted sm:grid`}><span>№</span><span>Зона</span><span>Мест</span><span>X %</span><span>Y %</span><span /><span /></p>
          <ul className="divide-y divide-line border-y border-line bg-cream">
            {b.tables.map((t) => (
              <li key={t.id} className="flex items-start gap-2 px-3 py-3">
                <ActionForm action={saveTable} className={`${cols} flex-1`}>
                  <input type="hidden" name="id" value={t.id} /><input type="hidden" name="branchId" value={b.id} />
                  <Fields t={t} />
                  <Submit>✓</Submit>
                </ActionForm>
                <form action={deleteTable} className="pt-1.5">
                  <input type="hidden" name="id" value={t.id} />
                  <MiniSubmit tone="danger" confirm={`Удалить стол ${t.label}? Брони на него станут «любой стол».`}>✕</MiniSubmit>
                </form>
              </li>
            ))}
            {!b.tables.length && <li className="px-3 py-5 text-sm text-muted">Столов нет — выбор стола на сайте скрыт.</li>}
          </ul>
          <ActionForm action={saveTable} resetOnOk className={`${cols} mt-3 bg-sand/60 px-3 py-3`}>
            <input type="hidden" name="branchId" value={b.id} />
            <Fields />
            <Submit>+ Стол</Submit>
          </ActionForm>
        </section>
      ))}
    </>
  );
}
