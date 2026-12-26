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
  ViewList,
  ViewSection,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { PlanDefinition } from "../../../entities/plan-definition";

/** The read-only "Details" tab of a plan definition's quick view. */
export function PlanDefinitionDetails({ definition }: { definition: PlanDefinition }) {
  const t = useTranslations("administration.planDefinitions");
  const f = useTranslations("administration.planDefinitions.form");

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
          <ViewField label={f("basic.type")}>
            {definition.type ? f(`basic.types.${definition.type}`) : ""}
          </ViewField>
          <ViewField label={f("basic.name")}>{definition.name}</ViewField>
          <ViewField label={f("basic.subtitle")}>{definition.subtitle}</ViewField>
          <ViewField label={f("basic.topic")} wide>
            <ViewConcepts values={definition.topic} />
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

      <ViewSection title={f("tabs.actions")}>
        <ViewList
          items={definition.action.map((a, index) => (
            <div key={index} className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{a.title || a.definition.display || a.definition.reference || `#${index + 1}`}</span>
                {a.priority ? <Badge variant="outline">{f(`actions.priorities.${a.priority}`)}</Badge> : null}
                {a.requiredBehavior ? (
                  <Badge variant="secondary">{f(`actions.requiredBehaviors.${a.requiredBehavior}`)}</Badge>
                ) : null}
              </div>
              {a.description ? <p className="text-xs text-muted-foreground">{a.description}</p> : null}
              {a.definition.reference ? (
                <p className="font-mono text-xs text-muted-foreground">{a.definition.reference}</p>
              ) : null}
              <ViewConcepts values={a.code} />
            </div>
          ))}
        />
      </ViewSection>

      <ViewSection title={f("tabs.goals")}>
        <ViewList
          items={definition.goal.map((g, index) => (
            <div key={index} className="space-y-1 text-sm">
              <ViewConcept value={g.description} />
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <ViewConcept value={g.category} />
                <ViewConcept value={g.priority} />
              </div>
            </div>
          ))}
        />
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
