"use client";

import { ExternalLinkIcon, FileTextIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { ViewField, ViewGrid, ViewSection } from "@/modules/shared/client/quick-view";
import type { AppointmentDetail } from "../../entities/appointment-detail";
import { toAppointmentView } from "../../entities/booking/directory";

/** A referral letter opens in a new window through the patients file route (it checks the record and signs a short-lived link). */
const letterUrl = (id: string) => `/api/patients/document-references/${encodeURIComponent(id)}/file?index=0&disposition=inline`;

/**
 * Everything about one appointment, read only: the visit, the patient and, when another doctor sent the patient, the
 * referral with its letters. The "Details" tab of the quick view.
 */
export function AppointmentDetails({ detail }: { detail: AppointmentDetail }) {
  const t = useTranslations("scheduling.appointments.list.view");
  const tl = useTranslations("scheduling.appointments.list");
  const tb = useTranslations("scheduling.appointments.book");
  const clock = useDateTime();
  const view = toAppointmentView(detail.appointment);
  const { referral } = detail;

  return (
    <>
      <ViewSection title={t("visit")}>
        <ViewGrid>
          <ViewField label={t("when")}>{clock.dateTime(view.start)}</ViewField>
          <ViewField label={t("status")}>{tl(`status.${view.status}`)}</ViewField>
          <ViewField label={t("doctor")}>{view.doctor}</ViewField>
          <ViewField label={t("specialty")}>{view.specialty}</ViewField>
          <ViewField label={t("place")}>{view.location}</ViewField>
          <ViewField label={t("type")}>{tb(`visit.${view.visitType}`)}</ViewField>
          <ViewField label={t("reason")} wide>
            {view.reason}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("patient")}>
        <ViewGrid>
          <ViewField label={t("patientName")}>{view.patient}</ViewField>
          <ViewField label={t("patientId")}>{view.patientMr}</ViewField>
        </ViewGrid>
      </ViewSection>

      {referral ? (
        <ViewSection title={t("referral")}>
          <ViewGrid>
            <ViewField label={t("referredBy")}>{referral.referrerName}</ViewField>
            <ViewField label={t("referrerSpecialty")}>{referral.specialty}</ViewField>
            <ViewField label={t("referrerClinic")}>{referral.clinic}</ViewField>
            <ViewField label={t("referralRecorded")}>{referral.authoredOn ? clock.dateTime(referral.authoredOn) : null}</ViewField>
            <ViewField label={t("referralReason")} wide>
              {referral.reason}
            </ViewField>
            <ViewField label={t("letters")} wide>
              {referral.letters.length > 0 ? (
                <ul className="space-y-2">
                  {referral.letters.map((letter) => (
                    <li key={letter.id} className="flex items-center justify-between gap-3 rounded-md border p-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <FileTextIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate">{letter.title}</span>
                      </span>
                      <a
                        href={letterUrl(letter.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}
                        aria-label={t("openLetterLabel", { name: letter.title })}
                      >
                        <ExternalLinkIcon className="size-4" aria-hidden="true" />
                        {t("openLetter")}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </ViewField>
          </ViewGrid>
        </ViewSection>
      ) : null}
    </>
  );
}
