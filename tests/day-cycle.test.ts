// Custom day boundary rules (pure, no database).
// Run from the project root (jiti ships with the dev dependencies):
//   JITI_ALIAS="{\"@\":\"$PWD/src\"}" npx jiti tests/day-cycle.test.ts
import assert from "node:assert/strict";
import {
  DAY_START_OPTIONS,
  dayCycleOf,
  dayStartMinutes,
  floorAfterChange,
  formatDayEnd,
  formatDayStart,
  isValidDayStart,
  trackingDayOf,
  trackingToday,
} from "@/lib/domain/day-cycle";
import { dateKeyOf } from "@/lib/domain/dates";

let passed = 0;
let failed = 0;
function t(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log("ok   -", name);
  } catch (error) {
    failed += 1;
    console.log("FAIL -", name, "\n      ", (error as Error).message.split("\n").slice(0, 6).join("\n       "));
  }
}

// Wall-clock instants in a zone without DST, built from UTC offsets.
const tehran = (local: string) => new Date(`${local}+03:30`); // Asia/Tehran: +03:30 all year
const utc = (local: string) => new Date(`${local}Z`);
const cycle = (timezone: string, dayStart: string, floor: string | null = null) => ({ timezone, dayStart, floor });

// 2026-11-30 is a Monday.
t("A: 00:00 behaves exactly like the calendar day", () => {
  const instants = ["2026-11-30T00:00:00", "2026-11-30T03:59:00", "2026-11-30T12:00:00", "2026-11-30T23:59:00", "2026-12-01T00:00:00"];
  for (const local of instants) {
    for (const zone of ["UTC", "Asia/Tehran", "America/New_York", "Pacific/Kiritimati"]) {
      const instant = utc(local);
      assert.equal(trackingDayOf(instant, zone, "00:00"), dateKeyOf(instant, zone), `${local} in ${zone}`);
    }
  }
});

t("B: 04:00 start (the brief's Monday/Tuesday table)", () => {
  const day = (local: string) => trackingDayOf(tehran(local), "Asia/Tehran", "04:00");
  assert.equal(day("2026-11-30T03:59:00"), "2026-11-29"); // Mon 03:59 -> Sunday
  assert.equal(day("2026-11-30T04:00:00"), "2026-11-30"); // Mon 04:00 -> Monday
  assert.equal(day("2026-11-30T23:59:00"), "2026-11-30"); // Mon 23:59 -> Monday
  assert.equal(day("2026-12-01T00:00:00"), "2026-11-30"); // Tue 00:00 -> Monday
  assert.equal(day("2026-12-01T01:00:00"), "2026-11-30"); // Tue 01:00 -> Monday
  assert.equal(day("2026-12-01T03:59:00"), "2026-11-30"); // Tue 03:59 -> Monday
  assert.equal(day("2026-12-01T04:00:00"), "2026-12-01"); // Tue 04:00 -> Tuesday
});

t("C: 06:00 start", () => {
  const day = (local: string) => trackingDayOf(tehran(local), "Asia/Tehran", "06:00");
  assert.equal(day("2026-12-01T05:59:00"), "2026-11-30");
  assert.equal(day("2026-12-01T06:00:00"), "2026-12-01");
});

t("Odd minutes and the latest allowed start (11:59)", () => {
  assert.equal(trackingDayOf(utc("2026-12-01T04:29:00"), "UTC", "04:30"), "2026-11-30");
  assert.equal(trackingDayOf(utc("2026-12-01T04:30:00"), "UTC", "04:30"), "2026-12-01");
  assert.equal(trackingDayOf(utc("2026-12-01T11:58:00"), "UTC", "11:59"), "2026-11-30");
  assert.equal(trackingDayOf(utc("2026-12-01T11:59:00"), "UTC", "11:59"), "2026-12-01");
});

t("E: two users at the same instant are independent", () => {
  const instant = tehran("2026-12-01T05:00:00");
  assert.equal(trackingToday(cycle("Asia/Tehran", "04:00"), instant), "2026-12-01"); // user A
  assert.equal(trackingToday(cycle("Asia/Tehran", "06:00"), instant), "2026-11-30"); // user B
  // Same start time, other zone: it is 01:30 in UTC, so still Monday there.
  assert.equal(trackingToday(cycle("UTC", "04:00"), instant), "2026-11-30");
});

t("F: daylight saving (America/New_York) never shifts the day boundary", () => {
  // Spring forward 2026-03-08: 02:00 EST jumps to 03:00 EDT.
  const ny = "America/New_York";
  assert.equal(trackingDayOf(new Date("2026-03-08T01:59:00-05:00"), ny, "04:00"), "2026-03-07");
  assert.equal(trackingDayOf(new Date("2026-03-08T03:30:00-04:00"), ny, "04:00"), "2026-03-07");
  assert.equal(trackingDayOf(new Date("2026-03-08T03:59:00-04:00"), ny, "04:00"), "2026-03-07");
  assert.equal(trackingDayOf(new Date("2026-03-08T04:00:00-04:00"), ny, "04:00"), "2026-03-08");
  // A start inside the skipped hour (02:30): the day begins at 03:00, the first real minute after it.
  assert.equal(trackingDayOf(new Date("2026-03-08T01:59:00-05:00"), ny, "02:30"), "2026-03-07");
  assert.equal(trackingDayOf(new Date("2026-03-08T03:00:00-04:00"), ny, "02:30"), "2026-03-08");
  // Fall back 2026-11-01: 01:00-01:59 happens twice; both belong to the previous day with a 04:00 start.
  assert.equal(trackingDayOf(new Date("2026-11-01T01:30:00-04:00"), ny, "04:00"), "2026-10-31");
  assert.equal(trackingDayOf(new Date("2026-11-01T01:30:00-05:00"), ny, "04:00"), "2026-10-31");
  assert.equal(trackingDayOf(new Date("2026-11-01T04:00:00-05:00"), ny, "04:00"), "2026-11-01");
  // Every hour across both transition weeks: the day changes exactly once per day.
  for (const start of ["2026-03-05T12:00:00Z", "2026-10-29T12:00:00Z"]) {
    const seen: string[] = [];
    for (let h = 0; h < 24 * 7; h += 1) {
      const key = trackingDayOf(new Date(Date.parse(start) + h * 3_600_000), ny, "04:00");
      if (seen.at(-1) !== key) seen.push(key);
    }
    assert.equal(seen.length, new Set(seen).size, "no day appears twice");
    assert.ok(seen.length === 7 || seen.length === 8, `${seen.length} distinct days in a week`);
  }
});

t("D: changing the start time never moves today backwards (floor)", () => {
  const at0100 = tehran("2026-12-01T01:00:00"); // Tue 01:00, calendar day is Tuesday
  const before = cycle("Asia/Tehran", "00:00");
  assert.equal(trackingToday(before, at0100), "2026-12-01");
  const floor = floorAfterChange(before, "04:00", at0100);
  assert.equal(floor, "2026-12-01", "would go back to Monday, so Tuesday is kept");
  const after = cycle("Asia/Tehran", "04:00", floor);
  assert.equal(trackingToday(after, at0100), "2026-12-01");
  assert.equal(trackingToday(after, tehran("2026-12-01T03:59:00")), "2026-12-01");
  assert.equal(trackingToday(after, tehran("2026-12-01T04:00:00")), "2026-12-01");
  assert.equal(trackingToday(after, tehran("2026-12-02T01:00:00")), "2026-12-01", "next night, new rule applies");
  assert.equal(trackingToday(after, tehran("2026-12-02T04:00:00")), "2026-12-02");
  // Changing during the day (14:00) needs no floor.
  assert.equal(floorAfterChange(before, "04:00", tehran("2026-12-01T14:00:00")), null);
  // Moving earlier (04:00 -> 00:00) at 01:00 jumps today forward; no floor.
  assert.equal(floorAfterChange(cycle("Asia/Tehran", "04:00"), "00:00", at0100), null);
  assert.equal(trackingToday(cycle("Asia/Tehran", "00:00"), at0100), "2026-12-01");
  // An existing floor is respected when changing again.
  assert.equal(floorAfterChange(after, "06:00", tehran("2026-12-01T05:00:00")), "2026-12-01");
});

t("Missing or invalid stored values fall back to midnight / UTC safely", () => {
  assert.deepEqual(dayCycleOf(undefined), { timezone: "UTC", dayStart: "00:00", floor: null });
  assert.deepEqual(dayCycleOf({ timezone: "Asia/Tehran" }), { timezone: "Asia/Tehran", dayStart: "00:00", floor: null });
  assert.deepEqual(dayCycleOf({ timezone: "Mars/Base", dayStart: "25:00", dayStartFloor: "2026-02-31" }), {
    timezone: "UTC",
    dayStart: "00:00",
    floor: null,
  });
  assert.equal(dayCycleOf({ dayStart: "04:00", dayStartFloor: "2026-12-01" }).floor, "2026-12-01");
});

t("Validation: HH:MM from 00:00 to 11:59 only", () => {
  for (const ok of ["00:00", "04:00", "06:30", "11:59"]) assert.equal(isValidDayStart(ok), true, ok);
  for (const bad of ["12:00", "23:00", "4:00", "04:0", "24:00", "", null, 240]) assert.equal(isValidDayStart(bad), false, String(bad));
  assert.equal(dayStartMinutes("04:30"), 270);
  assert.equal(dayStartMinutes("nope"), 0);
});

t("Display: start and end labels; 48 options in 15-minute steps", () => {
  assert.equal(formatDayStart("00:00"), "12:00 AM");
  assert.equal(formatDayEnd("00:00"), "11:59 PM");
  assert.equal(formatDayStart("04:00"), "4:00 AM");
  assert.equal(formatDayEnd("04:00"), "3:59 AM");
  assert.equal(DAY_START_OPTIONS.length, 48);
  assert.equal(DAY_START_OPTIONS[0], "00:00");
  assert.equal(DAY_START_OPTIONS.at(-1), "11:45");
  assert.ok(DAY_START_OPTIONS.every(isValidDayStart));
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
