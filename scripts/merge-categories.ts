// Merges "Тёплое начало" (soups) into "Салаты", renamed "Салаты и супы". Idempotent.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const salads = await db.category.findUnique({ where: { slug: "salads" } });
const soups = await db.category.findUnique({ where: { slug: "soups" }, include: { products: { orderBy: { sortOrder: "asc" } } } });
if (salads && soups) {
  const max = await db.product.aggregate({ where: { categoryId: salads.id }, _max: { sortOrder: true } });
  let n = (max._max.sortOrder ?? -1) + 1;
  for (const p of soups.products) await db.product.update({ where: { id: p.id }, data: { categoryId: salads.id, sortOrder: n++ } });
  await db.category.delete({ where: { id: soups.id } });
}
await db.category.update({ where: { slug: "salads" }, data: { nameRu: "Салаты и супы", nameUz: "Salatlar va sho'rvalar", nameEn: "Salads & Soups" } });
// keep the home "recommend" pool valid
const promo = await db.siteSetting.findUnique({ where: { key: "promo" } });
if (promo) {
  const v = promo.value as { categories: string[] };
  await db.siteSetting.update({ where: { key: "promo" }, data: { value: { ...v, categories: v.categories.filter((c) => c !== "soups") } } });
}
const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
console.log(cats.map((c) => `${c.nameRu} (${c._count.products})`).join(" · "));
await db.$disconnect();
