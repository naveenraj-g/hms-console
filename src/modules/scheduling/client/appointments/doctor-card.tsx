"use client";

import { CheckIcon, MapPinIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { matchingSlots, type Doctor, type Period } from "../../entities/booking/directory";
import { useClinicFormat } from "./use-clinic-format";

const DAY_START = 8 * 60;
const DAY_LENGTH = 12 * 60;

export const initials = (name: string) =>
  name
    .replace(/^Dr\.\s*/, "")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

/** The doctor's day at a glance, 8 am to 8 pm: each filled mark is a time that can still be booked. */
function DayLine({ doctor, date }: { doctor: Doctor; date: string }) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const free = matchingSlots(doctor, date, "");

  return (
    <span className="flex w-full flex-col gap-1">
      <span className="flex justify-between gap-2 text-xs">
        <span className="font-medium">{format.shortDate(date)}</span>
        <span className="text-muted-foreground">{t("freeTimes", { count: free.length })}</span>
      </span>
      <span role="img" aria-label={t("dayLine", { count: free.length, date: format.shortDate(date) })} className="relative block h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {free.map((slot) => {
          const minutes = Number(slot.time.slice(0, 2)) * 60 + Number(slot.time.slice(3));
          return (
            <span
              key={slot.id}
              className="absolute inset-y-0 border-e border-card bg-primary"
              style={{ insetInlineStart: `${((minutes - DAY_START) / DAY_LENGTH) * 100}%`, width: `${(doctor.slotMinutes / DAY_LENGTH) * 100}%` }}
            />
          );
        })}
      </span>
      <span aria-hidden="true" className="flex justify-between text-[0.65rem] text-muted-foreground">
        <span>{format.time(date, "08:00")}</span>
        <span>{format.time(date, "14:00")}</span>
        <span>{format.time(date, "20:00")}</span>
      </span>
    </span>
  );
}

/** One doctor, as a card or as a row. Pressing it selects the doctor; the times are chosen in the panel beside it. */
export function DoctorCard({
  doctor,
  layout,
  date,
  period,
  selected,
  onSelect,
}: {
  doctor: Doctor;
  layout: "cards" | "list";
  /** The day filter; empty shows the doctor's next free day. */
  date: string;
  period: Period | "";
  selected: boolean;
  onSelect: () => void;
}) {
  const t = useTranslations("scheduling.appointments.book");
  const next = matchingSlots(doctor, date, period)[0] ?? matchingSlots(doctor, "", "")[0];
  const shownDate = date || next?.date;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "relative flex w-full gap-4 rounded-xl border bg-card p-4 text-start transition-colors outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50",
        layout === "cards" ? "flex-col justify-between" : "flex-col @2xl:flex-row @2xl:items-center",
        selected && "border-primary bg-primary/5 ring-1 ring-primary",
      )}
    >
      {selected ? (
        <span className="absolute end-3 top-3 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar className="size-12">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{initials(doctor.name)}</AvatarFallback>
        </Avatar>
        <span className="flex min-w-0 flex-col gap-1 pe-6">
          <span className="text-base leading-tight font-semibold">{doctor.name}</span>
          <span className="text-xs text-muted-foreground">{doctor.qualification}</span>
          <span className="flex flex-wrap gap-1">
            <Badge variant="secondary">{doctor.specialtyName}</Badge>
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPinIcon className="size-3 shrink-0" aria-hidden="true" />
            {doctor.location}
          </span>
          <span className="text-xs text-muted-foreground">
            {t("since", { year: String(doctor.practisingSince) })} · {doctor.languages.join(", ")}
          </span>
        </span>
      </span>
      {shownDate ? (
        <span className={cn("block w-full", layout === "list" && "@2xl:w-56 @2xl:shrink-0")}>
          <DayLine doctor={doctor} date={shownDate} />
        </span>
      ) : null}
    </button>
  );
}
