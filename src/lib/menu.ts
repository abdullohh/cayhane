import "server-only";
import { db } from "./db";
import { loc, type Locale } from "./i18n";

export type Dish = { id: number; name: string; description: string; price: number; image: string | null; available: boolean; featured: boolean; category: string; categorySlug: string };
export type MenuCategory = { id: number; slug: string; name: string; dishes: Dish[] };

export async function getMenu(locale: Locale): Promise<MenuCategory[]> {
  const cats = await db.category.findMany({
    where: { isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: { products: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } },
  });
  return cats.map((c) => {
    const name = loc(c, "name", locale);
    return { id: c.id, slug: c.slug, name, dishes: c.products.map((p) => toDish(p, name, c.slug, locale)) };
  });
}

type ProductRow = Awaited<ReturnType<typeof db.product.findFirstOrThrow>>;
export function toDish(p: ProductRow, category: string, categorySlug: string, locale: Locale): Dish {
  return {
    id: p.id,
    name: loc(p, "name", locale),
    description: loc(p, "description", locale),
    price: p.price,
    image: p.image,
    available: p.isAvailable,
    featured: p.isFeatured,
    category,
    categorySlug,
  };
}
