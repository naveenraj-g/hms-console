"use client";

import { useTranslations } from "next-intl";
import {
  ViewActive,
  ViewAddress,
  ViewAddresses,
  ViewConcepts,
  ViewContactPoints,
  ViewField,
  ViewGrid,
  ViewHumanName,
  ViewIdentifiers,
  ViewList,
  ViewReference,
  ViewReferences,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import type { Organization } from "../../../entities/organization";

/** The read-only "Details" tab of an organization's quick view: the same sections as the form's tabs. */
export function OrganizationDetails({ organization }: { organization: Organization }) {
  const t = useTranslations("administration.organizations.form");

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.name")}>{organization.name}</ViewField>
          <ViewField label={t("basic.active")}>
            <ViewActive active={organization.active} />
          </ViewField>
          <ViewField label={t("basic.types")} wide>
            <ViewConcepts values={organization.types} />
          </ViewField>
          <ViewField label={t("basic.partOf")} wide>
            <ViewReference value={organization.partOf} />
          </ViewField>
          <ViewField label={t("tabs.names")} wide>
            <ViewList items={organization.aliases.map((alias) => alias.value)} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={organization.identifiers} />
      </ViewSection>
      <ViewSection title={t("tabs.telecom")}>
        <ViewContactPoints values={organization.telecoms} />
      </ViewSection>
      <ViewSection title={t("tabs.addresses")}>
        <ViewAddresses values={organization.addresses} />
      </ViewSection>
      <ViewSection title={t("tabs.contacts")}>
        <ViewList
          items={organization.contacts.map((contact, index) => (
            <div key={index} className="space-y-1 rounded-md border p-3">
              <ViewGrid>
                <ViewField label={t("contacts.purpose")}>
                  <ViewConcepts values={[contact.purpose]} />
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
              </ViewGrid>
            </div>
          ))}
        />
      </ViewSection>
      <ViewSection title={t("tabs.endpoints")}>
        <ViewReferences values={organization.endpoints} />
      </ViewSection>
    </div>
  );
}
