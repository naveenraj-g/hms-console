"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvailabilityFields, ConceptListField, ContactPointFields, IdentifierFields, PeriodFields, ReferenceField, ReferenceListField, RowList } from "@/modules/shared/client/fhir";
import { FormSwitch, useErrorTab } from "@/modules/shared/client/forms";
import { emptyContactPoint, emptyIdentifier } from "@/modules/shared/entities/fhir";
import type { TPractitionerRoleForm } from "../../../entities/practitioner-role";

const RESOURCE = "PractitionerRole";

type TabId = "basic" | "where" | "telecom" | "identifiers" | "availability";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof TPractitionerRoleForm)[]> = {
  basic: ["active", "practitioner", "organization", "period", "codes", "specialties"],
  where: ["locations", "healthcareServices", "endpoints"],
  telecom: ["telecoms"],
  identifiers: ["identifiers"],
  availability: ["availableTimes", "notAvailable", "availabilityExceptions"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a PractitionerRole, in tabs, shared by the create and edit forms. All tabs stay mounted so
 * every field exists for validation and for server errors; a rejected submit opens the first tab with a problem.
 */
export function PractitionerRoleFormFields({ form, serverError }: { form: UseFormReturn<TPractitionerRoleForm>; serverError: unknown }) {
  const t = useTranslations("administration.practitionerRoles.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const telecoms = useFieldArray({ control, name: "telecoms" });
  const identifiers = useFieldArray({ control, name: "identifiers" });
  const watched = useWatch({ control });

  const size = (...lists: (readonly unknown[] | undefined)[]) => lists.reduce<number>((sum, list) => sum + (list?.length ?? 0), 0);
  const counts: Record<TabId, number> = {
    basic: size(watched.codes, watched.specialties),
    where: size(watched.locations, watched.healthcareServices, watched.endpoints),
    telecom: telecoms.fields.length,
    identifiers: identifiers.fields.length,
    availability: size(watched.availableTimes, watched.notAvailable),
  };
  const withErrors = useErrorTab(TAB_ORDER, TAB_FIELDS, formState, serverError, setTab);

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as TabId)}>
      <TabsList variant="line" className="h-auto! w-full flex-wrap justify-start" aria-label={t("tabs.label")}>
        {TAB_ORDER.map((id) => (
          <TabsTrigger key={id} value={id} className="h-auto! flex-none gap-2 py-1.5">
            {t(`tabs.${id}`)}
            {counts[id] > 0 ? <Badge variant="secondary">{counts[id]}</Badge> : null}
            {withErrors.has(id) ? (
              <>
                <span aria-hidden="true" className="size-2 rounded-full bg-destructive" />
                <span className="sr-only">{t("tabs.needsAttention")}</span>
              </>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="basic" keepMounted className="space-y-6 pt-4">
        <FormSwitch control={control} name="active" label={t("basic.active")} description={t("basic.activeHelp")} />
        <ReferenceField control={control} name="practitioner" label={t("basic.practitioner")} description={t("basic.practitionerHelp")} endpoint="/api/administration/practitioners/search" />
        <ReferenceField control={control} name="organization" label={t("basic.organization")} description={t("basic.organizationHelp")} endpoint="/api/administration/organizations/search" />
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-medium">{t("basic.period")}</legend>
          <p className="text-sm text-muted-foreground">{t("basic.periodHelp")}</p>
          <PeriodFields control={control} base="period" />
        </fieldset>
        <ConceptListField control={control} name="codes" resource={RESOURCE} field="code" title={t("codes.title")} help={t("codes.help")} add={t("codes.add")} />
        <ConceptListField control={control} name="specialties" resource={RESOURCE} field="specialty" title={t("specialties.title")} help={t("specialties.help")} add={t("specialties.add")} />
      </TabsContent>

      <TabsContent value="where" keepMounted className="space-y-6 pt-4">
        <ReferenceListField control={control} name="locations" endpoint="/api/administration/locations/search" title={t("locations.title")} help={t("locations.help")} add={t("locations.add")} />
        <ReferenceListField control={control} name="healthcareServices" endpoint="/api/administration/healthcare-services/search" title={t("healthcareServices.title")} help={t("healthcareServices.help")} add={t("healthcareServices.add")} />
        <ReferenceListField control={control} name="endpoints" endpoint="/api/administration/endpoints/search" title={t("endpoints.title")} help={t("endpoints.help")} add={t("endpoints.add")} />
      </TabsContent>

      <TabsContent value="telecom" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("telecom.help")}</p>
        <RowList rows={telecoms.fields} addLabel={t("telecom.add")} onAdd={() => telecoms.append(emptyContactPoint())} onRemove={telecoms.remove}>
          {(index) => <ContactPointFields control={control} base={`telecoms.${index}`} resource={RESOURCE} element="telecom" />}
        </RowList>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("identifiers.help")}</p>
        <RowList rows={identifiers.fields} addLabel={t("identifiers.add")} onAdd={() => identifiers.append(emptyIdentifier())} onRemove={identifiers.remove}>
          {(index) => <IdentifierFields control={control} base={`identifiers.${index}`} resource={RESOURCE} element="identifier" />}
        </RowList>
      </TabsContent>

      <TabsContent value="availability" keepMounted className="space-y-6 pt-4">
        <AvailabilityFields control={control} />
      </TabsContent>
    </Tabs>
  );
}
