"use client";

import { useTranslations } from "next-intl";
import {
  ViewActive,
  ViewAddresses,
  ViewConcept,
  ViewConcepts,
  ViewContactPoints,
  ViewField,
  ViewGrid,
  ViewHumanName,
  ViewIdentifiers,
  ViewList,
  ViewPeriod,
  ViewReference,
  ViewSection,
  ViewWhen,
} from "@/modules/shared/client/quick-view";
import { GENDERS, type Practitioner } from "../../../entities/practitioner";

/** The read-only "Details" tab of a practitioner's quick view: the same sections as the form's tabs. */
export function PractitionerDetails({ practitioner }: { practitioner: Practitioner }) {
  const t = useTranslations("administration.practitioners.form");
  const tg = useTranslations("administration.practitioners.gender");
  const gender = (GENDERS as readonly string[]).includes(practitioner.gender) ? tg(practitioner.gender as (typeof GENDERS)[number]) : "";

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.active")}>
            <ViewActive active={practitioner.active} />
          </ViewField>
          <ViewField label={t("basic.gender")}>{gender}</ViewField>
          <ViewField label={t("basic.birthDate")}>{practitioner.birthDate ? <ViewWhen value={practitioner.birthDate} /> : null}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.names")}>
        <ViewList items={practitioner.names.map((name, index) => <ViewHumanName key={index} value={name} />)} />
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={practitioner.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.addresses")}>
        <ViewAddresses values={practitioner.addresses} />
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={practitioner.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.qualifications")}>
        <ViewList
          items={practitioner.qualifications.map((row, index) => (
            <div key={index} className="rounded-md border p-3">
              <ViewGrid>
                <ViewField label={t("qualifications.code")}>
                  <ViewConcept value={row.code} />
                </ViewField>
                <ViewField label={t("qualifications.issuer")}>
                  <ViewReference value={row.issuer} />
                </ViewField>
                <ViewField label={t("qualifications.identifiers")}>
                  <ViewIdentifiers values={row.identifiers} />
                </ViewField>
                <ViewField label={t("tabs.qualifications")}>
                  <ViewPeriod value={row.period} />
                </ViewField>
              </ViewGrid>
            </div>
          ))}
        />
      </ViewSection>
      <ViewSection title={t("tabs.languages")}>
        <ViewConcepts values={practitioner.communications} />
      </ViewSection>
    </div>
  );
}
