"use client";

import { humanizeCode } from "@/modules/shared/entities/humanize";
import { CalendarCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { VISIT_TYPES, type Doctor, type DoctorSlot, type VisitType } from "../../entities/booking/directory";
import { initials } from "./doctor-card";
import { SlotPicker } from "./slot-picker";
import { useClinicFormat } from "./use-clinic-format";

/** Beside the doctors: the chosen doctor stays here while the day and time are picked. */
export function BookingPanel({
  doctor,
  date,
  slot,
  visitType,
  reason,
  onDate,
  onSlot,
  onVisitType,
  onReason,
  onBook,
}: {
  doctor: Doctor | null;
  date: string;
  slot: DoctorSlot | null;
  visitType: VisitType;
  reason: string;
  onDate: (date: string) => void;
  onSlot: (id: string) => void;
  onVisitType: (type: VisitType) => void;
  onReason: (reason: string) => void;
  onBook: () => void;
}) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();

  if (!doctor) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
        <CalendarCheckIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">{t("panel.empty")}</p>
        <p className="text-sm text-muted-foreground">{t("panel.emptyHelp")}</p>
      </div>
    );
  }

  return (
    // Beside the list it is at most as tall as the screen: the doctor and the button stay, the middle scrolls.
    <div className="flex flex-col rounded-xl border bg-card @min-[34rem]/booking:max-h-[calc(100dvh-5.5rem)]">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{initials(doctor.name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <p className="font-semibold">{doctor.name}</p>
          <p className="text-xs text-muted-foreground">{doctor.specialtyName}</p>
        </div>
      </div>

      <div className="flex min-h-0 flex-col gap-5 p-4 @min-[34rem]/booking:overflow-y-auto">
        <SlotPicker doctor={doctor} date={date} slotId={slot?.id ?? ""} onDate={onDate} onSlot={onSlot} />

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("panel.visitType")}
          <NativeSelect value={visitType} onChange={(event) => onVisitType(event.target.value as VisitType)} className="w-full font-normal">
            {VISIT_TYPES.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {humanizeCode(value)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("panel.reason")}
          <Textarea value={reason} maxLength={300} placeholder={t("panel.reasonPlaceholder")} onChange={(event) => onReason(event.target.value)} className="font-normal" />
        </label>
      </div>

      <div className="flex flex-col gap-2 border-t px-4 py-3">
        <Button type="button" size="lg" disabled={!slot} onClick={onBook}>
          {t("panel.button")}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{slot ? `${format.shortDate(slot.date)}, ${format.time(slot.date, slot.time)}` : t("panel.hint")}</p>
      </div>
    </div>
  );
}
