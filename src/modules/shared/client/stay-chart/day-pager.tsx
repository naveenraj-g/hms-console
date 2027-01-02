"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { addChartDays, chartDayWindow, currentChartDay } from "@/modules/shared/entities/stay-chart";
import { StayDayPicker } from "./day-picker";

/**
 * Moves through the chart days of a stay: previous, a calendar with the day's name, next, and "Today". Nothing before the day the
 * patient was admitted (`first`) and nothing after today can be chosen. `onChange(null)` means today.
 */
export function StayDayPager({ day, first, onChange }: { day: string; first: string; onChange: (day: string | null) => void }) {
  const t = useTranslations("stayChart");
  const clock = useDateTime();
  const today = currentChartDay();
  const window = chartDayWindow(day);
  // Today is "no day" to the caller, so the address stays clean.
  const go = (next: string) => onChange(next === today ? null : next);

  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="outline" size="icon" aria-label={t("previousDay")} disabled={day <= first} onClick={() => go(addChartDays(day, -1))}>
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <StayDayPicker day={day} min={first} max={today} label={t("pickDay")} onPick={go}>
        <span className="flex flex-col items-center leading-tight">
          <span className="text-sm font-medium">{clock.longDate(window.from)}</span>
          <span className="text-xs text-muted-foreground">{t("dayRange", { from: clock.time(window.from), to: clock.time(window.to) })}</span>
        </span>
      </StayDayPicker>
      <Button type="button" variant="outline" size="icon" aria-label={t("nextDay")} disabled={day >= today} onClick={() => go(addChartDays(day, 1))}>
        <ChevronRightIcon aria-hidden="true" />
      </Button>
      {day === today ? null : (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          {t("today")}
        </Button>
      )}
    </div>
  );
}
