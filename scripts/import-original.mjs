// One-off importer: turns the public cayhane.uz menu API dump (reference/original/api-dump.json)
// into prisma/data/menu.json and downloads the photos into public/images/menu.
// Cost/profit and tech-card (ingredient) fields from the API are deliberately NOT imported.
// Usage: node scripts/import-original.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ORIGIN = "https://www.cayhane.uz";
const dump = JSON.parse(await fs.readFile("reference/original/api-dump.json", "utf8"))["/api/menu"];

// Order and slugs as shown on cayhane.uz/menu
const CATEGORIES = [
  ["3", "salads", "Salads"],
  ["13", "soups", "Warm Start"],
  ["12", "mains", "Heart of the Dastarkhan"],
  ["1", "grill", "Fast Food from the Mangal"],
  ["2", "desserts", "Sweets"],
  ["4", "hot-drinks", "Hot Drinks"],
  ["5", "cold-drinks", "Cold Drinks"],
  ["7", "ice-cream", "Ice Cream"],
];

// English names written for this rebuild (not on the original site) → products are flagged `unverified`.
const EN = {
  55: "Burger", 66: "Chicken Burger", 68: "Mini Burgers", 67: "Double Burger", 60: "Dürüm",
  49: "French Fries", 56: "Fries & Sausage", 50: "Country-style Fries", 59: "Cheese Fries",
  61: "Kaşarlı Dürüm", 57: "Club Sandwich", 168: "Chicken Dürüm", 53: "Large Hot Dog",
  190: "Cherry Cake", 187: "Raspberry Tiramisu", 186: "Snickers Cake", 26: "Sütlü Baklava",
  25: "Havuç Baklava", 81: "Classic Waffles", 71: "Strawberry Waffles", 80: "Nutella Waffles",
  82: "Oreo Waffles", 70: "Mixed Fruit Waffles", 51: "San Sebastián Classic", 52: "Pistachio San Sebastián",
  83: "Greek Salad", 77: "Smith Set", 109: "Crispy Aubergine", 108: "Caesar Salad",
  20: "Tea in a Bardak Glass", 23: "Turkish Tea, Large Pot", 22: "Turkish Tea, Small Pot",
  24: "Turkish Tea Samovar", 104: "Ginger Tea", 101: "Turkish Coffee", 103: "Fruit Tea",
  102: "Lemon Tea", 96: "Pot of Tea",
  130: "Ayran 0.25", 14: "Beypazarı", 13: "Borjomi 0.33", 7: "Vico Juice", 11: "Hydrolife 0.5 Still",
  106: "Hydrolife 0.5 Sparkling", 8: "Hydrolife 1.0 Still", 33: "Hydrolife 1.0 Sparkling",
  19: "Coca-Cola 0.5", 4: "Coca-Cola 1.0", 15: "Coca-Cola Can", 32: "Mini Juice", 3: "Mojito 0.5",
  48: "Sprite 0.5", 2: "Sprite 1.0", 193: "Sprite Can", 192: "Fanta 0.5", 6: "Fanta 1.0",
  16: "Fanta Can", 9: "Fuse Tea 0.5", 12: "Fuse Tea 1.0", 10: "Fuse Tea Can", 17: "Chortoq 0.25 l",
  117: "Iced Tea", 115: "Mango–Passion Fruit", 116: "Classic Mojito", 157: "Strawberry Mojito",
  29: "Dondurma Havuç", 34: "Banana Ice Cream 125 g", 30: "Sugar-free Ice Cream",
  31: "Strawberry Ice Cream 125 g", 37: "Plombir Ice Cream 125 g", 36: "Pistachio Ice Cream 125 g",
  35: "Chocolate Ice Cream 125 g",
  127: "Alfredo", 123: "Beyti Kebab", 133: "Chef's Plate", 58: "Chicken Plate", 65: "Meat Plate",
  125: "Chicken Wings", 73: "Beef Sausages", 74: "Chicken & Cheese Sausages", 75: "Sausage Mix",
  159: "Chicken with Mushrooms", 128: "Menemen", 160: "Perzola with Home-style Potatoes",
  163: "Tandır Beyti", 158: "Tavuk Sote", 124: "Crispy Wings", 132: "Et Sote",
  79: "Lentil Soup", 122: "Ezogelin Soup",
};
// Uzbek names missing on the original site, written for this rebuild.
const UZ_FILL = { 190: "Olchali tort", 187: "Malinali tiramisu", 193: "Sprite banka", 192: "Fanta 0.5" };
// Russian name clean-ups (typos on the original): kept as-is except obvious missing space.
const RU_FIX = { 109: "Хрустящий баклажан" };

// Descriptions published on the original homepage (RU only).
const DESC_RU = {
  51: "Главная фишка Сан-Себастьяна в Cayhane — его экстремальная нежность. Почти кремовая, полужидкая сердцевина, которая буквально тает, и та самая «опалённая» карамельная корочка.",
  26: "Современная интерпретация классического восточного десерта: традиционная хрусткость и молочная нежность. Вместо тяжёлого сахарного сиропа — молочно-сливочная заливка.",
  29: "Эффектное гастрономическое шоу и баланс температур, текстур и вкусов. «Мороженое в морковке» — баклава особой нарезки, длинным острым «ломтиком-морковкой».",
};
const FEATURED = new Set([51, 26, 29, 24, 133, 163]);

const imgDir = "public/images/menu";
await fs.mkdir(imgDir, { recursive: true });

async function download(src, id) {
  if (!src) return null;
  const url = src.startsWith("http") ? src : ORIGIN + encodeURI(src);
  const ext = (path.extname(new URL(url).pathname) || ".jpg").toLowerCase().replace(".jpeg", ".jpg");
  const file = `${id}${ext}`;
  const target = path.join(imgDir, file);
  try {
    await fs.access(target);
  } catch {
    // curl: Node's fetch can't reach the host from some networks (proxy / revocation checks)
    try { execFileSync("curl", ["--ssl-no-revoke", "-sSfL", "-o", target, url]); }
    catch { console.warn("image failed", id, url); return null; }
  }
  return `/images/menu/${file}`;
}

const out = { categories: [], products: [] };
for (const [i, [extId, slug, nameEn]] of CATEGORIES.entries()) {
  const c = dump.categories.find((c) => c.category_id === extId);
  out.categories.push({ externalId: extId, slug, nameRu: c.category_name.trim(), nameUz: c.category_name_uz.trim(), nameEn, sortOrder: i });
  const products = dump.products.filter((p) => p.category_id === extId && p.visible);
  for (const [j, p] of products.entries()) {
    const id = Number(p.product_id);
    const image = await download(p.photo || p.photo_origin, id);
    out.products.push({
      externalId: p.product_id,
      category: slug,
      nameRu: RU_FIX[id] ?? p.product_name.trim(),
      nameUz: (p.product_name_uz || "").trim() || UZ_FILL[id],
      nameEn: EN[id],
      descriptionRu: DESC_RU[id] ?? null,
      price: p.price,
      image,
      isAvailable: !p.out,
      isFeatured: FEATURED.has(id),
      sortOrder: j,
      unverified: true, // EN names are ours; UZ partially ours
    });
    if (!EN[id]) console.warn("missing EN", id);
  }
}
await fs.mkdir("prisma/data", { recursive: true });
await fs.writeFile("prisma/data/menu.json", JSON.stringify(out, null, 2));
console.log(out.categories.length, "categories,", out.products.length, "products,", out.products.filter((p) => !p.image).length, "without image");
