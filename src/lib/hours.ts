// Opening-hours and booking-slot logic. Pure functions (no DB) so they run on server and client.
// Restaurant time is Asia/Tashkent (UTC+5, no DST).

export type Hours = { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean };

const TZ_OFFSET_MIN = 5 * 60;
export const SLOT_STEP = 30;
export const LAST_SEATING_BEFORE_CLOSE = 60;
export const TABLE_HOLD_MIN = 120;

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const toHHMM = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Current restaurant-local date (YYYY-MM-DD) and minutes since local midnight. */
export function restaurantNow(now = new Date()) {
  const local = new Date(now.getTime() + TZ_OFFSET_MIN * 60_000);
  return { date: local.toISOString().slice(0, 10), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

/** 0 = Monday … 6 = Sunday for a YYYY-MM-DD date. */
export const weekday = (date: string) => (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;

export const addDays = (date: string, n: number) => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Minutes from the business day's local midnight; times past midnight count as 24h+. */
export function businessMinutes(time: string, opensAt: string) {
  const t = toMin(time);
  return t < toMin(opensAt) ? t + 1440 : t;
}

/** Bookable start times for a business date. Past slots (and the next 30 min) are dropped for today. */
export function slotsFor(hours: Hours[], date: string, now = new Date()): string[] {
  const h = hours.find((x) => x.dayOfWeek === weekday(date));
  if (!h || h.isClosed) return [];
  const open = toMin(h.opensAt);
  let close = toMin(h.closesAt);
  if (close <= open) close += 1440;
  const { date: today, minutes } = restaurantNow(now);
  if (date < today) return [];
  const earliest = date === today ? minutes + SLOT_STEP : -Infinity;
  const out: string[] = [];
  for (let m = open; m <= close - LAST_SEATING_BEFORE_CLOSE; m += SLOT_STEP) if (m >= earliest) out.push(toHHMM(m));
  return out;
}

/** Is the restaurant open right now (handles hours that run past midnight)? */
export function isOpenAt(hours: Hours[], now = new Date()) {
  const { date, minutes } = restaurantNow(now);
  const check = (d: string, m: number) => {
    const h = hours.find((x) => x.dayOfWeek === weekday(d));
    if (!h || h.isClosed) return false;
    const open = toMin(h.opensAt);
    let close = toMin(h.closesAt);
    if (close <= open) close += 1440;
    return m >= open && m < close;
  };
  return check(date, minutes) || check(addDays(date, -1), minutes + 1440);
}

/** "11:00 – 02:00" if every day is the same, else null. */
export function uniformHours(hours: Hours[]) {
  const open = hours.filter((h) => !h.isClosed);
  if (open.length !== 7) return null;
  const first = open[0];
  return open.every((h) => h.opensAt === first.opensAt && h.closesAt === first.closesAt) ? `${first.opensAt} – ${first.closesAt}` : null;
}
