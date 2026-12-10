import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { notifyStaff, rateLimited } from "@/lib/notify";
import { feedbackSchema, fieldErrors } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(`feedback:${ip}`, 5)) return NextResponse.json({ error: "rateLimited" }, { status: 429 });

  const parsed = feedbackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation", fields: fieldErrors(parsed.error) }, { status: 422 });
  const { website, consent, branchId, ...data } = parsed.data;
  if (website) return NextResponse.json({ ok: true }, { status: 201 });

  try {
    const branch = branchId ? await db.branch.findUnique({ where: { id: branchId }, select: { id: true } }) : null;
    const f = await db.feedback.create({ data: { ...data, consent, branchId: branch?.id ?? null } });
    await notifyStaff(`✉️ Обратная связь #${f.id} (${f.topic})\n${f.name} · ${f.email}${f.phone ? ` · ${f.phone}` : ""}\n${f.message.slice(0, 600)}`);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error("feedback failed", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
