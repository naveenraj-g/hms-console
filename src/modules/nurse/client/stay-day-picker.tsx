"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { useLocale } from "next-intl";
import { enUS, hi, ta } from "react-day-picker/locale";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const LOCALES = { en: enUS, hi, ta } as const;

/** "2026-12-31" as a calendar date (the picker works with plain days, never with times or zones). */
const toDate = (day: string): Date => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
};

/**
 * A chart day chosen from a calendar. Only days from `min` (the day the patient was admitted) to `max` (today) can be picked,
 * so the nurse never lands on a day with nothing to chart. `children` is what the button shows (the day's name).
 */
export function StayDayPicker({ day, min, max, label, onPick, children }: { day: string; min: string; max: string; label: string; onPick: (day: string) => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const locale = useLocale() as keyof typeof LOCALES;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" aria-label={label} className="min-w-52 justify-center gap-2 font-normal" />}>
        <CalendarIcon className="size-4 shrink-0 opacity-60" aria-hidden="true" />
        {children}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={LOCALES[locale] ?? enUS}
          selected={toDate(day)}
          defaultMonth={toDate(day)}
          disabled={{ before: toDate(min), after: toDate(max) }}
          startMonth={toDate(min)}
          endMonth={toDate(max)}
          onSelect={(picked) => {
            if (!picked) return;
            onPick(format(picked, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
