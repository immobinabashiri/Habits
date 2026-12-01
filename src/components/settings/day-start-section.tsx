"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { primaryButton, SaveStatus, SettingsCard } from "@/components/settings/settings-card";
import { toApiError } from "@/lib/api/client";
import { saveDayStartRequest } from "@/lib/api/settings-client";
import { DAY_START_OPTIONS, dayStartMinutes, formatDayEnd, formatDayStart } from "@/lib/domain/day-cycle";
import { DEFAULT_DAY_START } from "@/lib/domain/defaults";

function optionLabel(value: string): string {
  if (value === DEFAULT_DAY_START) return `${formatDayStart(value)} (midnight, default)`;
  return formatDayStart(value);
}

// Custom day boundary: when this user's tracking day begins.
export function DayStartSection({ dayStart }: { dayStart: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(dayStart);
  const [value, setValue] = useState(dayStart);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // A stored value outside the 15-minute steps (set through the API) stays selectable.
  const options = DAY_START_OPTIONS.includes(saved) ? DAY_START_OPTIONS : [...DAY_START_OPTIONS, saved].sort();
  const midnight = dayStartMinutes(value) === 0;
  const earlier = dayStartMinutes(value) < dayStartMinutes(saved);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const stored = await saveDayStartRequest({ dayStart: value });
      setSaved(stored);
      setValue(stored);
      setMessage(`Saved. Your day now starts at ${formatDayStart(stored)}.`);
      router.refresh();
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.code === "UNAUTHENTICATED") {
        router.push("/login");
        return;
      }
      setError(apiError.fields.dayStart ?? apiError.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <SettingsCard
      id="day-start"
      title="Day Start Time"
      description="Choose when your tracking day starts. Your habits, daily progress, and streaks will follow your personalized schedule."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="day-start-select" className="text-sm font-medium">
            My day starts at
          </label>
          <select
            id="day-start-select"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setMessage(null);
              setError(null);
            }}
            disabled={pending}
            aria-describedby="day-start-summary day-start-help"
            className="field block min-h-11 w-full"
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {optionLabel(option)}
              </option>
            ))}
          </select>
        </div>

        <p id="day-start-summary" className="rounded-md border border-border bg-muted/50 px-3 py-2.5 text-sm">
          Your day runs from <strong>{formatDayStart(value)}</strong> to{" "}
          <strong>{formatDayEnd(value)}</strong>
          {midnight ? "." : " the next morning."}
          {midnight
            ? " This is the usual calendar day."
            : ` Anything you complete before ${formatDayStart(value)} counts for the day before, so late nights don't break your streak.`}
        </p>

        <div id="day-start-help" className="space-y-1 text-xs text-muted-foreground">
          <p>Habits you already completed keep their days, and your streak history stays as it is.</p>
          <p>Uses your time zone above, so it follows you if you move.</p>
          {value !== saved && earlier ? (
            <p className="text-foreground">
              An earlier start can end today sooner. Habits still open when the new day begins count as missed.
            </p>
          ) : null}
          {value !== saved && !earlier ? (
            <p>If it is already past midnight, today stays as it is until {formatDayStart(value)}, then your new schedule begins.</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending || value === saved} aria-busy={pending} className={primaryButton}>
            {pending ? "Saving…" : "Save day start"}
          </button>
          <SaveStatus error={error} saved={message} />
        </div>
      </form>
    </SettingsCard>
  );
}
