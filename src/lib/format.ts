/** 50000 → "50 000" (thin non-breaking spaces, as printed menus do). */
export const formatPrice = (sum: number) => Math.round(sum).toLocaleString("ru-RU").replace(/\s/g, " ");

/** Digits only → "+998 90 123-45-67" while typing. */
export function formatPhone(input: string) {
  let d = input.replace(/\D/g, "");
  if (!d.startsWith("998")) d = "998" + d.replace(/^998/, "");
  d = d.slice(0, 12);
  const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)];
  let out = "+" + p[0];
  if (p[1]) out += " " + p[1];
  if (p[2]) out += " " + p[2];
  if (p[3]) out += "-" + p[3];
  if (p[4]) out += "-" + p[4];
  return out;
}

export const normalizePhone = (s: string) => "+" + s.replace(/\D/g, "");

// Display-word sizing. Marcellus/Forum capitals average ~0.8em (wide Cyrillic Ж/Щ/Ю included).
const EM_PER_CHAR = 0.82;

/** Font size that fits a one-line display word into the phone/tablet container, capped at `max` vw. */
export const fitVw = (text: string, max: number) =>
  `min(${max}vw, calc((100vw - 2 * var(--gutter)) / ${(Math.max(text.length, 1) * EM_PER_CHAR).toFixed(2)}))`;

export const longest = (s: string) => s.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), "");

/** Like fitVw, but fits the word into `cols` of the 12-column desktop grid (container-capped). */
export const fitCols = (text: string, cols: number, maxPx: number) =>
  `min(${maxPx}px, calc(min(100vw - 2 * var(--gutter), var(--container-max)) * ${(cols / 12).toFixed(4)} / ${(Math.max(text.length, 1) * EM_PER_CHAR).toFixed(2)}))`;
