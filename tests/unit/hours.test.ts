import { test } from "node:test";
import assert from "node:assert/strict";
import { slotsFor, isOpenAt, businessMinutes, restaurantNow, type Hours } from "../../src/lib/hours";

const late: Hours[] = Array.from({ length: 7 }, (_, d) => ({ dayOfWeek: d, opensAt: "11:00", closesAt: "02:00", isClosed: false }));
const at = (iso: string) => new Date(iso); // UTC; Tashkent = UTC+5

test("slots run past midnight and stop an hour before close", () => {
  const s = slotsFor(late, "2030-01-07", at("2030-01-01T00:00:00Z"));
  assert.equal(s[0], "11:00");
  assert.equal(s.at(-1), "01:00");
  assert.equal(s.length, ((25 - 11) * 60) / 30 + 1);
});

test("today drops past slots (plus 30 min lead)", () => {
  // 15:10 in Tashkent
  const s = slotsFor(late, "2030-01-07", at("2030-01-07T10:10:00Z"));
  assert.equal(s[0], "16:00");
});

test("past dates have no slots", () => {
  assert.deepEqual(slotsFor(late, "2030-01-06", at("2030-01-07T10:00:00Z")), []);
});

test("open after midnight counts the previous business day", () => {
  assert.equal(isOpenAt(late, at("2030-01-07T20:30:00Z")), true); // 01:30 local
  assert.equal(isOpenAt(late, at("2030-01-07T21:30:00Z")), false); // 02:30 local
  assert.equal(isOpenAt(late, at("2030-01-07T05:59:00Z")), false); // 10:59 local
});

test("business minutes order 00:30 after 23:00", () => {
  assert.ok(businessMinutes("00:30", "11:00") > businessMinutes("23:00", "11:00"));
});

test("restaurant date rolls over at local midnight", () => {
  assert.equal(restaurantNow(at("2030-01-07T19:30:00Z")).date, "2030-01-08");
});
