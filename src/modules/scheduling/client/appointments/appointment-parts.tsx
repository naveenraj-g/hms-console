"use client";

import { humanizeCode } from "@/modules/shared/entities/humanize";
import { useState } from "react";
import { CheckCircle2Icon, ClockIcon, EyeIcon, LogInIcon, MapPinIcon, MoreHorizontalIcon, PencilIcon, UserRoundIcon, XCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { appointmentPaths } from "../../entities/paths";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { toAppointmentView } from "../../entities/booking/directory";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import type { AppointmentDetail } from "../../entities/appointment-detail";
import { AppointmentDetails } from "./appointment-details";

/** The pieces of one appointment, drawn the same in the cards and in the table. */

/** Where an appointment stands for the front desk: still to come, or what became of it. */
export type AppointmentState = "upcoming" | "arrived" | "booked" | "fulfilled" | "cancelled";
export type AppointmentItem = ReturnType<typeof toAppointmentView> & { state: AppointmentState };
export type Change = { kind: "arrive" | "complete" | "edit" | "cancel"; id: string };

export function AppointmentStatus({ item }: { item: AppointmentItem }) {
  return (
    <Badge variant={statusTone(item.state)}>{humanizeCode(item.state)}</Badge>
  );
}

/**
 * What the front desk can do: look at the appointment (quick view, always), mark a booked patient arrived, mark an
 * arrived one completed (the end time is then real), edit the type and reason, or cancel. Completed and cancelled
 * appointments are closed: only the quick view is left.
 */
export function AppointmentActions({ item, onChange }: { item: AppointmentItem; onChange: (change: Change) => void }) {
  const t = useTranslations("scheduling.appointments.list.actions");
  const [viewOpen, setViewOpen] = useState(false);
  const closed = item.status === "fulfilled" || item.status === "cancelled";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { doctor: item.doctor })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setViewOpen(true)}>
            <EyeIcon /> {t("quickView")}
          </DropdownMenuItem>
          {closed ? null : (
            <>
              <DropdownMenuSeparator />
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
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {viewOpen ? (
        <QuickViewDrawer<AppointmentDetail>
          open={viewOpen}
          onOpenChange={setViewOpen}
          endpoint={`/api/scheduling/appointments/${item.id}`}
          title={item.patient || item.doctor}
          reference={`Appointment/${item.id}`}
          render={(detail) => <AppointmentDetails detail={detail} />}
        />
      ) : null}
    </>
  );
}

/** "Referred by Dr. X": the doctor who sent the patient, or nothing. */
export function ReferredBy({ item }: { item: AppointmentItem }) {
  const t = useTranslations("scheduling.appointments.list");
  if (!item.referredBy) return null;
  return (
    <span className="flex items-center gap-1 text-sm">
      <UserRoundIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
      {t("referredByLine", { name: item.referredBy })}
    </span>
  );
}

export function AppointmentWhen({ item }: { item: AppointmentItem }) {
  const clock = useDateTime();
  return (
    <time dateTime={item.start} className="flex flex-col whitespace-nowrap">
      <span className="font-medium">{clock.shortDate(item.start)}</span>
      <span className="text-xs text-muted-foreground">{clock.time(item.start)}</span>
    </time>
  );
}

/** The patient's name, linking to that patient's own appointments. */
export function AppointmentPatient({ item, showMr = true }: { item: AppointmentItem; showMr?: boolean }) {
  return (
    <span className="flex flex-col">
      <Link href={appointmentPaths.patient(item.patientId)} className="font-medium hover:underline">
        {item.patient}
      </Link>
      {showMr && item.patientMr ? <span className="text-xs text-muted-foreground">{item.patientMr}</span> : null}
    </span>
  );
}

export function AppointmentCard({ item, onChange, withPatient = false }: { item: AppointmentItem; onChange: (change: Change) => void; withPatient?: boolean }) {
  const t = useTranslations("scheduling.appointments.book");
  const clock = useDateTime();

  return (
    <article className="flex h-full items-start gap-4 rounded-xl border bg-card p-4">
      <time dateTime={item.start} className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-primary/10 py-2 text-primary">
        <span className="text-xs">{clock.month(item.start)}</span>
        <span className="text-2xl leading-none font-semibold">{clock.dayNumber(item.start)}</span>
        <span className="text-xs">{clock.weekday(item.start)}</span>
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {withPatient ? (
          <p className="font-semibold">
            <AppointmentPatient item={item} />
          </p>
        ) : null}
        <p className={withPatient ? "text-sm" : "font-semibold"}>{item.doctor}</p>
        <p className="text-sm text-muted-foreground">
          {item.specialty} · {humanizeCode(item.visitType)}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1">
            <ClockIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {clock.time(item.start)}
            {item.minutes > 0 ? ` (${t("confirm.minutes", { count: item.minutes })})` : ""}
          </span>
          <span className="flex items-center gap-1">
            <MapPinIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {item.location}
          </span>
        </p>
        {item.reason ? <p className="text-sm text-muted-foreground">{item.reason}</p> : null}
        <ReferredBy item={item} />
        <AppointmentStatus item={item} />
      </div>
      <AppointmentActions item={item} onChange={onChange} />
    </article>
  );
}
