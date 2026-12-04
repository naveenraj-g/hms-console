"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type Control, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressFields, ContactPointFields, HumanNameFields, IdentifierFields, ReferenceField, RowList } from "@/modules/shared/client/fhir";
import { FormConcept, FormInput, FormSwitch } from "@/modules/shared/client/forms";
import { emptyCodeableConcept, emptyContactPoint, emptyIdentifier, emptyAddress, emptyReference } from "@/modules/shared/entities/fhir";
import { emptyOrganizationContact, type TOrganizationForm } from "../../../entities/organization";

const RESOURCE = "Organization";

type TabId = "basic" | "names" | "identifiers" | "telecom" | "addresses" | "contacts" | "endpoints";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof TOrganizationForm)[]> = {
  basic: ["name", "active", "types", "partOf"],
  names: ["aliases"],
  identifiers: ["identifiers"],
  telecom: ["telecoms"],
  addresses: ["addresses"],
  contacts: ["contacts"],
  endpoints: ["endpoints"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of an Organization, in tabs, shared by the create and edit forms. All tabs stay mounted,
 * so every field exists for validation and for server errors; a failed submit opens the first tab that has a problem,
 * and each tab shows how many entries it holds and whether it needs attention.
 *
 * `selfReference` is "Organization/<id>" when editing, so the record is not offered as its own parent.
 */
export function OrganizationFormFields({
  form,
  selfReference,
  serverError,
}: {
  form: UseFormReturn<TOrganizationForm>;
  selfReference?: string;
  /** The failure the server answered with (null when none): a new one opens the tab with the problem. */
  serverError: unknown;
}) {
  const t = useTranslations("administration.organizations.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const types = useFieldArray({ control, name: "types" });
  const aliases = useFieldArray({ control, name: "aliases" });
  const identifiers = useFieldArray({ control, name: "identifiers" });
  const telecoms = useFieldArray({ control, name: "telecoms" });
  const addresses = useFieldArray({ control, name: "addresses" });
  const contacts = useFieldArray({ control, name: "contacts" });
  const endpoints = useFieldArray({ control, name: "endpoints" });

  const counts: Record<TabId, number> = {
    basic: types.fields.length,
    names: aliases.fields.length,
    identifiers: identifiers.fields.length,
    telecom: telecoms.fields.length,
    addresses: addresses.fields.length,
    contacts: contacts.fields.length,
    endpoints: endpoints.fields.length,
  };
  const withErrors = new Set(TAB_ORDER.filter((id) => TAB_FIELDS[id].some((field) => formState.errors[field])));

  // After a rejected submit (in the browser or on the server), show the first tab that has a problem. Done
  // while rendering (React's "adjust state when a value changes" pattern), not in an effect, and only when a
  // submit finishes, so the user's own tab changes are never overridden.
  const [seen, setSeen] = useState({ submitCount: formState.submitCount, serverError });
  if (seen.submitCount !== formState.submitCount || seen.serverError !== serverError) {
    setSeen({ submitCount: formState.submitCount, serverError });
    const first = TAB_ORDER.find((id) => withErrors.has(id));
    if (first) setTab(first);
  }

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
        <FormInput control={control} name="name" label={t("basic.name")} />
        <FormSwitch control={control} name="active" label={t("basic.active")} description={t("basic.activeHelp")} />
        <ReferenceField control={control} name="partOf" label={t("basic.partOf")} description={t("basic.partOfHelp")} endpoint="/api/administration/organizations/search" excludeReference={selfReference} />
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("basic.types")}</h3>
          <p className="text-sm text-muted-foreground">{t("basic.typesHelp")}</p>
          <RowList rows={types.fields} addLabel={t("basic.addType")} onAdd={() => types.append(emptyCodeableConcept())} onRemove={types.remove}>
            {(index) => <FormConcept control={control} name={`types.${index}`} label={t("basic.type")} resource={RESOURCE} field="type" />}
          </RowList>
        </div>
      </TabsContent>

      <TabsContent value="names" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("names.help")}</p>
        <RowList rows={aliases.fields} addLabel={t("names.add")} onAdd={() => aliases.append({ value: "" })} onRemove={aliases.remove}>
          {(index) => <FormInput control={control} name={`aliases.${index}.value`} label={t("names.name")} />}
        </RowList>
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

      <TabsContent value="addresses" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("addresses.help")}</p>
        <RowList rows={addresses.fields} addLabel={t("addresses.add")} onAdd={() => addresses.append(emptyAddress())} onRemove={addresses.remove}>
          {(index) => <AddressFields control={control} base={`addresses.${index}`} resource={RESOURCE} element="address" />}
        </RowList>
      </TabsContent>

      <TabsContent value="contacts" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("contacts.help")}</p>
        <RowList rows={contacts.fields} addLabel={t("contacts.add")} onAdd={() => contacts.append(emptyOrganizationContact())} onRemove={contacts.remove}>
          {(index) => <ContactPersonFields control={control} index={index} />}
        </RowList>
      </TabsContent>

      <TabsContent value="endpoints" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("endpoints.help")}</p>
        <RowList rows={endpoints.fields} addLabel={t("endpoints.add")} onAdd={() => endpoints.append(emptyReference())} onRemove={endpoints.remove}>
          {(index) => <ReferenceField control={control} name={`endpoints.${index}`} label={t("endpoints.endpoint")} endpoint="/api/administration/endpoints/search" />}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}

/** One contact person: purpose, name, their own list of contact details, and an address. */
function ContactPersonFields({ control, index }: { control: Control<TOrganizationForm>; index: number }) {
  const t = useTranslations("administration.organizations.form.contacts");
  const base = `contacts.${index}` as const;
  const telecoms = useFieldArray({ control, name: `contacts.${index}.telecoms` });

  return (
    <div className="space-y-6">
      <FormConcept control={control} name={`${base}.purpose`} label={t("purpose")} resource={RESOURCE} field="contact.purpose" />
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">{t("name")}</legend>
        <HumanNameFields control={control} base={`${base}.name`} resource={RESOURCE} element="contact.name" />
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">{t("telecom")}</legend>
        <RowList rows={telecoms.fields} addLabel={t("addTelecom")} onAdd={() => telecoms.append(emptyContactPoint())} onRemove={telecoms.remove}>
          {(row) => <ContactPointFields control={control} base={`${base}.telecoms.${row}`} resource={RESOURCE} element="contact.telecom" />}
        </RowList>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">{t("address")}</legend>
        <AddressFields control={control} base={`${base}.address`} resource={RESOURCE} element="contact.address" />
      </fieldset>
    </div>
  );
}
