"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IdentifierFields, RowList } from "@/modules/shared/client/fhir";
import {
  FormConcept,
  FormInput,
  FormSelect,
  FormSwitch,
  useErrorTab,
} from "@/modules/shared/client/forms";
import { emptyIdentifier } from "@/modules/shared/entities/fhir";
import {
  MEDICATION_STATUSES,
  emptyMedicationIngredient,
  type TMedicationForm,
} from "../../../entities/medication";

const RESOURCE = "Medication";

/**
 * A unit's code (UCUM) is kept hidden so an edit does not strip it. It belongs to the unit the record had, so when the
 * unit is typed over, the old code and its system are dropped.
 */
function UnitCodeSync({ form, unit, code, system }: { form: UseFormReturn<TMedicationForm>; unit: string; code: string; system: string }) {
  const value = useWatch({ control: form.control, name: unit as never }) as unknown as string;
  const original = useRef(value);
  useEffect(() => {
    if (value === original.current) return;
    original.current = value;
    form.setValue(code as never, "" as never);
    form.setValue(system as never, "" as never);
  }, [value, form, code, system]);
  return null;
}

type TabId = "basic" | "ingredients" | "batch" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TMedicationForm)[]> = {
  basic: ["code", "status", "form", "manufacturer", "amount"],
  ingredients: ["ingredients"],
  batch: ["batch"],
  identifiers: ["identifier"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a Medication, in tabs, shared by the create and edit forms.
 */
export function MedicationFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TMedicationForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.medications");
  const f = useTranslations("administration.medications.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const ingredients = useFieldArray({ control, name: "ingredients" });
  const identifiers = useFieldArray({ control, name: "identifier" });

  const counts: Record<TabId, number> = {
    basic: 0,
    ingredients: ingredients.fields.length,
    batch: 0,
    identifiers: identifiers.fields.length,
  };
  const withErrors = useErrorTab(TAB_ORDER, TAB_FIELDS, formState, serverError, setTab);

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as TabId)}>
      <TabsList variant="line" className="h-auto! w-full flex-wrap justify-start" aria-label={f("tabs.label")}>
        {TAB_ORDER.map((id) => (
          <TabsTrigger key={id} value={id} className="h-auto! flex-none gap-2 py-1.5">
            {f(`tabs.${id}`)}
            {counts[id] > 0 ? <Badge variant="secondary">{counts[id]}</Badge> : null}
            {withErrors.has(id) ? (
              <>
                <span aria-hidden="true" className="size-2 rounded-full bg-destructive" />
                <span className="sr-only">{f("tabs.needsAttention")}</span>
              </>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="basic" keepMounted className="space-y-6 pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormConcept
            control={control}
            name="code"
            resource={RESOURCE}
            field="code"
            label={f("basic.code")}
            description={f("basic.codeHelp")}
          />
          <FormSelect control={control} name="status" label={f("basic.status")}>
            <option value="">{f("basic.noneOption")}</option>
            {MEDICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </FormSelect>
        </div>

        <FormConcept
          control={control}
          name="form"
          resource={RESOURCE}
          field="form"
          label={f("basic.form")}
          description={f("basic.formHelp")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            control={control}
            name="manufacturer.display"
            label={f("basic.manufacturerDisplay")}
            description={f("basic.manufacturerHelp")}
          />
          <FormInput
            control={control}
            name="manufacturer.reference"
            label={f("basic.manufacturerReference")}
            description={f("basic.manufacturerReferenceHelp")}
          />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("basic.amount")}</h3>
          <p className="text-sm text-muted-foreground">{f("basic.amountHelp")}</p>
          <div className="grid gap-4 sm:grid-cols-4">
            <FormInput control={control} name="amount.numeratorValue" label={f("basic.numeratorValue")} />
            <FormInput control={control} name="amount.numeratorUnit" label={f("basic.numeratorUnit")} />
            <FormInput control={control} name="amount.denominatorValue" label={f("basic.denominatorValue")} />
            <FormInput control={control} name="amount.denominatorUnit" label={f("basic.denominatorUnit")} />
          </div>
          <UnitCodeSync form={form} unit="amount.numeratorUnit" code="amount.numeratorCode" system="amount.numeratorSystem" />
          <UnitCodeSync form={form} unit="amount.denominatorUnit" code="amount.denominatorCode" system="amount.denominatorSystem" />
        </div>
      </TabsContent>

      <TabsContent value="ingredients" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("ingredients.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("ingredients.help")}</p>
        </div>
        <RowList
          rows={ingredients.fields}
          addLabel={f("ingredients.add")}
          onAdd={() => ingredients.append(emptyMedicationIngredient())}
          onRemove={ingredients.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <FormConcept
                control={control}
                name={`ingredients.${index}.itemCodeableConcept`}
                resource={RESOURCE}
                field="ingredient.item"
                label={f("ingredients.item")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`ingredients.${index}.itemReference.display`}
                  label={f("ingredients.itemReferenceDisplay")}
                />
                <FormInput
                  control={control}
                  name={`ingredients.${index}.itemReference.reference`}
                  label={f("ingredients.itemReference")}
                />
              </div>
              <FormSwitch
                control={control}
                name={`ingredients.${index}.isActive`}
                label={f("ingredients.isActive")}
                description={f("ingredients.isActiveHelp")}
              />
              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput
                  control={control}
                  name={`ingredients.${index}.strengthNumeratorValue`}
                  label={f("ingredients.strengthNumeratorValue")}
                />
                <FormInput
                  control={control}
                  name={`ingredients.${index}.strengthNumeratorUnit`}
                  label={f("ingredients.strengthNumeratorUnit")}
                />
                <FormInput
                  control={control}
                  name={`ingredients.${index}.strengthDenominatorValue`}
                  label={f("ingredients.strengthDenominatorValue")}
                />
                <FormInput
                  control={control}
                  name={`ingredients.${index}.strengthDenominatorUnit`}
                  label={f("ingredients.strengthDenominatorUnit")}
                />
              </div>
              <UnitCodeSync form={form} unit={`ingredients.${index}.strengthNumeratorUnit`} code={`ingredients.${index}.strengthNumeratorCode`} system={`ingredients.${index}.strengthNumeratorSystem`} />
              <UnitCodeSync form={form} unit={`ingredients.${index}.strengthDenominatorUnit`} code={`ingredients.${index}.strengthDenominatorCode`} system={`ingredients.${index}.strengthDenominatorSystem`} />
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="batch" keepMounted className="space-y-4 pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="batch.lotNumber" label={f("batch.lotNumber")} />
          <FormInput
            control={control}
            name="batch.expirationDate"
            label={f("batch.expirationDate")}
            description={f("batch.expirationDateHelp")}
          />
        </div>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("identifiers.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("identifiers.help")}</p>
        </div>
        <RowList
          rows={identifiers.fields}
          addLabel={f("identifiers.add")}
          onAdd={() => identifiers.append(emptyIdentifier())}
          onRemove={identifiers.remove}
        >
          {(index) => (
            <IdentifierFields
              control={control as never}
              base={`identifier.${index}`}
              resource={RESOURCE}
              element="identifier"
            />
          )}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}
