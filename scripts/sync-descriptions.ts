// One-off: copy descriptions from prisma/data/menu.json into an already-seeded DB (seed never overwrites).
import "dotenv/config";
import fs from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const menu = JSON.parse(fs.readFileSync("prisma/data/menu.json", "utf8"));
for (const p of menu.products.filter((p: { descriptionEn?: string }) => p.descriptionEn))
  await db.product.updateMany({ where: { externalId: p.externalId, descriptionEn: null }, data: { descriptionEn: p.descriptionEn, descriptionUz: p.descriptionUz } });
console.log("ok");
await db.$disconnect();
