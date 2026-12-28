"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConceptListField, IdentifierFields, RowList } from "@/modules/shared/client/fhir";
import { FormInput, FormSelect, useErrorTab } from "@/modules/shared/client/forms";
import { emptyIdentifier, emptyReference } from "@/modules/shared/entities/fhir";
import {
  CARE_TEAM_STATUSES,
  emptyCareTeamParticipant,
  type TCareTeamForm,
} from "../../../entities/care-team";

const RESOURCE = "CareTeam";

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
  const t = useTranslations("administration.careTeams");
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
          <FormSelect control={control} name="status" label={f("basic.status")}>
            <option value="">{f("basic.noneOption")}</option>
            {CARE_TEAM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </FormSelect>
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
          <FormInput
            control={control}
            name="subject.display"
            label={f("basic.subjectDisplay")}
            description={f("basic.subjectHelp")}
          />
          <FormInput
            control={control}
            name="subject.reference"
            label={f("basic.subjectReference")}
            description={f("basic.subjectReferenceHelp")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            control={control}
            name="period.start"
            label={f("basic.periodStart")}
            description={f("basic.periodHelp")}
          />
          <FormInput control={control} name="period.end" label={f("basic.periodEnd")} />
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
                <FormInput
                  control={control}
                  name={`participants.${index}.member.display`}
                  label={f("participants.memberDisplay")}
                />
                <FormInput
                  control={control}
                  name={`participants.${index}.member.reference`}
                  label={f("participants.memberReference")}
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
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`participants.${index}.onBehalfOf.display`}
                  label={f("participants.onBehalfOfDisplay")}
                />
                <FormInput
                  control={control}
                  name={`participants.${index}.onBehalfOf.reference`}
                  label={f("participants.onBehalfOfReference")}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`participants.${index}.period.start`}
                  label={f("participants.periodStart")}
                />
                <FormInput
                  control={control}
                  name={`participants.${index}.period.end`}
                  label={f("participants.periodEnd")}
                />
              </div>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                control={control}
                name={`managingOrganization.${index}.display`}
                label={f("organizations.display")}
              />
              <FormInput
                control={control}
                name={`managingOrganization.${index}.reference`}
                label={f("organizations.reference")}
              />
            </div>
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
