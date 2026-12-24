"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConceptListField, IdentifierFields, RowList } from "@/modules/shared/client/fhir";
import { FormConcept, FormInput, FormSelect, FormSwitch, useErrorTab, useErrorText } from "@/modules/shared/client/forms";
import { emptyIdentifier } from "@/modules/shared/entities/fhir";
import {
  OBSERVATION_DATA_TYPES,
  OBSERVATION_INTERVAL_GENDERS,
  OBSERVATION_RANGE_CATEGORIES,
  emptyQualifiedInterval,
  type TObservationDefinitionForm,
} from "../../../entities/observation-definition";

const RESOURCE = "ObservationDefinition";

type TabId = "basic" | "quantitative" | "intervals" | "valueSets" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TObservationDefinitionForm)[]> = {
  basic: ["code", "preferredReportName", "permittedDataType", "multipleResultsAllowed", "categories", "method"],
  quantitative: ["quantitativeDetails"],
  intervals: ["qualifiedInterval"],
  valueSets: ["validCodedValueSet", "normalCodedValueSet", "abnormalCodedValueSet", "criticalCodedValueSet"],
  identifiers: ["identifiers"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of an ObservationDefinition, in tabs, shared by the create and edit forms. All tabs stay mounted
 * so every field exists for validation and server errors; a rejected submit opens the first tab with a problem.
 */
export function ObservationDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TObservationDefinitionForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.observationDefinitions.form");
  const { field: fieldError } = useErrorText();
  const dataTypeHelpId = useId();
  const dataTypeErrorId = useId();
  const { control, formState, watch } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const intervals = useFieldArray({ control, name: "qualifiedInterval" });
  const identifiers = useFieldArray({ control, name: "identifiers" });

  const counts: Record<TabId, number> = {
    basic: (watch("categories") ?? []).length,
    quantitative: 0,
    intervals: intervals.fields.length,
    valueSets: 0,
    identifiers: identifiers.fields.length,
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
        <FormConcept
          control={control}
          name="code"
          resource={RESOURCE}
          field="code"
          label={t("basic.code")}
          description={t("basic.codeHelp")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            control={control}
            name="preferredReportName"
            label={t("basic.preferredReportName")}
            description={t("basic.preferredReportNameHelp")}
          />
          <FormSwitch
            control={control}
            name="multipleResultsAllowed"
            label={t("basic.multipleResultsAllowed")}
            description={t("basic.multipleResultsAllowedHelp")}
          />
        </div>

        <Controller
          control={control}
          name="permittedDataType"
          render={({ field, fieldState }) => {
            const errorText = fieldError(fieldState.error?.message);
            const describedBy = [dataTypeHelpId, errorText ? dataTypeErrorId : undefined].filter(Boolean).join(" ");
            return (
              <fieldset className="space-y-2" aria-invalid={fieldState.invalid} aria-describedby={describedBy}>
                <legend className="text-sm font-medium">{t("basic.permittedDataType")}</legend>
                <p id={dataTypeHelpId} className="text-xs text-muted-foreground">
                  {t("basic.permittedDataTypeHelp")}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                  {OBSERVATION_DATA_TYPES.map((dt) => {
                    const checked = field.value.includes(dt);
                    return (
                      <Label key={dt} className="flex cursor-pointer items-center gap-2 text-sm font-normal">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) => {
                            const isChecked = next === true;
                            field.onChange(
                              isChecked ? [...field.value, dt] : field.value.filter((item) => item !== dt),
                            );
                          }}
                        />
                        <span>{dt}</span>
                      </Label>
                    );
                  })}
                </div>
                {errorText ? (
                  <p id={dataTypeErrorId} className="text-sm text-destructive" role="alert">
                    {errorText}
                  </p>
                ) : null}
              </fieldset>
            );
          }}
        />

        <ConceptListField
          control={control}
          name="categories"
          resource={RESOURCE}
          field="category"
          title={t("basic.categories")}
          help={t("basic.categoriesHelp")}
          add={t("basic.addCategory")}
        />

        <FormConcept
          control={control}
          name="method"
          resource={RESOURCE}
          field="method"
          label={t("basic.method")}
          description={t("basic.methodHelp")}
        />
      </TabsContent>

      <TabsContent value="quantitative" keepMounted className="space-y-6 pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormConcept
            control={control}
            name="quantitativeDetails.unit"
            resource={RESOURCE}
            field="quantitativeDetails.unit"
            label={t("quantitative.unit")}
            description={t("quantitative.unitHelp")}
          />
          <FormConcept
            control={control}
            name="quantitativeDetails.customaryUnit"
            resource={RESOURCE}
            field="quantitativeDetails.customaryUnit"
            label={t("quantitative.customaryUnit")}
            description={t("quantitative.customaryUnitHelp")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            control={control}
            name="quantitativeDetails.conversionFactor"
            label={t("quantitative.conversionFactor")}
            description={t("quantitative.conversionFactorHelp")}
          />
          <FormInput
            control={control}
            name="quantitativeDetails.decimalPrecision"
            label={t("quantitative.decimalPrecision")}
            description={t("quantitative.decimalPrecisionHelp")}
          />
        </div>
      </TabsContent>

      <TabsContent value="intervals" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{t("intervals.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("intervals.help")}</p>
        </div>
        <RowList
          rows={intervals.fields}
          addLabel={t("intervals.add")}
          onAdd={() => intervals.append(emptyQualifiedInterval())}
          onRemove={intervals.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormSelect
                  control={control}
                  name={`qualifiedInterval.${index}.category`}
                  label={t("intervals.category")}
                >
                  <option value="">{t("intervals.anyOption")}</option>
                  {OBSERVATION_RANGE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`intervals.categories.${cat}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSelect
                  control={control}
                  name={`qualifiedInterval.${index}.gender`}
                  label={t("intervals.gender")}
                >
                  <option value="">{t("intervals.anyOption")}</option>
                  {OBSERVATION_INTERVAL_GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {t(`intervals.genders.${g}`)}
                    </option>
                  ))}
                </FormSelect>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.range.low.value`}
                  label={t("intervals.lowValue")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.range.low.unit`}
                  label={t("intervals.lowUnit")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.range.high.value`}
                  label={t("intervals.highValue")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.range.high.unit`}
                  label={t("intervals.highUnit")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.age.low.value`}
                  label={t("intervals.ageLow")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.age.low.unit`}
                  label={t("intervals.ageLowUnit")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.age.high.value`}
                  label={t("intervals.ageHigh")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.age.high.unit`}
                  label={t("intervals.ageHighUnit")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.gestationalAge.low.value`}
                  label={t("intervals.gestationalAgeLow")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.gestationalAge.low.unit`}
                  label={t("intervals.gestationalAgeLowUnit")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.gestationalAge.high.value`}
                  label={t("intervals.gestationalAgeHigh")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.gestationalAge.high.unit`}
                  label={t("intervals.gestationalAgeHighUnit")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormConcept
                  control={control}
                  name={`qualifiedInterval.${index}.context`}
                  resource={RESOURCE}
                  field="qualifiedInterval.context"
                  label={t("intervals.context")}
                />
                <FormInput
                  control={control}
                  name={`qualifiedInterval.${index}.condition`}
                  label={t("intervals.condition")}
                />
              </div>
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="valueSets" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("valueSets.help")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="validCodedValueSet.reference" label={t("valueSets.valid")} />
          <FormInput control={control} name="normalCodedValueSet.reference" label={t("valueSets.normal")} />
          <FormInput control={control} name="abnormalCodedValueSet.reference" label={t("valueSets.abnormal")} />
          <FormInput control={control} name="criticalCodedValueSet.reference" label={t("valueSets.critical")} />
        </div>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("identifiers.help")}</p>
        <RowList
          rows={identifiers.fields}
          addLabel={t("identifiers.add")}
          onAdd={() => identifiers.append(emptyIdentifier())}
          onRemove={identifiers.remove}
        >
          {(index) => (
            <IdentifierFields
              control={control}
              base={`identifiers.${index}`}
              resource={RESOURCE}
              element="identifier"
            />
          )}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}
