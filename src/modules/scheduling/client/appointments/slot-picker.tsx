"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { PERIODS, periodOf, type Doctor } from "../../entities/booking/directory";
import { useClinicFormat } from "./use-clinic-format";

const chip = "rounded-lg border px-2 py-1.5 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "bg-background hover:border-primary/50";

/** One doctor's days with free times, then the times of the chosen day. Used when booking and when rescheduling. */
export function SlotPicker({ doctor, date, slotId, onDate, onSlot }: { doctor: Doctor; date: string; slotId: string; onDate: (date: string) => void; onSlot: (id: string) => void }) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const dates = [...new Set(doctor.slots.filter((item) => item.free).map((item) => item.date))];
  const times = doctor.slots.filter((item) => item.date === date);

  return (
    <>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">{t("panel.date")}</legend>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {dates.map((item) => (
            <button key={item} type="button" aria-pressed={item === date} onClick={() => onDate(item)} className={cn(chip, "shrink-0 whitespace-nowrap", item === date ? chipOn : chipOff)}>
              {format.shortDate(item)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">{t("panel.time")}</legend>
        <div className="flex flex-col gap-3">
          {times.length === 0 ? <p className="text-sm text-muted-foreground">{t("panel.noTimes")}</p> : null}
          {PERIODS.map((period) => {
            const inPeriod = times.filter((item) => periodOf(item.time) === period);
            if (inPeriod.length === 0) return null;
            return (
              <div key={period} className="flex flex-col gap-1.5">
                <p className="text-xs text-muted-foreground">{t(`period.${period}`)}</p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
                  {inPeriod.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.free}
                      aria-pressed={item.id === slotId}
                      title={item.free ? undefined : t("panel.taken")}
                      onClick={() => onSlot(item.id)}
                      className={cn(chip, "tabular-nums", item.id === slotId ? chipOn : chipOff, "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground disabled:line-through")}
                    >
                      {format.time(item.date, item.time)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}
