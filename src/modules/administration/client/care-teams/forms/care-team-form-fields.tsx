"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConceptListField, IdentifierFields, PeriodFields, RowList, TypedReferenceField } from "@/modules/shared/client/fhir";
import { FormCode, FormInput, useErrorTab } from "@/modules/shared/client/forms";
import { emptyIdentifier, emptyReference } from "@/modules/shared/entities/fhir";
import { emptyCareTeamParticipant, type TCareTeamForm } from "../../../entities/care-team";

const RESOURCE = "CareTeam";

/** What FHIR R4 lets each reference point at (RelatedPerson and Group are left out until they can be searched). */
const SUBJECT_TYPES = ["Patient"] as const;
const MEMBER_TYPES = ["Practitioner", "PractitionerRole", "Patient", "Organization", "CareTeam"] as const;
const ORGANIZATION_TYPES = ["Organization"] as const;

type TabId = "basic" | "participants" | "organizations" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TCareTeamForm)[]> = {
  basic: ["name", "status", "category", "subject", "period", "reasons"],
  participants: ["participants"],
  organizations: ["managingOrganization"],
  identifiers: ["identifier"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a CareTeam, in tabs, shared by the create and edit forms.
 */
export function CareTeamFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TCareTeamForm>;
  serverError: unknown;
}) {
  const f = useTranslations("administration.careTeams.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const participants = useFieldArray({ control, name: "participants" });
  const managingOrgs = useFieldArray({ control, name: "managingOrganization" });
  const identifiers = useFieldArray({ control, name: "identifier" });

  const counts: Record<TabId, number> = {
    basic: 0,
    participants: participants.fields.length,
    organizations: managingOrgs.fields.length,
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
          <FormInput control={control} name="name" label={f("basic.name")} description={f("basic.nameHelp")} />
          <FormCode control={control} name="status" label={f("basic.status")} resource={RESOURCE} field="status" />
        </div>

        <ConceptListField
          control={control}
          name="category"
          resource={RESOURCE}
          field="category"
          title={f("basic.category")}
          help={f("basic.categoryHelp")}
          add={f("basic.addCategory")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TypedReferenceField
            control={control}
            name="subject"
            label={f("basic.subject")}
            description={f("basic.subjectHelp")}
            types={SUBJECT_TYPES}
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{f("basic.periodHelp")}</p>
          <PeriodFields control={control as never} base="period" />
        </div>

        <ConceptListField
          control={control}
          name="reasons"
          resource={RESOURCE}
          field="reasonCode"
          title={f("basic.reasons")}
          help={f("basic.reasonsHelp")}
          add={f("basic.addReason")}
        />
      </TabsContent>

      <TabsContent value="participants" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("participants.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("participants.help")}</p>
        </div>
        <RowList
          rows={participants.fields}
          addLabel={f("participants.add")}
          onAdd={() => participants.append(emptyCareTeamParticipant())}
          onRemove={participants.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TypedReferenceField
                  control={control}
                  name={`participants.${index}.member`}
                  label={f("participants.member")}
                  description={f("participants.memberHelp")}
                  types={MEMBER_TYPES}
                />
                <TypedReferenceField
                  control={control}
                  name={`participants.${index}.onBehalfOf`}
                  label={f("participants.onBehalfOf")}
                  description={f("participants.onBehalfOfHelp")}
                  types={ORGANIZATION_TYPES}
                />
              </div>
              <ConceptListField
                control={control}
                name={`participants.${index}.role`}
                resource={RESOURCE}
                field="participant.role"
                title={f("participants.role")}
                help={f("participants.roleHelp")}
                add={f("participants.addRole")}
              />
              <PeriodFields control={control as never} base={`participants.${index}.period`} />
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="organizations" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("organizations.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("organizations.help")}</p>
        </div>
        <RowList
          rows={managingOrgs.fields}
          addLabel={f("organizations.add")}
          onAdd={() => managingOrgs.append(emptyReference())}
          onRemove={managingOrgs.remove}
        >
          {(index) => (
            <TypedReferenceField
              control={control}
              name={`managingOrganization.${index}`}
              label={f("organizations.organization")}
              types={ORGANIZATION_TYPES}
            />
          )}
        </RowList>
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
