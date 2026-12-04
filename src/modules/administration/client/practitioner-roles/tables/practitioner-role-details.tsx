"use client";

import { useTranslations } from "next-intl";
import {
  ViewActive,
  ViewAvailability,
  ViewConcepts,
  ViewContactPoints,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewPeriod,
  ViewReference,
  ViewReferences,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import type { PractitionerRole } from "../../../entities/practitioner-role";

/** The read-only "Details" tab of a practitioner role's quick view: the same sections as the form's tabs. */
export function PractitionerRoleDetails({ role }: { role: PractitionerRole }) {
  const t = useTranslations("administration.practitionerRoles.form");

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.active")}>
            <ViewActive active={role.active} />
          </ViewField>
          <ViewField label={t("basic.period")}>
            <ViewPeriod value={role.period} />
          </ViewField>
          <ViewField label={t("basic.practitioner")}>
            <ViewReference value={role.practitioner} />
          </ViewField>
          <ViewField label={t("basic.organization")}>
            <ViewReference value={role.organization} />
          </ViewField>
          <ViewField label={t("codes.title")} wide>
            <ViewConcepts values={role.codes} />
          </ViewField>
          <ViewField label={t("specialties.title")} wide>
            <ViewConcepts values={role.specialties} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.where")}>
        <ViewGrid>
          <ViewField label={t("locations.title")} wide>
            <ViewReferences values={role.locations} />
          </ViewField>
          <ViewField label={t("healthcareServices.title")} wide>
            <ViewReferences values={role.healthcareServices} />
          </ViewField>
          <ViewField label={t("endpoints.title")} wide>
            <ViewReferences values={role.endpoints} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={role.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={role.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.availability")}>
        <ViewAvailability availableTimes={role.availableTimes} notAvailable={role.notAvailable} exceptions={role.availabilityExceptions} />
      </ViewSection>
    </div>
  );
}
