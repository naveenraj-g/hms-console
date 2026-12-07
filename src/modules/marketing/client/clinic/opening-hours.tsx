"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { OPENING_HOURS, WEEK } from "../../entities/clinic";

/** "<day 0-6>:<open|closed>" in the clinic's own time zone, whatever the visitor's device is set to. */
function readNow(): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: OPENING_HOURS.timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(part("weekday"));
  const minutes = Number(part("hour")) * 60 + Number(part("minute"));
  const open = (OPENING_HOURS.openDays as readonly number[]).includes(day) && minutes >= OPENING_HOURS.open && minutes < OPENING_HOURS.close;
  return `${day}:${open ? "open" : "closed"}`;
}

function everyHalfMinute(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
}

/**
 * The week's hours with today marked and whether the clinic is open right now. The prerendered page shows the plain week; the
 * live part appears in the browser (the server must not read the clock while prerendering).
 */
export function OpeningHours({ labels }: { labels: { title: string; openNow: string; closedNow: string; hours: string; closed: string; today: string; note: string; days: Record<(typeof WEEK)[number], string> } }) {
  const now = useSyncExternalStore(everyHalfMinute, readNow, () => null);
  const [today, state] = now ? now.split(":") : [null, null];

  return (
    <div className="rounded-3xl border border-(--dg-line) bg-(--dg-surface) p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="clinic-display text-xl font-semibold">{labels.title}</h2>
        <p role="status" className={cn("flex min-h-7 items-center gap-2 text-sm font-medium", state === "open" ? "text-(--dg-primary)" : "text-(--dg-muted)")}>
          {state ? (
            <>
              <span aria-hidden="true" className={cn("size-2.5 rounded-full", state === "open" ? "bg-(--dg-primary)" : "bg-(--dg-muted)")} />
              {state === "open" ? labels.openNow : labels.closedNow}
            </>
          ) : null}
        </p>
      </div>
      <dl className="mt-5">
        {WEEK.map((day, index) => {
          const number = (index + 1) % 7; // WEEK starts on Monday; Date days start on Sunday
          const isToday = today !== null && Number(today) === number;
          const isOpenDay = (OPENING_HOURS.openDays as readonly number[]).includes(number);
          return (
            <div key={day} className={cn("-mx-3 flex items-baseline justify-between gap-4 rounded-lg px-3 py-1.5", isToday && "bg-(--dg-primary-soft) font-semibold")}>
              <dt>
                {labels.days[day]}
                {isToday ? <span className="sr-only"> ({labels.today})</span> : null}
              </dt>
              <dd className={cn("tabular-nums", !isOpenDay && "text-(--dg-muted)")}>{isOpenDay ? labels.hours : labels.closed}</dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-4 text-sm text-(--dg-muted)">{labels.note}</p>
    </div>
  );
}
