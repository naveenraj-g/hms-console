"use client";

import { useState } from "react";
import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { useLocale, useTranslations } from "next-intl";
import { enUS, hi, ta } from "react-day-picker/locale";
import { CalendarIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CLINIC_TIME_ZONE } from "../../entities/clinic-time";
import { useDateTime } from "../datetime/use-date-time";

const CALENDAR_LOCALES = { en: enUS, hi, ta } as const;

export interface DateTimePickerProps {
  /** A date ("2026-05-17"), or a date and time with its offset ("2026-05-17T08:30:00+05:30"), or empty. */
  value: string;
  onChange: (value: string) => void;
  /** `date`: a day only (a birth date). `datetime`: a day and a time (the default). */
  mode?: "date" | "datetime";
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  placeholder?: string;
  /** The first and last day that can be picked ("2026-05-17"); other days are greyed out. Empty = no limit. */
  minDate?: string;
  maxDate?: string;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const WITH_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;

const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * The value as a Date whose own fields (year, hour...) are the wall clock in Indian Standard Time, whatever the
 * browser's time zone is, or undefined when it is empty or only a partial date such as "2026" or "2026-05" (a
 * calendar cannot show those; the raw text is shown instead until it is replaced).
 */
function parseValue(value: string): Date | undefined {
  if (DATE_ONLY.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  if (WITH_TIME.test(value)) {
    const date = new Date(value.replace(" ", "T"));
    if (Number.isNaN(date.getTime())) return undefined;
    // With an offset the value is an exact moment: read its clock in IST. Without one it is already the IST clock.
    const clock = HAS_OFFSET.test(value) ? new TZDate(date, CLINIC_TIME_ZONE) : date;
    return new Date(clock.getFullYear(), clock.getMonth(), clock.getDate(), clock.getHours(), clock.getMinutes());
  }
  return undefined;
}

/** What goes into the form: a plain date, or a full FHIR dateTime with the IST offset (+05:30), so it means the same moment everywhere. */
const serialise = (date: Date, mode: "date" | "datetime") =>
  mode === "date"
    ? format(date, "yyyy-MM-dd")
    : format(new TZDate(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), 0, 0, CLINIC_TIME_ZONE), "yyyy-MM-dd'T'HH:mm:ssxxx");

/** A time-of-day change on top of a date, keeping the day. */
function withTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const next = new Date(date);
  next.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  return next;
}

/**
 * Pick a date (and a time) instead of typing it, so what reaches the server is always a valid FHIR date or
 * dateTime. Times are always Indian Standard Time, whatever the browser's time zone, so the text is the same on the
 * server and in the browser.
 */
export function DateTimePicker({ value, onChange, mode = "datetime", id, invalid, describedBy, disabled, placeholder, minDate, maxDate }: DateTimePickerProps) {
  const t = useTranslations("fhirForm.datetime");
  const clock = useDateTime();
  const locale = useLocale() as keyof typeof CALENDAR_LOCALES;
  const [open, setOpen] = useState(false);

  const date = parseValue(value);
  const first = minDate && DATE_ONLY.test(minDate) ? parseValue(minDate) : undefined;
  const last = maxDate && DATE_ONLY.test(maxDate) ? parseValue(maxDate) : undefined;
  const time = date && mode === "datetime" ? format(date, "HH:mm") : "00:00";
  const shown =
    value === ""
      ? undefined
      : date
        ? mode === "date"
          ? clock.dateOnly(value)
          : clock.dateTime(serialise(date, mode))
        : value; // a partial date: shown as it is stored

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="flex gap-1">
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              aria-invalid={invalid}
              aria-describedby={describedBy}
              disabled={disabled}
              className="min-w-0 flex-1 justify-start font-normal"
            />
          }
        >
          <CalendarIcon className="size-4 shrink-0 opacity-60" />
          <span className={shown ? "truncate" : "truncate text-muted-foreground"}>{shown || placeholder || (mode === "date" ? t("pickDate") : t("pickDateTime"))}</span>
        </PopoverTrigger>
        {value && !disabled ? (
          <Button type="button" variant="ghost" size="icon" aria-label={t("clear")} onClick={() => onChange("")}>
            <XIcon />
          </Button>
        ) : null}
      </div>

      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={CALENDAR_LOCALES[locale] ?? enUS}
          selected={date}
          defaultMonth={date}
          captionLayout="dropdown"
          startMonth={first ?? new Date(1900, 0)}
          endMonth={last ?? new Date(2100, 11)}
          disabled={first || last ? [...(first ? [{ before: first }] : []), ...(last ? [{ after: last }] : [])] : undefined}
          onSelect={(day) => {
            if (!day) return;
            onChange(serialise(mode === "date" ? day : withTime(day, time), mode));
            if (mode === "date") setOpen(false);
          }}
        />
        {mode === "datetime" ? (
          <div className="flex items-center gap-2 border-t p-3">
            <label htmlFor={`${id ?? "datetime"}-time`} className="text-sm text-muted-foreground">
              {t("time")}
            </label>
            <Input
              id={`${id ?? "datetime"}-time`}
              type="time"
              value={time}
              disabled={!date}
              className="w-32"
              aria-describedby={date ? undefined : `${id ?? "datetime"}-time-hint`}
              onChange={(event) => date && event.target.value && onChange(serialise(withTime(date, event.target.value), mode))}
            />
            {date ? null : (
              <span id={`${id ?? "datetime"}-time-hint`} className="text-xs text-muted-foreground">
                {t("dateFirst")}
              </span>
            )}
            <Button type="button" size="sm" className="ms-auto" onClick={() => setOpen(false)}>
              {t("done")}
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
