"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { ViewField, ViewGrid, ViewList, ViewSection } from "@/modules/shared/client/quick-view";
import type { Admission } from "@/modules/shared/entities/admission";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";

/** The "Details" tab of an inpatient stay's quick view: who, where, when and how the status changed. */
export function AdmissionDetails({ admission }: { admission: Admission }) {
  const t = useTranslations("inpatient.stays");
  const view = useTranslations("inpatient.stays.view");
  const clock = useDateTime();
  const when = (value: string) => (value ? clock.dateTime(value) : "");
  const planned = admission.status === "planned";

  return (
    <div>
      <ViewSection title={view("stay")}>
        <ViewGrid>
          <ViewField label={t("columns.patient")}>{[admission.patient.name, admission.patient.identifier].filter(Boolean).join(" · ")}</ViewField>
          <ViewField label={t("columns.status")}>
            <Badge variant={statusTone(admission.status)}>{humanizeCode(admission.status)}</Badge>
          </ViewField>
          <ViewField label={t("columns.place")}>{admission.place?.name}</ViewField>
          <ViewField label={t("columns.requestedBy")}>{admission.requestedBy}</ViewField>
          <ViewField label={t("columns.reason")} wide>
            {admission.reason}
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={view("dates")}>
        <ViewGrid>
          <ViewField label={t("columns.requested")}>{when(admission.requestedAt)}</ViewField>
          <ViewField label={planned ? view("plannedStart") : view("start")}>{when(admission.start)}</ViewField>
          <ViewField label={planned ? view("plannedEnd") : view("end")}>{when(admission.end)}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={view("history")}>
        <ViewList items={admission.history.map((entry) => `${humanizeCode(entry.status)}: ${[when(entry.start), when(entry.end)].filter(Boolean).join(" → ")}`)} />
      </ViewSection>
    </div>
  );
}
