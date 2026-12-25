"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type Control, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConceptListField, IdentifierFields, RowList } from "@/modules/shared/client/fhir";
import {
  FormConcept,
  FormInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
  useErrorTab,
} from "@/modules/shared/client/forms";
import {
  SPECIMEN_PREFERENCES,
  emptySpecimenAdditive,
  emptySpecimenHandling,
  emptySpecimenTypeTested,
  type TSpecimenDefinitionForm,
} from "../../../entities/specimen-definition";

const RESOURCE = "SpecimenDefinition";

type TabId = "basic" | "tested" | "identifier";

const TAB_FIELDS: Record<TabId, (keyof TSpecimenDefinitionForm)[]> = {
  basic: ["typeCollected", "timeAspect", "collection", "patientPreparation"],
  tested: ["typeTested"],
  identifier: ["identifier"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

function ContainerAdditives({
  control,
  index,
}: {
  control: Control<TSpecimenDefinitionForm>;
  index: number;
}) {
  const t = useTranslations("administration.specimenDefinitions.form.tested.container");
  const additives = useFieldArray({ control, name: `typeTested.${index}.container.additive` });

  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <h4 className="text-sm font-medium">{t("additive")}</h4>
        <p className="text-xs text-muted-foreground">{t("additiveHelp")}</p>
      </div>
      <RowList
        rows={additives.fields}
        addLabel={t("addAdditive")}
        onAdd={() => additives.append(emptySpecimenAdditive())}
        onRemove={additives.remove}
      >
        {(aIndex) => (
          <FormConcept
            control={control}
            name={`typeTested.${index}.container.additive.${aIndex}.additiveCodeableConcept`}
            resource={RESOURCE}
            field="typeTested.container.additive.additiveCodeableConcept"
            label={t("additiveConcept")}
          />
        )}
      </RowList>
    </div>
  );
}

function SpecimenHandlings({
  control,
  index,
}: {
  control: Control<TSpecimenDefinitionForm>;
  index: number;
}) {
  const t = useTranslations("administration.specimenDefinitions.form.tested.handling");
  const handlings = useFieldArray({ control, name: `typeTested.${index}.handling` });

  return (
    <div className="space-y-2">
      <div className="space-y-0.5">
        <h4 className="text-sm font-medium">{t("title")}</h4>
        <p className="text-xs text-muted-foreground">{t("help")}</p>
      </div>
      <RowList
        rows={handlings.fields}
        addLabel={t("add")}
        onAdd={() => handlings.append(emptySpecimenHandling())}
        onRemove={handlings.remove}
      >
        {(hIndex) => (
          <div className="space-y-4">
            <FormConcept
              control={control}
              name={`typeTested.${index}.handling.${hIndex}.temperatureQualifier`}
              resource={RESOURCE}
              field="typeTested.handling.temperatureQualifier"
              label={t("temperatureQualifier")}
            />
            <div className="grid gap-4 sm:grid-cols-4">
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.temperatureRange.low.value`}
                label={t("tempLowValue")}
              />
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.temperatureRange.low.unit`}
                label={t("tempLowUnit")}
              />
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.temperatureRange.high.value`}
                label={t("tempHighValue")}
              />
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.temperatureRange.high.unit`}
                label={t("tempHighUnit")}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.maxDuration.value`}
                label={t("maxDurationValue")}
              />
              <FormInput
                control={control}
                name={`typeTested.${index}.handling.${hIndex}.maxDuration.unit`}
                label={t("maxDurationUnit")}
              />
            </div>
            <FormTextarea
              control={control}
              name={`typeTested.${index}.handling.${hIndex}.instruction`}
              label={t("instruction")}
            />
          </div>
        )}
      </RowList>
    </div>
  );
}

/**
 * Every field of a SpecimenDefinition, in tabs, shared by the create and edit forms.
 */
export function SpecimenDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TSpecimenDefinitionForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.specimenDefinitions.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const typeTested = useFieldArray({ control, name: "typeTested" });

  const counts: Record<TabId, number> = {
    basic: 0,
    tested: typeTested.fields.length,
    identifier: 0,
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
          name="typeCollected"
          resource={RESOURCE}
          field="typeCollected"
          label={t("basic.typeCollected")}
          description={t("basic.typeCollectedHelp")}
        />
        <FormInput
          control={control}
          name="timeAspect"
          label={t("basic.timeAspect")}
          description={t("basic.timeAspectHelp")}
        />
        <ConceptListField
          control={control}
          name="collection"
          resource={RESOURCE}
          field="collection"
          title={t("basic.collection")}
          help={t("basic.collectionHelp")}
          add={t("basic.addCollection")}
        />
        <ConceptListField
          control={control}
          name="patientPreparation"
          resource={RESOURCE}
          field="patientPreparation"
          title={t("basic.patientPreparation")}
          help={t("basic.patientPreparationHelp")}
          add={t("basic.addPreparation")}
        />
      </TabsContent>

      <TabsContent value="tested" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{t("tested.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("tested.help")}</p>
        </div>
        <RowList
          rows={typeTested.fields}
          addLabel={t("tested.add")}
          onAdd={() => typeTested.append(emptySpecimenTypeTested())}
          onRemove={typeTested.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormSelect
                  control={control}
                  name={`typeTested.${index}.preference`}
                  label={t("tested.preference")}
                >
                  {SPECIMEN_PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>
                      {t(`tested.preferences.${pref}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSwitch
                  control={control}
                  name={`typeTested.${index}.isDerived`}
                  label={t("tested.isDerived")}
                  description={t("tested.isDerivedHelp")}
                />
              </div>

              <FormConcept
                control={control}
                name={`typeTested.${index}.type`}
                resource={RESOURCE}
                field="typeTested.type"
                label={t("tested.type")}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <FormConcept
                  control={control}
                  name={`typeTested.${index}.container.type`}
                  resource={RESOURCE}
                  field="typeTested.container.type"
                  label={t("tested.container.type")}
                />
                <FormConcept
                  control={control}
                  name={`typeTested.${index}.container.cap`}
                  resource={RESOURCE}
                  field="typeTested.container.cap"
                  label={t("tested.container.cap")}
                />
                <FormConcept
                  control={control}
                  name={`typeTested.${index}.container.material`}
                  resource={RESOURCE}
                  field="typeTested.container.material"
                  label={t("tested.container.material")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.capacity.value`}
                  label={t("tested.container.capacityValue")}
                />
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.capacity.unit`}
                  label={t("tested.container.capacityUnit")}
                />
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.minimumVolumeQuantity.value`}
                  label={t("tested.container.minVolumeValue")}
                />
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.minimumVolumeQuantity.unit`}
                  label={t("tested.container.minVolumeUnit")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.minimumVolumeString`}
                  label={t("tested.container.minVolumeText")}
                />
                <FormInput
                  control={control}
                  name={`typeTested.${index}.container.description`}
                  label={t("tested.container.description")}
                />
              </div>

              <FormTextarea
                control={control}
                name={`typeTested.${index}.container.preparation`}
                label={t("tested.container.preparation")}
              />

              <ContainerAdditives control={control} index={index} />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`typeTested.${index}.retentionTime.value`}
                  label={t("tested.retentionValue")}
                />
                <FormInput
                  control={control}
                  name={`typeTested.${index}.retentionTime.unit`}
                  label={t("tested.retentionUnit")}
                />
              </div>

              <FormTextarea
                control={control}
                name={`typeTested.${index}.requirement`}
                label={t("tested.requirement")}
              />

              <ConceptListField
                control={control}
                name={`typeTested.${index}.rejectionCriterion`}
                resource={RESOURCE}
                field="typeTested.rejectionCriterion"
                title={t("tested.rejectionCriterion")}
                help={t("tested.rejectionCriterionHelp")}
                add={t("tested.addRejection")}
              />

              <SpecimenHandlings control={control} index={index} />
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="identifier" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{t("identifier.help")}</p>
        <IdentifierFields control={control} base="identifier" resource={RESOURCE} element="identifier" />
      </TabsContent>
    </Tabs>
  );
}
