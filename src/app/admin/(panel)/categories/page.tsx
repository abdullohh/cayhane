import { deleteCategory, move, saveCategory } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { ActionForm, MiniSubmit, Submit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Категории" };

function Fields({ c }: { c?: { nameRu: string; nameUz: string; nameEn: string; isVisible: boolean } }) {
  return (
    <>
      <input name="nameRu" defaultValue={c?.nameRu} required placeholder="Русский *" aria-label="Название (RU)" className="input" maxLength={80} />
      <input name="nameUz" defaultValue={c?.nameUz} placeholder="O'zbekcha" aria-label="Название (UZ)" className="input" maxLength={80} />
      <input name="nameEn" defaultValue={c?.nameEn} placeholder="English" aria-label="Название (EN)" className="input" maxLength={80} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isVisible" defaultChecked={c?.isVisible ?? true} className="accent-burgundy" /> видна</label>
    </>
  );
}

export default async function Categories() {
  await requireAdmin();
  const cats = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageTitle title="Категории" />
      <ul className="divide-y divide-line border-y border-line bg-cream">
        {cats.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-start gap-3 px-3 py-4 lg:flex-nowrap">
            <div className="flex gap-1 pt-2">
              {i > 0 && <form action={move}><input type="hidden" name="kind" value="category" /><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="up" /><MiniSubmit title="Выше">↑</MiniSubmit></form>}
              {i < cats.length - 1 && <form action={move}><input type="hidden" name="kind" value="category" /><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="down" /><MiniSubmit title="Ниже">↓</MiniSubmit></form>}
            </div>
            <ActionForm action={saveCategory} className="grid flex-1 items-center gap-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
              <input type="hidden" name="id" value={c.id} />
              <Fields c={c} />
              <Submit>✓</Submit>
            </ActionForm>
            <ActionForm action={deleteCategory} className="pt-1">
              <input type="hidden" name="id" value={c.id} />
              <span className="mr-2 text-xs text-muted">{c._count.products} блюд</span>
              <MiniSubmit tone="danger" confirm={`Удалить категорию «${c.nameRu}»?`}>✕</MiniSubmit>
            </ActionForm>
          </li>
        ))}
      </ul>
      <h2 className="kicker mb-3 mt-12 text-muted">Новая категория</h2>
      <ActionForm action={saveCategory} resetOnOk className="grid max-w-4xl items-center gap-3 bg-cream p-4 ring-1 ring-line sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
        <Fields />
        <Submit>Добавить</Submit>
      </ActionForm>
    </>
  );
}
