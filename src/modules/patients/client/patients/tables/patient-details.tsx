"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ViewActive,
  ViewAddress,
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
  ViewReferences,
  ViewSection,
  ViewWhen,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import { GENDERS, ageInYears, humanNameText, patientDisplayName, type Patient } from "../../../entities/patient";

/**
 * The short read-only view of a patient: only what the registration form captures (name, father's name, gender, age,
 * contact number, address). Used by the quick view.
 */
export function PatientBasics({ patient }: { patient: Patient }) {
  const t = useTranslations("patients.patients.registration");
  const tg = useTranslations("patients.patients.gender");
  // Read once when the drawer opens, so the age does not change under the reader.
  const [now] = useState(() => new Date());
  const age = ageInYears(patient.birthDate, now);
  const father = patient.contacts.find((contact) => contact.relationships.some((item) => item.text === "Father" || item.coding.some((coding) => coding.code === "FTH")));

  return (
    <ViewSection title={t("person")}>
      <ViewGrid>
        <ViewField label={t("name")}>{patientDisplayName(patient)}</ViewField>
        <ViewField label={t("fatherName")}>{father ? humanNameText(father.name) : null}</ViewField>
        <ViewField label={t("gender")}>{(GENDERS as readonly string[]).includes(patient.gender) ? tg(patient.gender as (typeof GENDERS)[number]) : null}</ViewField>
        <ViewField label={t("age")}>{age === null ? null : String(age)}</ViewField>
        <ViewField label={t("phone")} wide>
          <ViewContactPoints values={patient.telecoms} />
        </ViewField>
        <ViewField label={t("address")} wide>
          <ViewAddresses values={patient.addresses} />
        </ViewField>
      </ViewGrid>
    </ViewSection>
  );
}

/** The read-only view of a patient: the same sections as the form's tabs. Used by the patient's overview page. */
export function PatientDetails({ patient }: { patient: Patient }) {
  const t = useTranslations("patients.patients.form");
  const tg = useTranslations("patients.patients.gender");
  const gender = (genderValue: string) => ((GENDERS as readonly string[]).includes(genderValue) ? tg(genderValue as (typeof GENDERS)[number]) : "");
  const multiple = patient.multipleBirth === "yes" ? (patient.birthOrder ? `${t("basic.yes")} (${patient.birthOrder})` : t("basic.yes")) : patient.multipleBirth === "no" ? t("basic.no") : "";

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.active")}>
            <ViewActive active={patient.active} />
          </ViewField>
          <ViewField label={t("basic.gender")}>{gender(patient.gender)}</ViewField>
          <ViewField label={t("basic.birthDate")}>{patient.birthDate ? <ViewWhen value={patient.birthDate} /> : null}</ViewField>
          <ViewField label={t("basic.maritalStatus")}>
            <ViewConcept value={patient.maritalStatus} />
          </ViewField>
          <ViewField label={t("basic.multipleBirth")}>{multiple}</ViewField>
          <ViewField label={t("basic.deceased")}>
            {patient.deceased ? (
              <>
                <ViewYesNo value />
                {patient.deceasedDateTime ? (
                  <span className="ms-1.5 text-muted-foreground">
                    <ViewWhen value={patient.deceasedDateTime} />
                  </span>
                ) : null}
              </>
            ) : (
              <ViewYesNo value={false} />
            )}
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.names")}>
        <ViewList items={patient.names.map((name, index) => <ViewHumanName key={index} value={name} />)} />
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={patient.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.addresses")}>
        <ViewAddresses values={patient.addresses} />
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={patient.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.contacts")}>
        <ViewList
          items={patient.contacts.map((contact, index) => (
            <div key={index} className="rounded-md border p-3">
              <ViewGrid>
                <ViewField label={t("contacts.relationship.title")}>
                  <ViewConcepts values={contact.relationships} />
                </ViewField>
                <ViewField label={t("contacts.name")}>
                  <ViewHumanName value={contact.name} />
                </ViewField>
                <ViewField label={t("contacts.telecom")}>
                  <ViewContactPoints values={contact.telecoms} />
                </ViewField>
                <ViewField label={t("contacts.address")}>
                  <ViewAddress value={contact.address} />
                </ViewField>
                <ViewField label={t("contacts.gender")}>{gender(contact.gender)}</ViewField>
                <ViewField label={t("contacts.organization")}>
                  <ViewReference value={contact.organization} />
                </ViewField>
                <ViewField label={t("contacts.period")}>
                  <ViewPeriod value={contact.period} />
                </ViewField>
              </ViewGrid>
            </div>
          ))}
        />
      </ViewSection>
      <ViewSection title={t("tabs.languages")}>
        <ViewList
          items={patient.communications.map((row, index) => (
            <span key={index}>
              <ViewConcept value={row.language} />
              {row.preferred ? <span className="text-muted-foreground"> · {t("languages.preferred")}</span> : null}
            </span>
          ))}
        />
      </ViewSection>
      <ViewSection title={t("tabs.care")}>
        <ViewGrid>
          <ViewField label={t("care.generalPractitioners.title")} wide>
            <ViewReferences values={patient.generalPractitioners} />
          </ViewField>
          <ViewField label={t("care.managingOrganization")} wide>
            <ViewReference value={patient.managingOrganization} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.links")}>
        <ViewList
          items={patient.links.map((link, index) => (
            <span key={index}>
              <ViewReference value={link.other} />
              <span className="ms-1.5 text-muted-foreground">{link.type}</span>
            </span>
          ))}
        />
      </ViewSection>
    </div>
  );
}
