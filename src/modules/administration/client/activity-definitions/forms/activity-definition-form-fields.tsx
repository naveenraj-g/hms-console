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
import { emptyIdentifier, emptyReference } from "@/modules/shared/entities/fhir";
import {
  ACTIVITY_INTENTS,
  ACTIVITY_KINDS,
  ACTIVITY_PRIORITIES,
  ACTIVITY_STATUSES,
  type TActivityDefinitionForm,
} from "../../../entities/activity-definition";

const RESOURCE = "ActivityDefinition";

type TabId = "basic" | "requirements" | "metadata" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TActivityDefinitionForm)[]> = {
  basic: [
    "title",
    "name",
    "subtitle",
    "status",
    "code",
    "kind",
    "intent",
    "priority",
    "doNotPerform",
    "description",
    "usage",
    "purpose",
  ],
  requirements: ["specimenRequirement", "observationResultRequirement", "location", "bodySite", "topic"],
  metadata: ["url", "version", "publisher", "experimental", "copyright"],
  identifiers: ["identifiers"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of an ActivityDefinition, in tabs, shared by the create and edit forms.
 */
export function ActivityDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TActivityDefinitionForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.activityDefinitions");
  const f = useTranslations("administration.activityDefinitions.form");
  const { control, formState, watch } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const specimens = useFieldArray({ control, name: "specimenRequirement" });
  const observations = useFieldArray({ control, name: "observationResultRequirement" });
  const identifiers = useFieldArray({ control, name: "identifiers" });

  const count = (...names: (keyof TActivityDefinitionForm)[]) =>
    names.reduce((sum, name) => sum + ((watch(name) as unknown[] | undefined)?.length ?? 0), 0);

  const counts: Record<TabId, number> = {
    basic: 0,
    requirements: count("specimenRequirement", "observationResultRequirement", "bodySite", "topic"),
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
            {ACTIVITY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </FormSelect>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="name" label={f("basic.name")} description={f("basic.nameHelp")} />
          <FormInput control={control} name="subtitle" label={f("basic.subtitle")} />
        </div>

        <FormConcept
          control={control}
          name="code"
          resource={RESOURCE}
          field="code"
          label={f("basic.code")}
          description={f("basic.codeHelp")}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <FormSelect control={control} name="kind" label={f("basic.kind")}>
            <option value="">{f("basic.noneOption")}</option>
            {ACTIVITY_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </FormSelect>
          <FormSelect control={control} name="intent" label={f("basic.intent")}>
            <option value="">{f("basic.noneOption")}</option>
            {ACTIVITY_INTENTS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </FormSelect>
          <FormSelect control={control} name="priority" label={f("basic.priority")}>
            <option value="">{f("basic.noneOption")}</option>
            {ACTIVITY_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </FormSelect>
        </div>

        <FormSwitch
          control={control}
          name="doNotPerform"
          label={f("basic.doNotPerform")}
          description={f("basic.doNotPerformHelp")}
        />

        <FormTextarea
          control={control}
          name="usage"
          label={f("basic.usage")}
          description={f("basic.usageHelp")}
        />
        <FormTextarea control={control} name="description" label={f("basic.description")} />
        <FormTextarea control={control} name="purpose" label={f("basic.purpose")} />
      </TabsContent>

      <TabsContent value="requirements" keepMounted className="space-y-6 pt-4">
        <div className="space-y-2">
          <div className="space-y-0.5">
            <h3 className="text-sm font-medium">{f("requirements.specimen")}</h3>
            <p className="text-sm text-muted-foreground">{f("requirements.specimenHelp")}</p>
          </div>
          <RowList
            rows={specimens.fields}
            addLabel={f("requirements.addSpecimen")}
            onAdd={() => specimens.append(emptyReference())}
            onRemove={specimens.remove}
          >
            {(index) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`specimenRequirement.${index}.reference`}
                  label={f("requirements.reference")}
                />
                <FormInput
                  control={control}
                  name={`specimenRequirement.${index}.display`}
                  label={f("requirements.display")}
                />
              </div>
            )}
          </RowList>
        </div>

        <div className="space-y-2">
          <div className="space-y-0.5">
            <h3 className="text-sm font-medium">{f("requirements.observation")}</h3>
            <p className="text-sm text-muted-foreground">{f("requirements.observationHelp")}</p>
          </div>
          <RowList
            rows={observations.fields}
            addLabel={f("requirements.addObservation")}
            onAdd={() => observations.append(emptyReference())}
            onRemove={observations.remove}
          >
            {(index) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`observationResultRequirement.${index}.reference`}
                  label={f("requirements.reference")}
                />
                <FormInput
                  control={control}
                  name={`observationResultRequirement.${index}.display`}
                  label={f("requirements.display")}
                />
              </div>
            )}
          </RowList>
        </div>

        <ReferenceField
          control={control}
          name="location"
          label={f("requirements.location")}
          description={f("requirements.locationHelp")}
          endpoint="/api/administration/locations/search"
        />

        <ConceptListField
          control={control}
          name="bodySite"
          resource={RESOURCE}
          field="bodySite"
          title={f("requirements.bodySite")}
          help={f("requirements.bodySiteHelp")}
          add={f("requirements.addBodySite")}
        />

        <ConceptListField
          control={control}
          name="topic"
          resource={RESOURCE}
          field="topic"
          title={f("requirements.topic")}
          help={f("requirements.topicHelp")}
          add={f("requirements.addTopic")}
        />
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
