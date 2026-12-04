"use client";

import { useTranslations } from "next-intl";
import {
  ViewAddress,
  ViewCoding,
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
  ViewWeeklyTimes,
} from "@/modules/shared/client/quick-view";
import type { Location } from "../../../entities/location";

/** The read-only "Details" tab of a location's quick view: the same sections as the form's tabs. */
export function LocationDetails({ location }: { location: Location }) {
  const t = useTranslations("administration.locations.form");
  const ts = useTranslations("administration.locations.status");
  const { latitude, longitude, altitude } = location.position;

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.name")}>{location.name}</ViewField>
          <ViewField label={t("basic.status")}>{(["active", "suspended", "inactive"] as const).includes(location.status) ? ts(location.status) : location.status}</ViewField>
          <ViewField label={t("basic.mode")}>{location.mode}</ViewField>
          <ViewField label={t("basic.operationalStatus")}>
            <ViewCoding value={location.operationalStatus} />
          </ViewField>
          <ViewField label={t("basic.physicalType")}>
            <ViewConcept value={location.physicalType} />
          </ViewField>
          <ViewField label={t("basic.types")}>
            <ViewConcepts values={location.types} />
          </ViewField>
          <ViewField label={t("basic.description")} wide>
            {location.description ? <span className="whitespace-pre-line">{location.description}</span> : null}
          </ViewField>
          <ViewField label={t("basic.managingOrganization")}>
            <ViewReference value={location.managingOrganization} />
          </ViewField>
          <ViewField label={t("basic.partOf")}>
            <ViewReference value={location.partOf} />
          </ViewField>
          <ViewField label={t("tabs.names")} wide>
            <ViewList items={location.aliases.map((alias) => alias.value)} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={location.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={location.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.address")}>
        <ViewGrid>
          <ViewField label={t("tabs.address")} wide>
            <ViewAddress value={location.address} />
          </ViewField>
          <ViewField label={t("address.latitude")}>{latitude}</ViewField>
          <ViewField label={t("address.longitude")}>{longitude}</ViewField>
          <ViewField label={t("address.altitude")}>{altitude}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.hours")}>
        <ViewGrid>
          <ViewField label={t("tabs.hours")} wide>
            <ViewWeeklyTimes rows={location.hours.map((row) => ({ daysOfWeek: row.daysOfWeek, allDay: row.allDay, startTime: row.openingTime, endTime: row.closingTime }))} />
          </ViewField>
          <ViewField label={t("hours.exceptions")} wide>
            {location.availabilityExceptions ? <span className="whitespace-pre-line">{location.availabilityExceptions}</span> : null}
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.endpoints")}>
        <ViewReferences values={location.endpoints} />
      </ViewSection>
    </div>
  );
}
