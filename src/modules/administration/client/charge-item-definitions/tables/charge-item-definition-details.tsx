"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  ViewConcept,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewReferences,
  ViewSection,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";

/** The read-only "Details" tab of a charge item definition's quick view. */
export function ChargeItemDefinitionDetails({ definition }: { definition: ChargeItemDefinition }) {
  const t = useTranslations("administration.chargeItemDefinitions");
  const f = useTranslations("administration.chargeItemDefinitions.form");
  const format = useFormatter();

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
          <ViewField label={f("basic.url")}>{definition.url}</ViewField>
          <ViewField label={f("basic.version")}>{definition.version}</ViewField>
          <ViewField label={f("basic.publisher")}>{definition.publisher}</ViewField>
          <ViewField label={f("basic.experimental")}>
            <ViewYesNo value={definition.experimental} />
          </ViewField>
          <ViewField label={f("basic.code")} wide>
            <ViewConcept value={definition.code} />
          </ViewField>
          <ViewField label={f("basic.description")} wide>
            {definition.description ? <span className="whitespace-pre-line">{definition.description}</span> : null}
          </ViewField>
          <ViewField label={f("basic.purpose")} wide>
            {definition.purpose ? <span className="whitespace-pre-line">{definition.purpose}</span> : null}
          </ViewField>
          <ViewField label={f("basic.copyright")} wide>
            {definition.copyright}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.pricing")}>
        <ViewList
          items={definition.propertyGroup.map((group, gIndex) => (
            <div key={gIndex} className="space-y-1.5">
              {group.priceComponent.map((pc, pIndex) => (
                <div key={pIndex} className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="outline">{f(`pricing.types.${pc.type}`)}</Badge>
                  {pc.amountValue ? (
                    <span className="font-medium">
                      {format.number(Number(pc.amountValue), { style: "currency", currency: pc.amountCurrency || "INR" })}
                    </span>
                  ) : null}
                  {pc.factor ? <span className="text-muted-foreground">× {pc.factor}</span> : null}
                  <ViewConcept value={pc.code} />
                </div>
              ))}
            </div>
          ))}
        />
      </ViewSection>

      <ViewSection title={f("tabs.instances")}>
        <ViewReferences values={definition.instance} />
      </ViewSection>

      <ViewSection title={f("tabs.applicability")}>
        <ViewList
          items={definition.applicability.map((a, index) => (
            <div key={index} className="space-y-1 text-sm">
              {a.description ? <p className="font-medium">{a.description}</p> : null}
              {a.expression ? (
                <p className="font-mono text-xs text-muted-foreground">
                  {a.language ? `[${a.language}] ` : ""}
                  {a.expression}
                </p>
              ) : null}
              {a.effectivePeriod.start || a.effectivePeriod.end ? (
                <p className="text-xs text-muted-foreground">
                  {a.effectivePeriod.start || "…"} – {a.effectivePeriod.end || "…"}
                </p>
              ) : null}
            </div>
          ))}
        />
      </ViewSection>

      <ViewSection title={f("tabs.identifiers")}>
        <ViewIdentifiers values={definition.identifiers} />
      </ViewSection>
    </div>
  );
}
