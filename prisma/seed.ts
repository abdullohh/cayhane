// Idempotent seed: safe to re-run. Upserts reference data; never deletes guest data.
import "dotenv/config";
import fs from "node:fs";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const scrypt = promisify(crypto.scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

type MenuData = {
  categories: { externalId: string; slug: string; nameRu: string; nameUz: string; nameEn: string; sortOrder: number }[];
  products: ({ externalId: string; category: string } & Record<string, unknown>)[];
};
const menu: MenuData = JSON.parse(fs.readFileSync(new URL("./data/menu.json", import.meta.url), "utf8"));

const BRANCHES = [
  {
    slug: "almazar", externalId: "1", sortOrder: 0,
    nameRu: "Алмазар", nameUz: "Olmazor", nameEn: "Almazar",
    addressRu: "Алмазарский район, Малая кольцевая дорога, 165, Ташкент",
    addressUz: "Olmazor tumani, Kichik halqa yo'li, 165-uy, Toshkent",
    addressEn: "165 Small Ring Road, Almazar district, Tashkent",
    phone: "+998555000555", lat: 41.348406, lng: 69.248706, opensAt: "11:00", closesAt: "02:00",
  },
  {
    slug: "24-7", externalId: "3", sortOrder: 1,
    nameRu: "24/7", nameUz: "24/7", nameEn: "24/7",
    addressRu: "Алмазарский район, 1/3 квартал, Ташкент",
    addressUz: "Olmazor tumani, 1/3-mavze, Toshkent",
    addressEn: "Block 1/3, Almazar district, Tashkent",
    phone: "+998555000555", lat: 41.359952, lng: 69.231806, opensAt: "11:00", closesAt: "23:00",
  },
];

// Almazar floor plan as published on cayhane.uz/booking (positions in % of the plan).
const ALMAZAR_TABLES = [
  ["1", "river", 5, 17.5], ["2", "river", 12.5, 17.5], ["3", "river", 20, 17.5], ["4", "river", 27.5, 17.5],
  ["5", "river", 35, 17.5], ["6", "river", 42.5, 17.5], ["12", "stairs", 37.5, 60], ["13", "stairs", 45, 60], ["14", "stairs", 52.5, 60],
] as const;

const SETTINGS: Record<string, unknown> = {
  phone: "+998555000555",
  telegramBot: "https://t.me/Cayhaneuz_bot",
  instagram: "https://instagram.com/cayhane.uz",
  heroTitle: { ru: "Çayhane", uz: "Çayhane", en: "Çayhane" },
  heroLine: { ru: "Чай, мангал и долгие разговоры", uz: "Choy, mangal va uzoq suhbatlar", en: "Tea, the mangal grill and long conversations" },
  promo: { enabled: true, categories: ["mains", "salads", "grill"], count: 6 },
};

async function main() {
  for (const [i, [code, name]] of [["ru", "Русский"], ["uz", "O'zbekcha"], ["en", "English"]].entries())
    await db.language.upsert({ where: { code }, update: {}, create: { code, name, isDefault: code === "ru", sortOrder: i } });

  for (const { opensAt, closesAt, ...b } of BRANCHES) {
    const branch = await db.branch.upsert({ where: { slug: b.slug }, update: {}, create: b });
    for (let d = 0; d < 7; d++)
      await db.openingHours.upsert({
        where: { branchId_dayOfWeek: { branchId: branch.id, dayOfWeek: d } },
        update: {},
        create: { branchId: branch.id, dayOfWeek: d, opensAt, closesAt },
      });
    if (b.slug === "almazar")
      for (const [n, [label, zone, posX, posY]] of ALMAZAR_TABLES.entries())
        await db.restaurantTable.upsert({
          where: { branchId_label: { branchId: branch.id, label } },
          update: {},
          create: { branchId: branch.id, label, zone, posX, posY, seats: 4, sortOrder: n },
        });
  }

  const catIds: Record<string, number> = {};
  for (const c of menu.categories) {
    const row = await db.category.upsert({ where: { externalId: c.externalId }, update: {}, create: c });
    catIds[c.slug] = row.id;
  }
  for (const { category, ...p } of menu.products) {
    const data = { ...p, categoryId: catIds[category] } as Parameters<typeof db.product.create>[0]["data"];
    await db.product.upsert({ where: { externalId: p.externalId }, update: {}, create: data });
  }

  for (const [key, value] of Object.entries(SETTINGS))
    await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value: value as object } });

  if ((await db.user.count()) === 0) {
    const email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 10) {
      console.warn("No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD (10+ chars) and re-run the seed.");
    } else {
      const salt = crypto.randomBytes(16).toString("hex");
      const passwordHash = `scrypt:${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
      await db.user.create({ data: { email: email.toLowerCase(), name: "Administrator", passwordHash, role: "ADMIN" } });
      console.log(`Admin created: ${email}`);
    }
  }

  console.log(`Seeded: ${await db.category.count()} categories, ${await db.product.count()} products, ${await db.branch.count()} branches, ${await db.restaurantTable.count()} tables.`);
}

main().finally(() => db.$disconnect());
