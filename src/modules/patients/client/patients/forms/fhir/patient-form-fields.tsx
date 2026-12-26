"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type Control, type UseFormReturn } from "react-hook-form";
import { MailIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressFields, ConceptListField, ContactPointFields, HumanNameFields, IdentifierFields, PeriodFields, ReferenceField, ReferenceListField, RowList } from "@/modules/shared/client/fhir";
import { FormCode, FormConcept, FormDateTime, FormInput, FormSelect, FormSwitch, useErrorTab } from "@/modules/shared/client/forms";
import { emptyContactPoint, emptyHumanName, emptyAddress, emptyIdentifier } from "@/modules/shared/entities/fhir";
import { emptyPatientCommunication, emptyPatientContact, emptyPatientLink, type TPatientForm } from "../../../../entities/patient";

const RESOURCE = "Patient";

type TabId = "basic" | "names" | "telecom" | "addresses" | "identifiers" | "contacts" | "languages" | "care" | "links";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof TPatientForm)[]> = {
  basic: ["active", "gender", "birthDate", "deceased", "deceasedDateTime", "multipleBirth", "birthOrder", "maritalStatus"],
  names: ["names"],
  telecom: ["telecoms"],
  addresses: ["addresses"],
  identifiers: ["identifiers"],
  contacts: ["contacts"],
  languages: ["communications"],
  care: ["generalPractitioners", "managingOrganization"],
  links: ["links"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a Patient, in tabs, shared by the create and edit forms. All tabs stay mounted so every field
 * exists for validation and for server errors; a rejected submit opens the first tab with a problem.
 */
export function PatientFormFields({ form, serverError }: { form: UseFormReturn<TPatientForm>; serverError: unknown }) {
  const t = useTranslations("patients.patients.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const names = useFieldArray({ control, name: "names" });
  const telecoms = useFieldArray({ control, name: "telecoms" });
  const addresses = useFieldArray({ control, name: "addresses" });
  const identifiers = useFieldArray({ control, name: "identifiers" });
  const contacts = useFieldArray({ control, name: "contacts" });
  const communications = useFieldArray({ control, name: "communications" });
  const links = useFieldArray({ control, name: "links" });
  const watched = useWatch({ control });
  const deceased = watched.deceased;
  const multipleBirth = watched.multipleBirth;

  const counts: Record<TabId, number> = {
    basic: 0,
    names: names.fields.length,
    telecom: telecoms.fields.length,
    addresses: addresses.fields.length,
    identifiers: identifiers.fields.length,
    contacts: contacts.fields.length,
    languages: communications.fields.length,
    care: watched.generalPractitioners?.length ?? 0,
    links: links.fields.length,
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormCode control={control} name="gender" label={t("basic.gender")} resource={RESOURCE} field="gender" />
          <FormDateTime control={control} name="birthDate" mode="date" label={t("basic.birthDate")} />
          <FormConcept control={control} name="maritalStatus" label={t("basic.maritalStatus")} resource={RESOURCE} field="maritalStatus" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelect control={control} name="multipleBirth" label={t("basic.multipleBirth")} description={t("basic.multipleBirthHelp")}>
            <NativeSelectOption value="">{t("basic.notRecorded")}</NativeSelectOption>
            <NativeSelectOption value="no">{t("basic.no")}</NativeSelectOption>
            <NativeSelectOption value="yes">{t("basic.yes")}</NativeSelectOption>
          </FormSelect>
          {multipleBirth === "yes" ? <FormInput control={control} name="birthOrder" label={t("basic.birthOrder")} description={t("basic.birthOrderHelp")} /> : null}
        </div>
        <FormSwitch control={control} name="deceased" label={t("basic.deceased")} description={t("basic.deceasedHelp")} />
        {deceased ? <FormDateTime control={control} name="deceasedDateTime" label={t("basic.deceasedDateTime")} description={t("basic.deceasedDateTimeHelp")} /> : null}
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
        {/* A shortcut for the commonest second detail: a row already set to the email system. */}
        <Button type="button" variant="outline" size="sm" onClick={() => telecoms.append({ ...emptyContactPoint(), system: "email" })}>
          <MailIcon aria-hidden="true" />
          {t("telecom.addEmail")}
        </Button>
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

      <TabsContent value="contacts" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("contacts.help")}</p>
        <RowList rows={contacts.fields} addLabel={t("contacts.add")} onAdd={() => contacts.append(emptyPatientContact())} onRemove={contacts.remove}>
          {(index) => <ContactFields control={control} index={index} />}
        </RowList>
      </TabsContent>

      <TabsContent value="languages" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("languages.help")}</p>
        <RowList rows={communications.fields} addLabel={t("languages.add")} onAdd={() => communications.append(emptyPatientCommunication())} onRemove={communications.remove}>
          {(index) => (
            <div className="space-y-4">
              <FormConcept control={control} name={`communications.${index}.language`} label={t("languages.language")} resource={RESOURCE} field="communication.language" />
              <FormSwitch control={control} name={`communications.${index}.preferred`} label={t("languages.preferred")} />
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="care" keepMounted className="space-y-6 pt-4">
        <ReferenceListField control={control} name="generalPractitioners" endpoint="/api/administration/practitioners/search" title={t("care.generalPractitioners.title")} help={t("care.generalPractitioners.help")} add={t("care.generalPractitioners.add")} />
        <ReferenceField control={control} name="managingOrganization" label={t("care.managingOrganization")} description={t("care.managingOrganizationHelp")} endpoint="/api/administration/organizations/search" />
      </TabsContent>

      <TabsContent value="links" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("links.help")}</p>
        <RowList rows={links.fields} addLabel={t("links.add")} onAdd={() => links.append(emptyPatientLink())} onRemove={links.remove}>
          {(index) => (
            <div className="space-y-4">
              <ReferenceField control={control} name={`links.${index}.other`} label={t("links.other")} endpoint="/api/patients/patients/search" />
              <FormCode control={control} name={`links.${index}.type`} label={t("links.type")} resource={RESOURCE} field="link.type" />
            </div>
          )}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}

/** One contact person (next of kin, guardian...): relationship, name, ways to reach them, address and the period it applies. */
function ContactFields({ control, index }: { control: Control<TPatientForm>; index: number }) {
  const t = useTranslations("patients.patients.form.contacts");
  const telecoms = useFieldArray({ control, name: `contacts.${index}.telecoms` });

  return (
    <div className="space-y-6">
      <ConceptListField control={control} name={`contacts.${index}.relationships`} resource={RESOURCE} field="contact.relationship" title={t("relationship.title")} help={t("relationship.help")} add={t("relationship.add")} />
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{t("name")}</h4>
        <HumanNameFields control={control} base={`contacts.${index}.name`} resource={RESOURCE} element="contact.name" />
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{t("telecom")}</h4>
        <RowList rows={telecoms.fields} addLabel={t("addTelecom")} onAdd={() => telecoms.append(emptyContactPoint())} onRemove={telecoms.remove}>
          {(row) => <ContactPointFields control={control} base={`contacts.${index}.telecoms.${row}`} resource={RESOURCE} element="contact.telecom" />}
        </RowList>
      </div>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{t("address")}</h4>
        <AddressFields control={control} base={`contacts.${index}.address`} resource={RESOURCE} element="contact.address" />
      </div>
      <FormCode control={control} name={`contacts.${index}.gender`} label={t("gender")} resource={RESOURCE} field="contact.gender" />
      <ReferenceField control={control} name={`contacts.${index}.organization`} label={t("organization")} endpoint="/api/administration/organizations/search" />
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{t("period")}</h4>
        <PeriodFields control={control} base={`contacts.${index}.period`} />
      </div>
    </div>
  );
}
