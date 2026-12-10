import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { busyTables } from "@/lib/reservations";

/** GET ?branchId=1&date=2026-12-12&time=19:30 → { busy: [tableId…] }. Exposes table ids only, never guest data. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const branchId = Number(q.get("branchId")), date = q.get("date") ?? "", time = q.get("time") ?? "";
  if (!branchId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return NextResponse.json({ error: "validation" }, { status: 422 });
  const hours = await db.openingHours.findFirst({ where: { branchId, isClosed: false }, select: { opensAt: true } });
  if (!hours) return NextResponse.json({ busy: [] });
  return NextResponse.json({ busy: await busyTables(branchId, date, time, hours.opensAt) }, { headers: { "Cache-Control": "no-store" } });
}
