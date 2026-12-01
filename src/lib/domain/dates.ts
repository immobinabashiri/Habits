import type { DateKey, Weekday } from "@/types/common";

// True only for real calendar dates written as "YYYY-MM-DD" (rejects 2026-02-31).
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

// Today's calendar day in the given IANA time zone. "en-CA" formats as YYYY-MM-DD.
// The calendar day an instant falls on in a given time zone ("YYYY-MM-DD").
export function dateKeyOf(instant: Date, timeZone: string): DateKey {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(instant);
}

// The CALENDAR day, which changes at midnight. For "which day does this habit
// activity belong to", use trackingToday() in lib/domain/day-cycle.ts instead: it
// honours the user's own day start time.
export function todayKey(timeZone: string): DateKey {
  return dateKeyOf(new Date(), timeZone);
}

// The wall-clock day and minute of an instant in an IANA zone (the machine's own
// zone is irrelevant). Daylight saving is handled by Intl: the result is what a clock
// on the user's wall shows.
export function localClock(instant: Date, timeZone: string): { date: DateKey; minutes: number } {
  const values = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: (Number(values.hour) % 24) * 60 + Number(values.minute),
  };
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// "Sat, Oct 24, 2026". Built from the parts of the key and formatted in UTC, so
// the user's own time zone can never shift the day (a DateKey has no time zone).
export function formatDateKey(key: DateKey): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

// 0 = Sunday ... 6 = Saturday, for a calendar day (no time zone involved).
export function weekdayOf(key: DateKey): Weekday {
  return new Date(`${key}T00:00:00Z`).getUTCDay() as Weekday;
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
