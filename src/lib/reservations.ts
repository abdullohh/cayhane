import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { businessMinutes, slotsFor, TABLE_HOLD_MIN } from "./hours";
import type { z } from "zod";
import type { reservationSchema } from "./validation";

export class BookingError extends Error {
  constructor(public code: "branch" | "pastTime" | "table" | "seats" | "conflict", public status: number) {
    super(code);
  }
}

const ACTIVE = ["PENDING", "CONFIRMED"] as const;

/** Table ids already held around `time` on `date` (±2h, pending or confirmed). */
export async function busyTables(branchId: number, date: string, time: string, opensAt: string) {
  const rows = await db.reservation.findMany({
    where: { branchId, date, tableId: { not: null }, status: { in: [...ACTIVE] } },
    select: { tableId: true, time: true },
  });
  const t = businessMinutes(time, opensAt);
  return rows.filter((r) => Math.abs(businessMinutes(r.time, opensAt) - t) < TABLE_HOLD_MIN).map((r) => r.tableId!);
}

const code = () => "CH-" + crypto.randomBytes(4).toString("base64url").replace(/[-_]/g, "X").slice(0, 6).toUpperCase();

export async function createReservation(input: z.infer<typeof reservationSchema>) {
  const branch = await db.branch.findFirst({ where: { id: input.branchId, isActive: true }, include: { openingHours: true } });
  if (!branch) throw new BookingError("branch", 422);
  if (!slotsFor(branch.openingHours, input.date).includes(input.time)) throw new BookingError("pastTime", 422);
  const opensAt = branch.openingHours.find((h) => !h.isClosed)?.opensAt ?? "00:00";

  // Serializable: two guests racing for the same table can't both win.
  return db.$transaction(
    async (tx) => {
      if (input.tableId) {
        const table = await tx.restaurantTable.findFirst({ where: { id: input.tableId, branchId: branch.id, isActive: true } });
        if (!table) throw new BookingError("table", 422);
        if (table.seats < input.guests) throw new BookingError("seats", 422);
        const same = await tx.reservation.findMany({ where: { tableId: table.id, date: input.date, status: { in: [...ACTIVE] } }, select: { time: true } });
        const t = businessMinutes(input.time, opensAt);
        if (same.some((r) => Math.abs(businessMinutes(r.time, opensAt) - t) < TABLE_HOLD_MIN)) throw new BookingError("conflict", 409);
      }
      return tx.reservation.create({
        data: {
          code: code(),
          branchId: branch.id,
          tableId: input.tableId ?? null,
          date: input.date,
          time: input.time,
          guests: input.guests,
          name: input.name,
          phone: input.phone,
          email: input.email ?? null,
          comment: input.comment || null,
          consent: true,
          locale: input.locale,
        },
        include: { branch: true, table: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
