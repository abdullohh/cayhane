import { NextResponse, type NextRequest } from "next/server";
import { notifyStaff, rateLimited } from "@/lib/notify";
import { BookingError, createReservation } from "@/lib/reservations";
import { fieldErrors, reservationSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(`booking:${ip}`, 5)) return NextResponse.json({ error: "rateLimited" }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = reservationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "validation", fields: fieldErrors(parsed.error) }, { status: 422 });
  if (parsed.data.website) return NextResponse.json({ ok: true, code: "CH-000000" }, { status: 201 }); // honeypot: pretend success

  try {
    const r = await createReservation(parsed.data);
    await notifyStaff(
      `🫖 Новая бронь ${r.code}\n${r.branch.nameRu} · ${r.date} ${r.time} · ${r.guests} гост.\n${r.name} ${r.phone}${r.table ? `\nСтол ${r.table.label}` : ""}${r.comment ? `\n«${r.comment}»` : ""}`,
    );
    return NextResponse.json({ ok: true, code: r.code }, { status: 201 });
  } catch (e) {
    if (e instanceof BookingError) {
      const fields = e.code === "pastTime" ? { time: "pastTime" } : e.code === "branch" ? { branchId: "required" } : undefined;
      return NextResponse.json({ error: e.code, fields }, { status: e.status });
    }
    // Serialization failure under concurrent booking of the same table
    if (String((e as { code?: string }).code) === "P2034") return NextResponse.json({ error: "conflict" }, { status: 409 });
    console.error("reservation failed", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
