import { addDays, isValidDateKey, isValidTimeZone, localClock } from "@/lib/domain/dates";
import { DAY_START_LIMIT_MINUTES, DAY_START_STEP_MINUTES, DEFAULT_DAY_START, DEFAULT_TIMEZONE } from "@/lib/domain/defaults";
import type { DateKey } from "@/types/common";

// The user's personal tracking day ("custom day boundary"). Pure, so the server and
// the browser always agree. Every "which day is it for my habits?" question goes
// through trackingToday() or trackingDayOf(); nothing else may assume midnight.
//
// A tracking day is named after the calendar date on which it STARTS. With a 04:00
// start, Tuesday 01:00 still belongs to Monday, and Tuesday 04:00 begins Tuesday.
//
// It is computed from the wall clock in the user's zone, never by subtracting hours
// from an instant, so daylight-saving changes cannot shift it: whatever the clock on
// the wall says decides the day. (On a spring-forward night where the start time
// itself does not exist, the new day simply begins at the first minute after it.)

const PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export interface DayCycle {
  timezone: string;
  dayStart: string; // "HH:MM", 00:00 to 11:59
  // Set when a change of the start time would have moved "today" back to a day that
  // had already ended. "Today" never goes below it, so changing the setting cannot
  // reopen yesterday (and pay its rewards again). It expires on its own as days pass.
  floor: DateKey | null;
}

export function isValidDayStart(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = PATTERN.exec(value);
  return match !== null && Number(match[1]) * 60 + Number(match[2]) < DAY_START_LIMIT_MINUTES;
}

// Minutes after midnight. Anything missing or invalid falls back to midnight.
export function dayStartMinutes(dayStart: unknown): number {
  if (!isValidDayStart(dayStart)) return 0;
  const [hours, minutes] = dayStart.split(":").map(Number);
  return hours * 60 + minutes;
}

// Builds the cycle from stored settings, tolerating old accounts (no fields yet) and
// bad values: those behave exactly like the old midnight boundary.
export function dayCycleOf(
  settings: { timezone?: unknown; dayStart?: unknown; dayStartFloor?: unknown } | null | undefined,
): DayCycle {
  const timezone =
    typeof settings?.timezone === "string" && isValidTimeZone(settings.timezone) ? settings.timezone : DEFAULT_TIMEZONE;
  const dayStart = isValidDayStart(settings?.dayStart) ? settings.dayStart : DEFAULT_DAY_START;
  const floor =
    typeof settings?.dayStartFloor === "string" && isValidDateKey(settings.dayStartFloor) ? settings.dayStartFloor : null;
  return { timezone, dayStart, floor };
}

// The tracking day an instant belongs to (no floor). Use for history: ledger entries,
// timestamps.
export function trackingDayOf(instant: Date, timezone: string, dayStart: string): DateKey {
  const { date, minutes } = localClock(instant, timezone);
  return minutes < dayStartMinutes(dayStart) ? addDays(date, -1) : date;
}

// "Today" for habits, progress and streaks.
export function trackingToday(cycle: DayCycle, instant: Date = new Date()): DateKey {
  const day = trackingDayOf(instant, cycle.timezone, cycle.dayStart);
  return cycle.floor !== null && cycle.floor > day ? cycle.floor : day;
}

// The floor to store when the start time changes at `instant`. If the new start would
// make "today" an earlier day than it is now, today stays where it is until the new
// boundary catches up (at most half a day). Otherwise no floor is needed.
export function floorAfterChange(current: DayCycle, nextDayStart: string, instant: Date = new Date()): DateKey | null {
  const now = trackingToday(current, instant);
  const next = trackingDayOf(instant, current.timezone, nextDayStart);
  return next < now ? now : null;
}

// ---- Display (no time zone involved: these are wall-clock times) ----

function clock(totalMinutes: number): string {
  const minutes = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const suffix = hours < 12 ? "AM" : "PM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${String(rest).padStart(2, "0")} ${suffix}`;
}

// "12:00 AM", "4:00 AM".
export function formatDayStart(dayStart: string): string {
  return clock(dayStartMinutes(dayStart));
}

// The last minute of a tracking day: "11:59 PM" for midnight, "3:59 AM" for 04:00.
export function formatDayEnd(dayStart: string): string {
  return clock(dayStartMinutes(dayStart) - 1);
}

// The choices offered in Settings: every 15 minutes from midnight to 11:45 AM.
export const DAY_START_OPTIONS: readonly string[] = Array.from(
  { length: DAY_START_LIMIT_MINUTES / DAY_START_STEP_MINUTES },
  (_, index) => {
    const total = index * DAY_START_STEP_MINUTES;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  },
);
