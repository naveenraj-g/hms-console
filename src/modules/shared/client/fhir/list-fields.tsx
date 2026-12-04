"use client";

import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type ArrayPath, type Control, type FieldArray, type FieldPath, type FieldValues } from "react-hook-form";
import { FormConcept, FormInput, FormSwitch, FormTextarea } from "@/modules/shared/client/forms";
import { emptyCodeableConcept, emptyPeriod, emptyReference } from "@/modules/shared/entities/fhir";
import { DaysOfWeekField } from "./days-of-week-field";
import { PeriodFields } from "./datatype-fields";
import { path } from "./paths";
import { ReferenceField } from "./reference-field";
import { RowList } from "./row-list";

/**
 * Whole form sections that several resources share. Each takes the form `control` and the name of the list
 * in the form; the texts are given by the caller (they differ per resource), except for the availability
 * section, whose texts are shared (`fhirForm.availability`).
 */

/** A list of codeable concepts (a heading, a help text, and one searchable code picker per row). */
export function ConceptListField<T extends FieldValues>({
  control,
  name,
  resource,
  field,
  title,
  help,
  add,
}: {
  control: Control<T>;
  name: ArrayPath<T>;
  /** FHIR resource and element that tell which value set supplies the codes. */
  resource: string;
  field: string;
  title: string;
  help: string;
  add: string;
}) {
  const rows = useFieldArray({ control, name });
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{help}</p>
      <RowList rows={rows.fields} addLabel={add} onAdd={() => rows.append(emptyCodeableConcept() as FieldArray<T, ArrayPath<T>>)} onRemove={rows.remove}>
        {(index) => <FormConcept control={control} name={path<T>(name, index)} label={title} resource={resource} field={field} />}
      </RowList>
    </div>
  );
}

/** A list of links to other records (locations, endpoints...), each picked with search-as-you-type. */
export function ReferenceListField<T extends FieldValues>({
  control,
  name,
  endpoint,
  title,
  help,
  add,
}: {
  control: Control<T>;
  name: ArrayPath<T>;
  /** The GET route that searches the records (returns `{ items: [{ reference, name }] }`). */
  endpoint: string;
  title: string;
  help: string;
  add: string;
}) {
  const rows = useFieldArray({ control, name });
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{help}</p>
      <RowList rows={rows.fields} addLabel={add} onAdd={() => rows.append(emptyReference() as FieldArray<T, ArrayPath<T>>)} onRemove={rows.remove}>
        {(index) => <ReferenceField control={control} name={path<T>(name, index)} label={title} endpoint={endpoint} />}
      </RowList>
    </div>
  );
}

/**
 * The "when is it available" section of a resource that has `availableTimes`, `notAvailable` and
 * `availabilityExceptions` (HealthcareService, PractitionerRole): weekly times, closures and a note.
 */
export function AvailabilityFields<T extends FieldValues>({ control }: { control: Control<T> }) {
  const t = useTranslations("fhirForm.availability");
  const tn = useTranslations("fhirForm.notAvailable");
  const times = useFieldArray({ control, name: "availableTimes" as ArrayPath<T> });
  const closures = useFieldArray({ control, name: "notAvailable" as ArrayPath<T> });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{t("title")}</h3>
        <p className="text-sm text-muted-foreground">{t("help")}</p>
        <RowList
          rows={times.fields}
          addLabel={t("add")}
          onAdd={() => times.append({ daysOfWeek: [], allDay: false, startTime: "", endTime: "" } as FieldArray<T, ArrayPath<T>>)}
          onRemove={times.remove}
        >
          {(index) => <AvailableTimeRow control={control} index={index} />}
        </RowList>
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{tn("title")}</h3>
        <p className="text-sm text-muted-foreground">{tn("help")}</p>
        <RowList
          rows={closures.fields}
          addLabel={tn("add")}
          onAdd={() => closures.append({ description: "", during: emptyPeriod() } as FieldArray<T, ArrayPath<T>>)}
          onRemove={closures.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <FormInput control={control} name={path<T>("notAvailable", index, "description")} label={tn("reason")} />
              <PeriodFields control={control} base={path<T>("notAvailable", index, "during")} />
            </div>
          )}
        </RowList>
      </div>
      <FormTextarea control={control} name={"availabilityExceptions" as FieldPath<T>} label={t("exceptions")} description={t("exceptionsHelp")} />
    </div>
  );
}

/** One availability row: the days it applies to, then all day or a start and end time. */
function AvailableTimeRow<T extends FieldValues>({ control, index }: { control: Control<T>; index: number }) {
  const t = useTranslations("fhirForm.availability");
  const allDay = useWatch({ control, name: path<T>("availableTimes", index, "allDay") });

  return (
    <div className="space-y-4">
      <DaysOfWeekField control={control} name={path<T>("availableTimes", index, "daysOfWeek")} label={t("days")} />
      <FormSwitch control={control} name={path<T>("availableTimes", index, "allDay")} label={t("allDay")} />
      {allDay ? null : (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name={path<T>("availableTimes", index, "startTime")} type="time" label={t("start")} />
          <FormInput control={control} name={path<T>("availableTimes", index, "endTime")} type="time" label={t("end")} />
        </div>
      )}
    </div>
  );
}
