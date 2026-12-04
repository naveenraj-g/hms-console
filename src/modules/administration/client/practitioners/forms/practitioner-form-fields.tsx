"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type Control, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressFields, ConceptListField, ContactPointFields, HumanNameFields, IdentifierFields, PeriodFields, ReferenceField, RowList } from "@/modules/shared/client/fhir";
import { FormCode, FormConcept, FormInput, FormSwitch, useErrorTab } from "@/modules/shared/client/forms";
import { emptyAddress, emptyContactPoint, emptyHumanName, emptyIdentifier } from "@/modules/shared/entities/fhir";
import { emptyQualification, type TPractitionerForm } from "../../../entities/practitioner";

const RESOURCE = "Practitioner";

type TabId = "basic" | "names" | "telecom" | "addresses" | "identifiers" | "qualifications" | "languages";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof TPractitionerForm)[]> = {
  basic: ["active", "gender", "birthDate"],
  names: ["names"],
  telecom: ["telecoms"],
  addresses: ["addresses"],
  identifiers: ["identifiers"],
  qualifications: ["qualifications"],
  languages: ["communications"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a Practitioner, in tabs, shared by the create and edit forms. All tabs stay mounted so every
 * field exists for validation and for server errors; a rejected submit opens the first tab with a problem.
 */
export function PractitionerFormFields({ form, serverError }: { form: UseFormReturn<TPractitionerForm>; serverError: unknown }) {
  const t = useTranslations("administration.practitioners.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const names = useFieldArray({ control, name: "names" });
  const telecoms = useFieldArray({ control, name: "telecoms" });
  const addresses = useFieldArray({ control, name: "addresses" });
  const identifiers = useFieldArray({ control, name: "identifiers" });
  const qualifications = useFieldArray({ control, name: "qualifications" });
  const languages = useWatch({ control, name: "communications" });

  const counts: Record<TabId, number> = {
    basic: 0,
    names: names.fields.length,
    telecom: telecoms.fields.length,
    addresses: addresses.fields.length,
    identifiers: identifiers.fields.length,
    qualifications: qualifications.fields.length,
    languages: languages?.length ?? 0,
  };
  const withErrors = useErrorTab(TAB_ORDER, TAB_FIELDS, formState, serverError, setTab);

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as TabId)}>
      <TabsList variant="line" className="h-auto! w-full flex-wrap justify-start" aria-label={t("tabs.label")}>
        {TAB_ORDER.map((id) => (
          <TabsTrigger key={id} value={id} className="gap-2">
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormCode control={control} name="gender" label={t("basic.gender")} resource={RESOURCE} field="gender" />
          <FormInput control={control} name="birthDate" label={t("basic.birthDate")} description={t("basic.birthDateHelp")} placeholder="1980-05-17" />
        </div>
      </TabsContent>

      <TabsContent value="names" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("names.help")}</p>
        <RowList rows={names.fields} addLabel={t("names.add")} onAdd={() => names.append(emptyHumanName())} onRemove={names.remove}>
          {(index) => <HumanNameFields control={control} base={`names.${index}`} resource={RESOURCE} element="name" />}
        </RowList>
      </TabsContent>

      <TabsContent value="telecom" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("telecom.help")}</p>
        <RowList rows={telecoms.fields} addLabel={t("telecom.add")} onAdd={() => telecoms.append(emptyContactPoint())} onRemove={telecoms.remove}>
          {(index) => <ContactPointFields control={control} base={`telecoms.${index}`} resource={RESOURCE} element="telecom" />}
        </RowList>
      </TabsContent>

      <TabsContent value="addresses" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("addresses.help")}</p>
        <RowList rows={addresses.fields} addLabel={t("addresses.add")} onAdd={() => addresses.append(emptyAddress())} onRemove={addresses.remove}>
          {(index) => <AddressFields control={control} base={`addresses.${index}`} resource={RESOURCE} element="address" />}
        </RowList>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("identifiers.help")}</p>
        <RowList rows={identifiers.fields} addLabel={t("identifiers.add")} onAdd={() => identifiers.append(emptyIdentifier())} onRemove={identifiers.remove}>
          {(index) => <IdentifierFields control={control} base={`identifiers.${index}`} resource={RESOURCE} element="identifier" />}
        </RowList>
      </TabsContent>

      <TabsContent value="qualifications" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("qualifications.help")}</p>
        <RowList rows={qualifications.fields} addLabel={t("qualifications.add")} onAdd={() => qualifications.append(emptyQualification())} onRemove={qualifications.remove}>
          {(index) => <QualificationFields control={control} index={index} />}
        </RowList>
      </TabsContent>

      <TabsContent value="languages" keepMounted className="space-y-4 pt-4">
        <ConceptListField control={control} name="communications" resource={RESOURCE} field="communication" title={t("languages.title")} help={t("languages.help")} add={t("languages.add")} />
      </TabsContent>
    </Tabs>
  );
}

/** One qualification: what it is, who issued it, when it is valid, and its own identifiers (a licence number...). */
function QualificationFields({ control, index }: { control: Control<TPractitionerForm>; index: number }) {
  const t = useTranslations("administration.practitioners.form.qualifications");
  const identifiers = useFieldArray({ control, name: `qualifications.${index}.identifiers` });

  return (
    <div className="space-y-4">
      <FormConcept control={control} name={`qualifications.${index}.code`} label={t("code")} resource={RESOURCE} field="qualification.code" />
      <ReferenceField control={control} name={`qualifications.${index}.issuer`} label={t("issuer")} description={t("issuerHelp")} endpoint="/api/administration/organizations/search" />
      <PeriodFields control={control} base={`qualifications.${index}.period`} />
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{t("identifiers")}</h4>
        <RowList rows={identifiers.fields} addLabel={t("addIdentifier")} onAdd={() => identifiers.append(emptyIdentifier())} onRemove={identifiers.remove}>
          {(row) => <IdentifierFields control={control} base={`qualifications.${index}.identifiers.${row}`} resource={RESOURCE} element="qualification.identifier" />}
        </RowList>
      </div>
    </div>
  );
}
