"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormServerError } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import { WALK_IN_STATUSES, type DoctorOption, type WalkInStatus } from "../../entities/appointment";
import { VISIT_TYPES, type VisitType } from "../../entities/booking/directory";
import type { bookWalkInAction } from "../../server/actions/appointments";
import { appointmentPaths } from "../../entities/paths";
import { initials } from "./doctor-card";

/**
 * The simple booking for a clinic where patients walk in and are seen one by one: no schedule and no slots. The
 * patient is already chosen; pick the doctor, keep or change the status (arrived) and type (walk-in), and book.
 * The start is the moment of booking. Specialty and category come from the doctor's role.
 */
export function WalkInBooking({
  patient,
  doctors,
  action,
}: {
  patient: { id: string; name: string };
  doctors: DoctorOption[];
  action: typeof bookWalkInAction;
}) {
  const t = useTranslations("scheduling.appointments.book");
  const router = useRouter();

  // The first doctor is selected from the start.
  const [doctorId, setDoctorId] = useState(() => doctors[0]?.id ?? "");
  const [status, setStatus] = useState<WalkInStatus>("arrived");
  const [visitType, setVisitType] = useState<VisitType>("WALKIN");
  const [reason, setReason] = useState("");

  const doctor = doctors.find((item) => item.id === doctorId) ?? null;

  const [error, setError] = useState<ActionError | null>(null);
  const { execute, isPending } = useAction(action, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("walkIn.booked"), description: t("walkIn.bookedDetail", { patient: patient.name, doctor: doctor?.name ?? "" }) });
      router.push(appointmentPaths.list);
    },
    onError: ({ error: failure }) => setError((failure.serverError as ActionError | undefined) ?? { code: "NETWORK" }),
  });

  const book = () => {
    if (!doctor) return;
    setError(null);
    // The doctor is read again on the server: only the ids travel.
    execute({ patientId: patient.id, doctorId: doctor.id, status, visitType, reason });
  };

  return (
    <form
      className="grid gap-6 rounded-xl border bg-card p-4 sm:p-6 lg:h-[calc(100dvh-14.5rem)] lg:min-h-[28rem] lg:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        book();
      }}
    >
      {/* Left: the patient, then the doctors (this list scrolls, the page does not). */}
      <div className="flex min-h-0 flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{t("walkIn.patient")}</span>
          <span className="rounded-md border bg-muted/50 px-3 py-2">{patient.name}</span>
        </div>

        <fieldset className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          <legend className="mb-1 text-sm font-medium">{t("walkIn.doctors")}</legend>
          {doctors.length === 0 ? <p className="text-sm text-muted-foreground">{t("walkIn.none")}</p> : null}
          {doctors.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="doctor"
                value={item.id}
                checked={item.id === doctorId}
                onChange={() => setDoctorId(item.id)}
                className="accent-primary"
              />
              <Avatar className="size-9">
                <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">{initials(item.name)}</AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">{[item.specialtyName, item.location].filter(Boolean).join(" · ")}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      {/* Right: what is filled from the doctor, then the visit details. */}
      <div className="flex min-h-0 flex-col gap-4 lg:overflow-y-auto lg:pr-1">
        {doctor ? (
          <section aria-label={t("walkIn.details")} className="rounded-lg bg-muted/50 p-4">
            <h3 className="mb-2 text-sm font-medium">{t("walkIn.details")}</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {(
                [
                  [t("walkIn.specialty"), doctor.specialtyName],
                  [t("walkIn.category"), doctor.category],
                  [t("walkIn.place"), doctor.location],
                  [t("walkIn.qualification"), doctor.qualification],
                  [t("walkIn.languages"), doctor.languages.join(", ")],
                  [t("walkIn.when"), t("walkIn.now")],
                ] satisfies [string, string][]
              ).map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 font-medium break-words">{value || "-"}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("walkIn.status")}
            <NativeSelect value={status} onChange={(event) => setStatus(event.target.value as WalkInStatus)} className="w-full font-normal">
              {WALK_IN_STATUSES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {t(`walkIn.statuses.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("walkIn.type")}
            <NativeSelect value={visitType} onChange={(event) => setVisitType(event.target.value as VisitType)} className="w-full font-normal">
              {VISIT_TYPES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {t(`visit.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("walkIn.reason")}
          <Textarea
            value={reason}
            maxLength={300}
            placeholder={t("walkIn.reasonPlaceholder")}
            onChange={(event) => setReason(event.target.value)}
            className="font-normal"
          />
        </label>

        <FormServerError error={error} />
        <Button type="submit" size="lg" disabled={!doctor || isPending}>
          {isPending ? t("walkIn.booking") : t("walkIn.button")}
        </Button>
      </div>
    </form>
  );
}
