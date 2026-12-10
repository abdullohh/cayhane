"use server";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { clearSession, requireAdmin, setSession, verifyPassword } from "@/lib/auth";
import { rateLimited } from "@/lib/notify";

export type ActionState = { ok?: string; error?: string } | null;

const str = (max = 200) => z.string().trim().max(max);
const opt = (max = 2000) => z.preprocess((v) => (v === "" || v == null ? null : v), z.string().trim().max(max).nullable());
const bool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const int = z.coerce.number().int();
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
const form = (fd: FormData) => Object.fromEntries(fd);
const fail = (e: unknown): ActionState => ({ error: e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : "Не удалось сохранить" });
const refresh = () => { revalidatePath("/", "layout"); };

/* ---------- Auth ---------- */
export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(`login:${ip}`, 8, 10 * 60_000)) return { error: "Слишком много попыток. Подождите 10 минут." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  // Same message and similar timing for unknown e-mail and wrong password
  const ok = await verifyPassword(password, user?.passwordHash ?? "scrypt:00:00");
  if (!user || !ok) return { error: "Неверный e-mail или пароль" };
  await setSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await clearSession();
  redirect("/admin/login");
}

/* ---------- Reservations ---------- */
const STATUS = z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"]);
export async function setReservationStatus(fd: FormData) {
  await requireAdmin();
  const { id, status } = z.object({ id: int, status: STATUS }).parse(form(fd));
  await db.reservation.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

/* ---------- Feedback ---------- */
export async function setFeedbackStatus(fd: FormData) {
  await requireAdmin();
  const { id, status } = z.object({ id: int, status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]) }).parse(form(fd));
  await db.feedback.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

/* ---------- Media ---------- */
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/avif": ".avif" };
const MAX_UPLOAD = 5 * 1024 * 1024;
const uploadDir = async () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./.data/uploads");

async function saveImage(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error("Формат изображения: JPEG, PNG, WebP или AVIF");
  if (file.size > MAX_UPLOAD) throw new Error("Изображение больше 5 МБ");
  const buf = Buffer.from(await file.arrayBuffer());
  // Check magic bytes too: the browser-supplied type is not trusted
  const sig = buf.subarray(0, 12).toString("hex");
  const real = sig.startsWith("ffd8ff") || sig.startsWith("89504e47") || (sig.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP") || buf.subarray(4, 12).toString().startsWith("ftypavi");
  if (!real) throw new Error("Файл не похож на изображение");
  const name = `${crypto.randomUUID()}${ext}`;
  const dir = await uploadDir();
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ dir, name), buf);
  return `/api/media/${name}`;
}

/* ---------- Products ---------- */
const productSchema = z.object({
  categoryId: int.positive(),
  nameRu: str().min(1, "обязательно"),
  nameUz: str(),
  nameEn: str(),
  descriptionRu: opt(),
  descriptionUz: opt(),
  descriptionEn: opt(),
  price: z.coerce.number().int().min(0).max(100_000_000),
  isAvailable: bool,
  isFeatured: bool,
  unverified: bool,
});

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = Number(fd.get("id")) || null;
    const data = productSchema.parse(form(fd));
    const image = await saveImage(fd.get("image"));
    const values = { ...data, nameUz: data.nameUz || data.nameRu, nameEn: data.nameEn || data.nameRu, ...(image ? { image } : {}), ...(fd.get("removeImage") === "on" ? { image: null } : {}) };
    if (id) {
      await db.product.update({ where: { id }, data: values });
    } else {
      const last = await db.product.aggregate({ where: { categoryId: data.categoryId }, _max: { sortOrder: true } });
      const p = await db.product.create({ data: { ...values, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
      refresh();
      redirect(`/admin/products/${p.id}?created=1`);
    }
    refresh();
    return { ok: "Сохранено" };
  } catch (e) {
    if (isRedirect(e)) throw e;
    return e instanceof Error && !(e instanceof z.ZodError) && e.message ? { error: e.message } : fail(e);
  }
}

export async function quickProduct(fd: FormData) {
  await requireAdmin();
  const { id, price, isAvailable } = z.object({ id: int, price: z.coerce.number().int().min(0).max(100_000_000), isAvailable: bool }).parse(form(fd));
  await db.product.update({ where: { id }, data: { price, isAvailable } });
  refresh();
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  await db.product.delete({ where: { id: z.coerce.number().int().parse(fd.get("id")) } });
  refresh();
  redirect("/admin/products");
}

/** Swap sort order with the neighbour (products within a category, or categories). */
export async function move(fd: FormData) {
  await requireAdmin();
  const { kind, id, dir } = z.object({ kind: z.enum(["product", "category"]), id: int, dir: z.enum(["up", "down"]) }).parse(form(fd));
  if (kind === "product") {
    const p = await db.product.findUniqueOrThrow({ where: { id } });
    const list = await db.product.findMany({ where: { categoryId: p.categoryId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
    await reorder(list, id, dir, (x, sortOrder) => db.product.update({ where: { id: x.id }, data: { sortOrder } }));
  } else {
    const list = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
    await reorder(list, id, dir, (x, sortOrder) => db.category.update({ where: { id: x.id }, data: { sortOrder } }));
  }
  refresh();
}

async function reorder<T extends { id: number }>(list: T[], id: number, dir: "up" | "down", write: (x: T, i: number) => Promise<unknown>) {
  const i = list.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await db.$transaction(async () => { for (const [k, x] of list.entries()) await write(x, k); });
}

/* ---------- Categories ---------- */
const categorySchema = z.object({ nameRu: str(80).min(1), nameUz: str(80), nameEn: str(80), isVisible: bool });
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `cat-${Date.now()}`;

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = Number(fd.get("id")) || null;
    const d = categorySchema.parse(form(fd));
    const data = { ...d, nameUz: d.nameUz || d.nameRu, nameEn: d.nameEn || d.nameRu };
    if (id) await db.category.update({ where: { id }, data });
    else {
      const max = await db.category.aggregate({ _max: { sortOrder: true } });
      let slug = slugify(data.nameEn);
      if (await db.category.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
      await db.category.create({ data: { ...data, slug, sortOrder: (max._max.sortOrder ?? -1) + 1 } });
    }
    refresh();
    return { ok: "Сохранено" };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const n = await db.product.count({ where: { categoryId: id } });
  if (n) return { error: `В категории ${n} блюд — сначала перенесите или удалите их` };
  await db.category.delete({ where: { id } });
  refresh();
  return { ok: "Удалено" };
}

/* ---------- Branches & hours ---------- */
const branchSchema = z.object({
  nameRu: str(80).min(1), nameUz: str(80).min(1), nameEn: str(80).min(1),
  addressRu: str(300).min(1), addressUz: str(300).min(1), addressEn: str(300).min(1),
  phone: z.string().transform((s) => "+" + s.replace(/\D/g, "")).refine((s) => /^\+998\d{9}$/.test(s), "формат +998XXXXXXXXX"),
  lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180),
  isActive: bool,
});

export async function saveBranch(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = z.coerce.number().int().parse(fd.get("id"));
    const data = branchSchema.parse(form(fd));
    const hours = Array.from({ length: 7 }, (_, d) => ({
      dayOfWeek: d,
      opensAt: hhmm.parse(fd.get(`opens_${d}`)),
      closesAt: hhmm.parse(fd.get(`closes_${d}`)),
      isClosed: fd.get(`closed_${d}`) === "on",
    }));
    await db.$transaction([
      db.branch.update({ where: { id }, data }),
      ...hours.map((h) => db.openingHours.upsert({ where: { branchId_dayOfWeek: { branchId: id, dayOfWeek: h.dayOfWeek } }, update: h, create: { ...h, branchId: id } })),
    ]);
    refresh();
    return { ok: "Сохранено" };
  } catch (e) {
    return fail(e);
  }
}

export async function createBranch(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const data = branchSchema.parse(form(fd));
    const max = await db.branch.aggregate({ _max: { sortOrder: true } });
    let slug = slugify(data.nameEn);
    if (await db.branch.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.branch.create({
      data: { ...data, slug, sortOrder: (max._max.sortOrder ?? -1) + 1, openingHours: { create: Array.from({ length: 7 }, (_, d) => ({ dayOfWeek: d, opensAt: "11:00", closesAt: "23:00" })) } },
    });
    refresh();
    return { ok: "Филиал добавлен" };
  } catch (e) {
    return fail(e);
  }
}

/* ---------- Tables ---------- */
const tableSchema = z.object({
  branchId: int.positive(), label: str(10).min(1), zone: opt(40), seats: z.coerce.number().int().min(1).max(40),
  posX: z.coerce.number().min(0).max(100), posY: z.coerce.number().min(0).max(100), isActive: bool,
});

export async function saveTable(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const id = Number(fd.get("id")) || null;
    const data = tableSchema.parse(form(fd));
    if (id) await db.restaurantTable.update({ where: { id }, data });
    else await db.restaurantTable.create({ data: { ...data, sortOrder: await db.restaurantTable.count({ where: { branchId: data.branchId } }) } });
    refresh();
    return { ok: "Сохранено" };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: "Стол с таким номером уже есть в этом филиале" };
    return fail(e);
  }
}

export async function deleteTable(fd: FormData) {
  await requireAdmin();
  await db.restaurantTable.delete({ where: { id: z.coerce.number().int().parse(fd.get("id")) } });
  refresh();
}

/* ---------- Site settings ---------- */
export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const v = z.object({
      phone: z.string().transform((s) => "+" + s.replace(/\D/g, "")).refine((s) => /^\+998\d{9}$/.test(s), "телефон: +998XXXXXXXXX"),
      telegramBot: z.string().url().startsWith("https://t.me/", "ссылка вида https://t.me/…"),
      instagram: z.string().url().startsWith("https://", "https-ссылка"),
      heroTitle_ru: str(40), heroTitle_uz: str(40), heroTitle_en: str(40),
      heroLine_ru: str(160), heroLine_uz: str(160), heroLine_en: str(160),
      promoEnabled: bool,
      promoCount: z.coerce.number().int().min(1).max(12),
    }).parse(form(fd));
    const values: Record<string, unknown> = {
      phone: v.phone, telegramBot: v.telegramBot, instagram: v.instagram,
      heroTitle: { ru: v.heroTitle_ru, uz: v.heroTitle_uz, en: v.heroTitle_en },
      heroLine: { ru: v.heroLine_ru, uz: v.heroLine_uz, en: v.heroLine_en },
      promo: { enabled: v.promoEnabled, count: v.promoCount, categories: fd.getAll("promoCategories").map(String).slice(0, 20) },
    };
    await db.$transaction(Object.entries(values).map(([key, value]) => db.siteSetting.upsert({ where: { key }, update: { value: value as object }, create: { key, value: value as object } })));
    refresh();
    return { ok: "Сохранено" };
  } catch (e) {
    return fail(e);
  }
}

const isRedirect = (e: unknown) => typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
