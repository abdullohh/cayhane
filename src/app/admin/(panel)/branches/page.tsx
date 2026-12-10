import { createBranch, saveBranch } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { ActionForm, Submit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Филиалы" };
const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

type B = { nameRu: string; nameUz: string; nameEn: string; addressRu: string; addressUz: string; addressEn: string; phone: string; lat: number; lng: number; isActive: boolean };
function BranchFields({ b }: { b?: B }) {
  const f = (name: keyof B, label: string, type = "text") => (
    <label className="field"><span className="label">{label}</span><input name={name} type={type} step="any" required defaultValue={b ? String(b[name]) : ""} className="input" /></label>
  );
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {f("nameRu", "Название RU")}{f("nameUz", "Название UZ")}{f("nameEn", "Название EN")}
      {f("addressRu", "Адрес RU")}{f("addressUz", "Адрес UZ")}{f("addressEn", "Адрес EN")}
      {f("phone", "Телефон", "tel")}{f("lat", "Широта", "number")}{f("lng", "Долгота", "number")}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={b?.isActive ?? true} className="accent-burgundy" /> Активен (виден на сайте)</label>
    </div>
  );
}

export default async function Branches() {
  await requireAdmin();
  const branches = await db.branch.findMany({ orderBy: { sortOrder: "asc" }, include: { openingHours: { orderBy: { dayOfWeek: "asc" } } } });
  return (
    <>
      <PageTitle title="Филиалы" />
      <div className="space-y-12">
        {branches.map((b) => (
          <ActionForm key={b.id} action={saveBranch} className="bg-cream p-5 ring-1 ring-line lg:p-8">
            <input type="hidden" name="id" value={b.id} />
            <h2 className="display mb-6 text-3xl">{b.nameRu}</h2>
            <BranchFields b={b} />
            <fieldset className="mt-8">
              <legend className="kicker mb-3 text-muted">Часы работы (закрытие раньше открытия = после полуночи)</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {DAYS.map((d, i) => {
                  const h = b.openingHours.find((x) => x.dayOfWeek === i);
                  return (
                    <div key={d} className="flex items-center gap-2 text-sm">
                      <span className="w-6 font-semibold">{d}</span>
                      <input type="time" name={`opens_${i}`} defaultValue={h?.opensAt ?? "11:00"} aria-label={`${d} открытие`} className="h-9 border-b border-line bg-transparent tabular-nums" />
                      <span>–</span>
                      <input type="time" name={`closes_${i}`} defaultValue={h?.closesAt ?? "23:00"} aria-label={`${d} закрытие`} className="h-9 border-b border-line bg-transparent tabular-nums" />
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name={`closed_${i}`} defaultChecked={h?.isClosed} className="accent-burgundy" />вых.</label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-8"><Submit /></div>
          </ActionForm>
        ))}
        <details className="bg-cream p-5 ring-1 ring-line lg:p-8">
          <summary className="cursor-pointer font-semibold">+ Новый филиал</summary>
          <ActionForm action={createBranch} resetOnOk className="mt-6">
            <BranchFields />
            <p className="mt-4 text-xs text-muted">Часы по умолчанию 11:00–23:00, их можно изменить после создания.</p>
            <div className="mt-6"><Submit>Создать</Submit></div>
          </ActionForm>
        </details>
      </div>
    </>
  );
}
