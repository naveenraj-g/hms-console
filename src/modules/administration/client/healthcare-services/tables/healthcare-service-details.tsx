"use client";

import { useTranslations } from "next-intl";
import {
  ViewActive,
  ViewAvailability,
  ViewConcept,
  ViewConcepts,
  ViewContactPoints,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewReference,
  ViewReferences,
  ViewSection,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { HealthcareService } from "../../../entities/healthcare-service";

/** The read-only "Details" tab of a healthcare service's quick view: the same sections as the form's tabs. */
export function HealthcareServiceDetails({ service }: { service: HealthcareService }) {
  const t = useTranslations("administration.healthcareServices.form");

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.name")}>{service.name}</ViewField>
          <ViewField label={t("basic.active")}>
            <ViewActive active={service.active} />
          </ViewField>
          <ViewField label={t("basic.appointmentRequired")}>
            <ViewYesNo value={service.appointmentRequired} />
          </ViewField>
          <ViewField label={t("basic.providedBy")}>
            <ViewReference value={service.providedBy} />
          </ViewField>
          <ViewField label={t("basic.comment")} wide>
            {service.comment ? <span className="whitespace-pre-line">{service.comment}</span> : null}
          </ViewField>
          <ViewField label={t("basic.extraDetails")} wide>
            {service.extraDetails ? <span className="whitespace-pre-line">{service.extraDetails}</span> : null}
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.classification")}>
        <ViewGrid>
          <ViewField label={t("categories.title")} wide>
            <ViewConcepts values={service.categories} />
          </ViewField>
          <ViewField label={t("types.title")} wide>
            <ViewConcepts values={service.types} />
          </ViewField>
          <ViewField label={t("specialties.title")} wide>
            <ViewConcepts values={service.specialties} />
          </ViewField>
          <ViewField label={t("programs.title")} wide>
            <ViewConcepts values={service.programs} />
          </ViewField>
          <ViewField label={t("characteristics.title")} wide>
            <ViewConcepts values={service.characteristics} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.access")}>
        <ViewGrid>
          <ViewField label={t("communications.title")} wide>
            <ViewConcepts values={service.communications} />
          </ViewField>
          <ViewField label={t("referralMethods.title")} wide>
            <ViewConcepts values={service.referralMethods} />
          </ViewField>
          <ViewField label={t("serviceProvisionCodes.title")} wide>
            <ViewConcepts values={service.serviceProvisionCodes} />
          </ViewField>
          <ViewField label={t("eligibility.title")} wide>
            <ViewList
              items={service.eligibility.map((row, index) => (
                <div key={index} className="space-y-1">
                  <ViewConcept value={row.code} />
                  {row.comment ? <p className="text-muted-foreground">{row.comment}</p> : null}
                </div>
              ))}
            />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.locations")}>
        <ViewGrid>
          <ViewField label={t("locations.title")} wide>
            <ViewReferences values={service.locations} />
          </ViewField>
          <ViewField label={t("coverageAreas.title")} wide>
            <ViewReferences values={service.coverageAreas} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={service.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={service.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.availability")}>
        <ViewAvailability availableTimes={service.availableTimes} notAvailable={service.notAvailable} exceptions={service.availabilityExceptions} />
      </ViewSection>
      <ViewSection title={t("tabs.endpoints")}>
        <ViewReferences values={service.endpoints} />
      </ViewSection>
    </div>
  );
}
