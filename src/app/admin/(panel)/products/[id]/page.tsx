import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProduct, saveProduct } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { ActionForm, MiniSubmit, Submit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Блюдо" };

export default async function ProductEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [p, categories] = await Promise.all([isNew ? null : db.product.findUnique({ where: { id: Number(id) || 0 } }), db.category.findMany({ orderBy: { sortOrder: "asc" } })]);
  if (!isNew && !p) notFound();
  const created = (await searchParams).created;

  const text = (name: string, label: string, value?: string | null, opts: { area?: boolean; required?: boolean } = {}) => (
    <label className="field">
      <span className="label">{label}</span>
      {opts.area ? <textarea name={name} defaultValue={value ?? ""} rows={3} className="input" maxLength={2000} /> : <input name={name} defaultValue={value ?? ""} required={opts.required} className="input" maxLength={200} />}
    </label>
  );

  return (
    <>
      <PageTitle title={isNew ? "Новое блюдо" : p!.nameRu}><Link href="/admin/products" className="text-sm underline">← Все блюда</Link></PageTitle>
      {created && <p className="mb-6 text-sm text-navy/70">✓ Блюдо создано</p>}
      <ActionForm action={saveProduct} className="grid max-w-5xl gap-10 lg:grid-cols-[260px_1fr]">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div>
          <div className="relative aspect-[4/5] overflow-hidden bg-sand" style={{ borderRadius: "999px 999px 0 0" }}>
            {p?.image && <Image src={p.image} alt="" fill sizes="260px" className="object-cover" />}
          </div>
          <label className="field mt-4">
            <span className="label">Фото (JPEG/PNG/WebP/AVIF, до 5 МБ)</span>
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" className="text-sm" />
          </label>
          {p?.image && <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" name="removeImage" className="accent-burgundy" /> Удалить фото</label>}
        </div>
        <div className="space-y-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="field">
              <span className="label">Категория</span>
              <select name="categoryId" defaultValue={p?.categoryId ?? categories[0]?.id} className="input">{categories.map((c) => <option key={c.id} value={c.id}>{c.nameRu}</option>)}</select>
            </label>
            <label className="field">
              <span className="label">Цена, сум</span>
              <input name="price" type="number" min={0} step={500} required defaultValue={p?.price ?? ""} className="input tabular-nums" />
            </label>
          </div>
          <fieldset className="grid gap-6 sm:grid-cols-3">
            <legend className="kicker mb-4 text-muted">Название</legend>
            {text("nameRu", "Русский *", p?.nameRu, { required: true })}
            {text("nameUz", "O'zbekcha", p?.nameUz)}
            {text("nameEn", "English", p?.nameEn)}
          </fieldset>
          <fieldset className="grid gap-6">
            <legend className="kicker mb-4 text-muted">Описание</legend>
            {text("descriptionRu", "Русский", p?.descriptionRu, { area: true })}
            {text("descriptionUz", "O'zbekcha", p?.descriptionUz, { area: true })}
            {text("descriptionEn", "English", p?.descriptionEn, { area: true })}
          </fieldset>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="isAvailable" defaultChecked={p?.isAvailable ?? true} className="accent-burgundy" /> В наличии</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="isFeatured" defaultChecked={p?.isFeatured ?? false} className="accent-burgundy" /> Фирменное (на главной)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="unverified" defaultChecked={p?.unverified ?? false} className="accent-burgundy" /> Перевод не проверен</label>
          </div>
          <Submit />
        </div>
      </ActionForm>
      {p && (
        <form action={deleteProduct} className="mt-16 border-t border-line pt-6">
          <input type="hidden" name="id" value={p.id} />
          <MiniSubmit tone="danger" confirm={`Удалить «${p.nameRu}» навсегда?`}>Удалить блюдо</MiniSubmit>
        </form>
      )}
    </>
  );
}
