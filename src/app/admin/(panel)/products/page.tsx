import Image from "next/image";
import Link from "next/link";
import { move, quickProduct } from "@/app/admin/actions";
import { PageTitle } from "@/components/admin/Status";
import { MiniSubmit } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Блюда" };

export default async function Products({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  await requireAdmin();
  const { category, q } = await searchParams;
  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: {
      products: {
        where: q ? { OR: [{ nameRu: { contains: q, mode: "insensitive" } }, { nameUz: { contains: q, mode: "insensitive" } }, { nameEn: { contains: q, mode: "insensitive" } }] } : undefined,
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      },
    },
  });
  const shown = categories.filter((c) => !category || String(c.id) === category);

  return (
    <>
      <PageTitle title="Блюда"><Link href="/admin/products/new" className="inline-flex h-10 items-center bg-burgundy px-4 text-xs font-semibold uppercase tracking-[0.12em] text-cream">+ Добавить</Link></PageTitle>
      <form className="mb-8 flex flex-wrap gap-4">
        <select name="category" aria-label="Категория" defaultValue={category ?? ""} className="input max-w-xs"><option value="">Все категории</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.nameRu}</option>)}</select>
        <input name="q" aria-label="Поиск по названию" defaultValue={q ?? ""} placeholder="Поиск по названию" className="input max-w-xs" />
        <button className="h-11 bg-navy px-5 text-xs font-semibold uppercase tracking-[0.12em] text-cream">Показать</button>
      </form>
      {shown.map((c) => (
        <section key={c.id} className="mb-12">
          <h2 className="kicker mb-3 flex justify-between text-muted"><span>{c.nameRu}{!c.isVisible && " · скрыта"}</span><span>{c.products.length}</span></h2>
          <ul className="divide-y divide-line border-y border-line bg-cream">
            {c.products.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5 sm:flex-nowrap">
                <div className="relative h-12 w-10 flex-none overflow-hidden bg-sand" style={{ borderRadius: "40px 40px 0 0" }}>
                  {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />}
                </div>
                <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 text-sm">
                  <span className={`block truncate font-semibold hover:text-burgundy ${p.isAvailable ? "" : "text-muted line-through"}`}>{p.nameRu}</span>
                  <span className="block truncate text-xs text-muted">{p.nameUz} · {p.nameEn}{p.isFeatured && " · ★"}{p.unverified && " · проверить перевод"}</span>
                </Link>
                <form action={quickProduct} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="price" type="number" min={0} step={1000} defaultValue={p.price} aria-label="Цена" className="h-8 w-24 border-b border-line bg-transparent text-right text-sm tabular-nums outline-none focus:border-burgundy" />
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isAvailable" defaultChecked={p.isAvailable} className="accent-burgundy" /> в наличии</label>
                  <MiniSubmit title="Сохранить цену и наличие">✓</MiniSubmit>
                </form>
                <div className="flex gap-1">
                  {(["up", "down"] as const).map((dir, k) =>
                    (k === 0 ? i > 0 : i < c.products.length - 1) ? (
                      <form key={dir} action={move}>
                        <input type="hidden" name="kind" value="product" /><input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value={dir} />
                        <MiniSubmit title={dir === "up" ? "Выше" : "Ниже"}>{dir === "up" ? "↑" : "↓"}</MiniSubmit>
                      </form>
                    ) : (
                      <span key={dir} className="inline-block w-8" aria-hidden /> // keeps the columns aligned on the first/last row
                    ),
                  )}
                </div>
              </li>
            ))}
            {!c.products.length && <li className="px-3 py-6 text-center text-sm text-muted">Пусто</li>}
          </ul>
        </section>
      ))}
    </>
  );
}
