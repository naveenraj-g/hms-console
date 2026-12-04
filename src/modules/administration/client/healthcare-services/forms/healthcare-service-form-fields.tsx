"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvailabilityFields, ConceptListField, ContactPointFields, IdentifierFields, ReferenceField, ReferenceListField, RowList } from "@/modules/shared/client/fhir";
import { FormConcept, FormInput, FormSwitch, FormTextarea, useErrorTab } from "@/modules/shared/client/forms";
import { emptyContactPoint, emptyIdentifier } from "@/modules/shared/entities/fhir";
import { emptyEligibility, type THealthcareServiceForm } from "../../../entities/healthcare-service";

const RESOURCE = "HealthcareService";

type TabId = "basic" | "classification" | "access" | "locations" | "identifiers" | "telecom" | "availability" | "endpoints";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof THealthcareServiceForm)[]> = {
  basic: ["name", "active", "appointmentRequired", "providedBy", "comment", "extraDetails"],
  classification: ["categories", "types", "specialties", "programs", "characteristics"],
  access: ["communications", "referralMethods", "serviceProvisionCodes", "eligibility"],
  locations: ["locations", "coverageAreas"],
  identifiers: ["identifiers"],
  telecom: ["telecoms"],
  availability: ["availableTimes", "notAvailable", "availabilityExceptions"],
  endpoints: ["endpoints"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

type ConceptListName = "categories" | "types" | "specialties" | "programs" | "characteristics" | "communications" | "referralMethods" | "serviceProvisionCodes";

/**
 * Every field of a HealthcareService, in tabs, shared by the create and edit forms. All tabs stay mounted so
 * every field exists for validation and for server errors; a rejected submit opens the first tab with a problem.
 */
export function HealthcareServiceFormFields({ form, serverError }: { form: UseFormReturn<THealthcareServiceForm>; serverError: unknown }) {
  const t = useTranslations("administration.healthcareServices.form");
  const { control, formState, watch } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const identifiers = useFieldArray({ control, name: "identifiers" });
  const telecoms = useFieldArray({ control, name: "telecoms" });
  const eligibility = useFieldArray({ control, name: "eligibility" });

  // Entries per tab, shown as a badge on the tab.
  const count = (...names: (keyof THealthcareServiceForm)[]) => names.reduce((sum, name) => sum + ((watch(name) as unknown[] | undefined)?.length ?? 0), 0);
  const counts: Record<TabId, number> = {
    basic: 0,
    classification: count("categories", "types", "specialties", "programs", "characteristics"),
    access: count("communications", "referralMethods", "serviceProvisionCodes", "eligibility"),
    locations: count("locations", "coverageAreas"),
    identifiers: identifiers.fields.length,
    telecom: telecoms.fields.length,
    availability: count("availableTimes", "notAvailable"),
    endpoints: count("endpoints"),
  };
  const withErrors = useErrorTab(TAB_ORDER, TAB_FIELDS, formState, serverError, setTab);

  const concept = (name: ConceptListName, field: string, key: ConceptListName) => (
    <ConceptListField control={control} name={name} resource={RESOURCE} field={field} title={t(`${key}.title`)} help={t(`${key}.help`)} add={t(`${key}.add`)} />
  );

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
        <FormInput control={control} name="name" label={t("basic.name")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSwitch control={control} name="active" label={t("basic.active")} description={t("basic.activeHelp")} />
          <FormSwitch control={control} name="appointmentRequired" label={t("basic.appointmentRequired")} description={t("basic.appointmentRequiredHelp")} />
        </div>
        <ReferenceField control={control} name="providedBy" label={t("basic.providedBy")} description={t("basic.providedByHelp")} endpoint="/api/administration/organizations/search" />
        <FormTextarea control={control} name="comment" label={t("basic.comment")} description={t("basic.commentHelp")} />
        <FormTextarea control={control} name="extraDetails" label={t("basic.extraDetails")} description={t("basic.extraDetailsHelp")} />
      </TabsContent>

      <TabsContent value="classification" keepMounted className="space-y-6 pt-4">
        {concept("categories", "category", "categories")}
        {concept("types", "type", "types")}
        {concept("specialties", "specialty", "specialties")}
        {concept("programs", "program", "programs")}
        {concept("characteristics", "characteristic", "characteristics")}
      </TabsContent>

      <TabsContent value="access" keepMounted className="space-y-6 pt-4">
        {concept("communications", "communication", "communications")}
        {concept("referralMethods", "referralMethod", "referralMethods")}
        {concept("serviceProvisionCodes", "serviceProvisionCode", "serviceProvisionCodes")}
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("eligibility.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("eligibility.help")}</p>
          <RowList rows={eligibility.fields} addLabel={t("eligibility.add")} onAdd={() => eligibility.append(emptyEligibility())} onRemove={eligibility.remove}>
            {(index) => (
              <div className="space-y-4">
                <FormConcept control={control} name={`eligibility.${index}.code`} label={t("eligibility.code")} resource={RESOURCE} field="eligibility.code" />
                <FormTextarea control={control} name={`eligibility.${index}.comment`} label={t("eligibility.comment")} />
              </div>
            )}
          </RowList>
        </div>
      </TabsContent>

      <TabsContent value="locations" keepMounted className="space-y-6 pt-4">
        <ReferenceListField control={control} name="locations" endpoint="/api/administration/locations/search" title={t("locations.title")} help={t("locations.help")} add={t("locations.add")} />
        <ReferenceListField control={control} name="coverageAreas" endpoint="/api/administration/locations/search" title={t("coverageAreas.title")} help={t("coverageAreas.help")} add={t("coverageAreas.add")} />
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("identifiers.help")}</p>
        <RowList rows={identifiers.fields} addLabel={t("identifiers.add")} onAdd={() => identifiers.append(emptyIdentifier())} onRemove={identifiers.remove}>
          {(index) => <IdentifierFields control={control} base={`identifiers.${index}`} resource={RESOURCE} element="identifier" />}
        </RowList>
      </TabsContent>

      <TabsContent value="telecom" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("telecom.help")}</p>
        <RowList rows={telecoms.fields} addLabel={t("telecom.add")} onAdd={() => telecoms.append(emptyContactPoint())} onRemove={telecoms.remove}>
          {(index) => <ContactPointFields control={control} base={`telecoms.${index}`} resource={RESOURCE} element="telecom" />}
        </RowList>
      </TabsContent>

      <TabsContent value="availability" keepMounted className="space-y-6 pt-4">
        <AvailabilityFields control={control} />
      </TabsContent>

      <TabsContent value="endpoints" keepMounted className="space-y-4 pt-4">
        <ReferenceListField control={control} name="endpoints" endpoint="/api/administration/endpoints/search" title={t("endpoints.title")} help={t("endpoints.help")} add={t("endpoints.add")} />
      </TabsContent>
    </Tabs>
  );
}
