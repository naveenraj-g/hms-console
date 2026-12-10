"use client";

import { CheckCircle2Icon, ClockIcon, LogInIcon, MapPinIcon, MoreHorizontalIcon, PencilIcon, XCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { appointmentPaths } from "../../entities/paths";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { toAppointmentView } from "../../entities/booking/directory";
import { useClinicFormat } from "./use-clinic-format";

/** The pieces of one appointment, drawn the same in the cards and in the table. */

/** Where an appointment stands for the front desk: still to come, or what became of it. */
export type AppointmentState = "upcoming" | "arrived" | "booked" | "fulfilled" | "cancelled";
export type AppointmentItem = ReturnType<typeof toAppointmentView> & { state: AppointmentState };
export type Change = { kind: "arrive" | "complete" | "edit" | "cancel"; id: string };

export function AppointmentStatus({ item }: { item: AppointmentItem }) {
  const t = useTranslations("scheduling.appointments.list");
  return (
    <span className="flex flex-col items-start gap-1">
      <Badge variant={item.state === "upcoming" ? "default" : item.state === "cancelled" ? "outline" : "secondary"}>{t(`status.${item.state}`)}</Badge>
      {item.cancelReason ? <span className="text-xs text-muted-foreground">{t(`cancel.reasons.${item.cancelReason}`)}</span> : null}
    </span>
  );
}

/**
 * What the front desk can do: mark a booked patient arrived, mark an arrived one completed (the end time is then
 * real), edit the type and reason, or cancel. Completed and cancelled appointments are closed.
 */
export function AppointmentActions({ item, onChange }: { item: AppointmentItem; onChange: (change: Change) => void }) {
  const t = useTranslations("scheduling.appointments.list.actions");
  if (item.status === "fulfilled" || item.status === "cancelled") return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { doctor: item.doctor })} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {item.status === "booked" ? (
          <DropdownMenuItem onClick={() => onChange({ kind: "arrive", id: item.id })}>
            <LogInIcon /> {t("arrive")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => onChange({ kind: "complete", id: item.id })}>
            <CheckCircle2Icon /> {t("complete")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onChange({ kind: "edit", id: item.id })}>
          <PencilIcon /> {t("edit")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onChange({ kind: "cancel", id: item.id })}>
          <XCircleIcon /> {t("cancel")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppointmentWhen({ item }: { item: AppointmentItem }) {
  const format = useClinicFormat();
  const date = item.start.slice(0, 10);
  return (
    <time dateTime={item.start} className="flex flex-col whitespace-nowrap">
      <span className="font-medium">{format.shortDate(date)}</span>
      <span className="text-xs text-muted-foreground">{format.time(date, item.start.slice(11, 16))}</span>
    </time>
  );
}

/** The patient's name, linking to that patient's own appointments. */
export function AppointmentPatient({ item }: { item: AppointmentItem }) {
  return (
    <Link href={appointmentPaths.patient(item.patientId)} className="font-medium hover:underline">
      {item.patient}
    </Link>
  );
}

export function AppointmentCard({ item, onChange, withPatient = false }: { item: AppointmentItem; onChange: (change: Change) => void; withPatient?: boolean }) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const date = item.start.slice(0, 10);

  return (
    <article className="flex h-full items-start gap-4 rounded-xl border bg-card p-4">
      <time dateTime={item.start} className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-primary/10 py-2 text-primary">
        <span className="text-xs">{format.month(date)}</span>
        <span className="text-2xl leading-none font-semibold">{format.dayNumber(date)}</span>
        <span className="text-xs">{format.weekday(date)}</span>
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {withPatient ? (
          <p className="font-semibold">
            <AppointmentPatient item={item} />
          </p>
        ) : null}
        <p className={withPatient ? "text-sm" : "font-semibold"}>{item.doctor}</p>
        <p className="text-sm text-muted-foreground">
          {item.specialty} · {t(`visit.${item.visitType}`)}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1">
            <ClockIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {format.time(date, item.start.slice(11, 16))}
            {item.minutes > 0 ? ` (${t("confirm.minutes", { count: item.minutes })})` : ""}
          </span>
          <span className="flex items-center gap-1">
            <MapPinIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {item.location}
          </span>
        </p>
        {item.reason ? <p className="text-sm text-muted-foreground">{item.reason}</p> : null}
        <AppointmentStatus item={item} />
      </div>
      <AppointmentActions item={item} onChange={onChange} />
    </article>
  );
}
