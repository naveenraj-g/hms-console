"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConceptListField, IdentifierFields, ReferenceField, RowList } from "@/modules/shared/client/fhir";
import {
  FormConcept,
  FormInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
  useErrorTab,
} from "@/modules/shared/client/forms";
import { emptyIdentifier } from "@/modules/shared/entities/fhir";
import {
  PLAN_CARDINALITY_BEHAVIORS,
  PLAN_GROUPING_BEHAVIORS,
  PLAN_PRECHECK_BEHAVIORS,
  PLAN_PRIORITIES,
  PLAN_REQUIRED_BEHAVIORS,
  PLAN_SELECTION_BEHAVIORS,
  PLAN_STATUSES,
  PLAN_TYPES,
  emptyPlanAction,
  emptyPlanGoal,
  type TPlanDefinitionForm,
} from "../../../entities/plan-definition";

const RESOURCE = "PlanDefinition";

type TabId = "basic" | "actions" | "goals" | "metadata" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TPlanDefinitionForm)[]> = {
  basic: ["title", "name", "subtitle", "status", "type", "topic", "description", "usage", "purpose"],
  actions: ["action"],
  goals: ["goal"],
  metadata: ["url", "version", "publisher", "experimental", "copyright"],
  identifiers: ["identifiers"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a PlanDefinition, in tabs, shared by the create and edit forms.
 */
export function PlanDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TPlanDefinitionForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.planDefinitions");
  const f = useTranslations("administration.planDefinitions.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const actions = useFieldArray({ control, name: "action" });
  const goals = useFieldArray({ control, name: "goal" });
  const identifiers = useFieldArray({ control, name: "identifiers" });

  const counts: Record<TabId, number> = {
    basic: 0,
    actions: actions.fields.length,
    goals: goals.fields.length,
    metadata: 0,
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
          <FormInput control={control} name="title" label={f("basic.title")} description={f("basic.titleHelp")} />
          <FormSelect control={control} name="status" label={f("basic.status")}>
            {PLAN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </FormSelect>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormSelect control={control} name="type" label={f("basic.type")}>
            <option value="">{f("basic.noneOption")}</option>
            {PLAN_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {f(`basic.types.${pt}`)}
              </option>
            ))}
          </FormSelect>
          <FormInput control={control} name="name" label={f("basic.name")} description={f("basic.nameHelp")} />
          <FormInput control={control} name="subtitle" label={f("basic.subtitle")} />
        </div>

        <ConceptListField
          control={control}
          name="topic"
          resource={RESOURCE}
          field="topic"
          title={f("basic.topic")}
          help={f("basic.topicHelp")}
          add={f("basic.addTopic")}
        />

        <FormTextarea control={control} name="usage" label={f("basic.usage")} description={f("basic.usageHelp")} />
        <FormTextarea control={control} name="description" label={f("basic.description")} />
        <FormTextarea control={control} name="purpose" label={f("basic.purpose")} />
      </TabsContent>

      <TabsContent value="actions" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("actions.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("actions.help")}</p>
        </div>
        <RowList
          rows={actions.fields}
          addLabel={f("actions.add")}
          onAdd={() => actions.append(emptyPlanAction())}
          onRemove={actions.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput control={control} name={`action.${index}.title`} label={f("actions.actionTitle")} />
                <ReferenceField
                  control={control}
                  name={`action.${index}.definition`}
                  label={f("actions.definitionCanonical")}
                  description={f("actions.definitionHelp")}
                  endpoint="/api/administration/activity-definitions/search"
                  params={{ as: "canonical" }}
                />
              </div>
              <FormTextarea control={control} name={`action.${index}.description`} label={f("actions.description")} />
              <ConceptListField
                control={control}
                name={`action.${index}.code`}
                resource={RESOURCE}
                field="action.code"
                title={f("actions.code")}
                help={f("actions.codeHelp")}
                add={f("actions.addCode")}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <FormSelect control={control} name={`action.${index}.priority`} label={f("actions.priority")}>
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {f(`actions.priorities.${p}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSelect
                  control={control}
                  name={`action.${index}.requiredBehavior`}
                  label={f("actions.requiredBehavior")}
                >
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_REQUIRED_BEHAVIORS.map((rb) => (
                    <option key={rb} value={rb}>
                      {f(`actions.requiredBehaviors.${rb}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSelect
                  control={control}
                  name={`action.${index}.selectionBehavior`}
                  label={f("actions.selectionBehavior")}
                >
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_SELECTION_BEHAVIORS.map((sb) => (
                    <option key={sb} value={sb}>
                      {f(`actions.selectionBehaviors.${sb}`)}
                    </option>
                  ))}
                </FormSelect>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormSelect
                  control={control}
                  name={`action.${index}.groupingBehavior`}
                  label={f("actions.groupingBehavior")}
                >
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_GROUPING_BEHAVIORS.map((gb) => (
                    <option key={gb} value={gb}>
                      {f(`actions.groupingBehaviors.${gb}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSelect
                  control={control}
                  name={`action.${index}.precheckBehavior`}
                  label={f("actions.precheckBehavior")}
                >
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_PRECHECK_BEHAVIORS.map((pb) => (
                    <option key={pb} value={pb}>
                      {f(`actions.precheckBehaviors.${pb}`)}
                    </option>
                  ))}
                </FormSelect>
                <FormSelect
                  control={control}
                  name={`action.${index}.cardinalityBehavior`}
                  label={f("actions.cardinalityBehavior")}
                >
                  <option value="">{f("basic.noneOption")}</option>
                  {PLAN_CARDINALITY_BEHAVIORS.map((cb) => (
                    <option key={cb} value={cb}>
                      {f(`actions.cardinalityBehaviors.${cb}`)}
                    </option>
                  ))}
                </FormSelect>
              </div>
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="goals" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("goals.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("goals.help")}</p>
        </div>
        <RowList
          rows={goals.fields}
          addLabel={f("goals.add")}
          onAdd={() => goals.append(emptyPlanGoal())}
          onRemove={goals.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <FormConcept
                control={control}
                name={`goal.${index}.description`}
                resource={RESOURCE}
                field="goal.description"
                label={f("goals.description")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormConcept
                  control={control}
                  name={`goal.${index}.category`}
                  resource={RESOURCE}
                  field="goal.category"
                  label={f("goals.category")}
                />
                <FormConcept
                  control={control}
                  name={`goal.${index}.priority`}
                  resource={RESOURCE}
                  field="goal.priority"
                  label={f("goals.priority")}
                />
              </div>
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="metadata" keepMounted className="space-y-6 pt-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="url" label={f("metadata.url")} />
          <FormInput control={control} name="version" label={f("metadata.version")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="publisher" label={f("metadata.publisher")} />
          <FormSwitch
            control={control}
            name="experimental"
            label={f("metadata.experimental")}
            description={f("metadata.experimentalHelp")}
          />
        </div>
        <FormTextarea control={control} name="copyright" label={f("metadata.copyright")} />
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{f("identifiers.help")}</p>
        <RowList
          rows={identifiers.fields}
          addLabel={f("identifiers.add")}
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
