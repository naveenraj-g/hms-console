"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  ViewConcept,
  ViewConcepts,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewReference,
  ViewReferences,
  ViewSection,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { ActivityDefinition } from "../../../entities/activity-definition";

/** The read-only "Details" tab of an activity definition's quick view. */
export function ActivityDefinitionDetails({ definition }: { definition: ActivityDefinition }) {
  const t = useTranslations("administration.activityDefinitions");
  const f = useTranslations("administration.activityDefinitions.form");

  return (
    <div>
      <ViewSection title={f("tabs.basic")}>
        <ViewGrid>
          <ViewField label={f("basic.title")}>{definition.title}</ViewField>
          <ViewField label={f("basic.status")}>
            <Badge variant={statusTone(definition.status === "active" ? "active" : "inactive")}>
              {t(`statuses.${definition.status}`)}
            </Badge>
          </ViewField>
          <ViewField label={f("basic.name")}>{definition.name}</ViewField>
          <ViewField label={f("basic.subtitle")}>{definition.subtitle}</ViewField>
          <ViewField label={f("basic.code")} wide>
            <ViewConcept value={definition.code} />
          </ViewField>
          <ViewField label={f("basic.kind")}>{definition.kind ? t(`kinds.${definition.kind}`) : null}</ViewField>
          <ViewField label={f("basic.intent")}>{definition.intent ? t(`intents.${definition.intent}`) : null}</ViewField>
          <ViewField label={f("basic.priority")}>{definition.priority ? t(`priorities.${definition.priority}`) : null}</ViewField>
          <ViewField label={f("basic.doNotPerform")}>
            <ViewYesNo value={definition.doNotPerform} />
          </ViewField>
          <ViewField label={f("basic.description")} wide>
            {definition.description ? <span className="whitespace-pre-line">{definition.description}</span> : null}
          </ViewField>
          <ViewField label={f("basic.usage")} wide>
            {definition.usage ? <span className="whitespace-pre-line">{definition.usage}</span> : null}
          </ViewField>
          <ViewField label={f("basic.purpose")} wide>
            {definition.purpose ? <span className="whitespace-pre-line">{definition.purpose}</span> : null}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.requirements")}>
        <ViewGrid>
          <ViewField label={f("requirements.specimen")} wide>
            <ViewReferences values={definition.specimenRequirement} />
          </ViewField>
          <ViewField label={f("requirements.observation")} wide>
            <ViewReferences values={definition.observationResultRequirement} />
          </ViewField>
          <ViewField label={f("requirements.location")}>
            <ViewReference value={definition.location} />
          </ViewField>
          <ViewField label={f("requirements.bodySite")} wide>
            <ViewConcepts values={definition.bodySite} />
          </ViewField>
          <ViewField label={f("requirements.topic")} wide>
            <ViewConcepts values={definition.topic} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.metadata")}>
        <ViewGrid>
          <ViewField label={f("metadata.url")}>{definition.url}</ViewField>
          <ViewField label={f("metadata.version")}>{definition.version}</ViewField>
          <ViewField label={f("metadata.publisher")}>{definition.publisher}</ViewField>
          <ViewField label={f("metadata.experimental")}>
            <ViewYesNo value={definition.experimental} />
          </ViewField>
          <ViewField label={f("metadata.copyright")} wide>
            {definition.copyright}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.identifiers")}>
        <ViewIdentifiers values={definition.identifiers} />
      </ViewSection>
    </div>
  );
}
