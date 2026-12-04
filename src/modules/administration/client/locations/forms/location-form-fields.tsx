"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddressFields, ContactPointFields, IdentifierFields, ReferenceField, RowList } from "@/modules/shared/client/fhir";
import { FormCode, FormCoding, FormConcept, FormInput, FormSwitch, FormTextarea, useErrorTab, useErrorText } from "@/modules/shared/client/forms";
import { emptyCodeableConcept, emptyContactPoint, emptyIdentifier, emptyReference } from "@/modules/shared/entities/fhir";
import { DAYS_OF_WEEK, emptyHours, type DayOfWeek, type TLocationForm } from "../../../entities/location";

const RESOURCE = "Location";

type TabId = "basic" | "names" | "identifiers" | "telecom" | "address" | "hours" | "endpoints";

/** Which form fields each tab holds, in tab order: used to count entries and to find the tab with a problem. */
const TAB_FIELDS: Record<TabId, (keyof TLocationForm)[]> = {
  basic: ["name", "status", "operationalStatus", "mode", "description", "types", "physicalType", "managingOrganization", "partOf"],
  names: ["aliases"],
  identifiers: ["identifiers"],
  telecom: ["telecoms"],
  address: ["address", "position"],
  hours: ["hours", "availabilityExceptions"],
  endpoints: ["endpoints"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a Location, in tabs, shared by the create and edit forms. All tabs stay mounted so every
 * field exists for validation and for server errors; a rejected submit opens the first tab with a problem.
 * `selfReference` is "Location/<id>" when editing, so the record is not offered as its own parent.
 */
export function LocationFormFields({ form, selfReference, serverError }: { form: UseFormReturn<TLocationForm>; selfReference?: string; serverError: unknown }) {
  const t = useTranslations("administration.locations.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const types = useFieldArray({ control, name: "types" });
  const aliases = useFieldArray({ control, name: "aliases" });
  const identifiers = useFieldArray({ control, name: "identifiers" });
  const telecoms = useFieldArray({ control, name: "telecoms" });
  const hours = useFieldArray({ control, name: "hours" });
  const endpoints = useFieldArray({ control, name: "endpoints" });

  const counts: Record<TabId, number> = {
    basic: types.fields.length,
    names: aliases.fields.length,
    identifiers: identifiers.fields.length,
    telecom: telecoms.fields.length,
    address: 0,
    hours: hours.fields.length,
    endpoints: endpoints.fields.length,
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
        <FormInput control={control} name="name" label={t("basic.name")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormCode control={control} name="status" label={t("basic.status")} resource={RESOURCE} field="status" />
          <FormCode control={control} name="mode" label={t("basic.mode")} description={t("basic.modeHelp")} resource={RESOURCE} field="mode" />
          <FormConcept control={control} name="physicalType" label={t("basic.physicalType")} description={t("basic.physicalTypeHelp")} resource={RESOURCE} field="physicalType" />
          <FormCoding control={control} name="operationalStatus" label={t("basic.operationalStatus")} description={t("basic.operationalStatusHelp")} resource={RESOURCE} field="operationalStatus" />
        </div>
        <FormTextarea control={control} name="description" label={t("basic.description")} />
        <ReferenceField control={control} name="managingOrganization" label={t("basic.managingOrganization")} description={t("basic.managingOrganizationHelp")} endpoint="/api/administration/organizations/search" />
        <ReferenceField control={control} name="partOf" label={t("basic.partOf")} description={t("basic.partOfHelp")} endpoint="/api/administration/locations/search" excludeReference={selfReference} />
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

      <TabsContent value="address" keepMounted className="space-y-6 pt-4">
        <p className="text-sm text-muted-foreground">{t("address.help")}</p>
        <AddressFields control={control} base="address" resource={RESOURCE} element="address" />
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-medium">{t("address.position")}</legend>
          <p className="text-sm text-muted-foreground">{t("address.positionHelp")}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormInput control={control} name="position.latitude" label={t("address.latitude")} placeholder="13.0827" />
            <FormInput control={control} name="position.longitude" label={t("address.longitude")} placeholder="80.2707" />
            <FormInput control={control} name="position.altitude" label={t("address.altitude")} />
          </div>
        </fieldset>
      </TabsContent>

      <TabsContent value="hours" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("hours.help")}</p>
        <RowList rows={hours.fields} addLabel={t("hours.add")} onAdd={() => hours.append(emptyHours())} onRemove={hours.remove}>
          {(index) => <HoursFields form={form} index={index} />}
        </RowList>
        <FormTextarea control={control} name="availabilityExceptions" label={t("hours.exceptions")} description={t("hours.exceptionsHelp")} />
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

/** One opening-hours row: the days it applies to, then all day or an opening and closing time. */
function HoursFields({ form, index }: { form: UseFormReturn<TLocationForm>; index: number }) {
  const t = useTranslations("administration.locations.form.hours");
  const { control, watch } = form;
  const allDay = watch(`hours.${index}.allDay`);

  return (
    <div className="space-y-4">
      <DaysField form={form} name={`hours.${index}.daysOfWeek`} label={t("days")} />
      <FormSwitch control={control} name={`hours.${index}.allDay`} label={t("allDay")} />
      {allDay ? null : (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name={`hours.${index}.openingTime`} type="time" label={t("opening")} />
          <FormInput control={control} name={`hours.${index}.closingTime`} type="time" label={t("closing")} />
        </div>
      )}
    </div>
  );
}

/** The seven weekdays as toggle buttons (pressed = the location is open that day). */
function DaysField({ form, name, label }: { form: UseFormReturn<TLocationForm>; name: `hours.${number}.daysOfWeek`; label: string }) {
  const t = useTranslations("administration.locations.form.hours.day");
  const text = useErrorText();

  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => {
        const selected = field.value as DayOfWeek[];
        const message = text.field(fieldState.error?.message);
        return (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel id={`field-${name.replace(/\./g, "-")}`}>{label}</FieldLabel>
            <div role="group" aria-labelledby={`field-${name.replace(/\./g, "-")}`} className="flex flex-wrap gap-1">
              {DAYS_OF_WEEK.map((day) => {
                const pressed = selected.includes(day);
                return (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant={pressed ? "default" : "outline"}
                    aria-pressed={pressed}
                    onClick={() => field.onChange(pressed ? selected.filter((d) => d !== day) : [...selected, day])}
                  >
                    {t(day)}
                  </Button>
                );
              })}
            </div>
            {message ? <FieldError errors={[{ message }]} /> : null}
            <FieldDescription className="sr-only">{label}</FieldDescription>
          </Field>
        );
      }}
    />
  );
}
