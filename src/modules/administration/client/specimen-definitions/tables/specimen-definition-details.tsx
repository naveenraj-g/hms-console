"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  ViewConcept,
  ViewConcepts,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import type { SpecimenDefinition, SpecimenQuantityForm, SpecimenRangeForm } from "../../../entities/specimen-definition";

const qtyText = (q: SpecimenQuantityForm) =>
  q.value ? `${q.value}${q.unit ? ` ${q.unit}` : ""}` : "";

const rangeText = (r: SpecimenRangeForm) => {
  const low = qtyText(r.low);
  const high = qtyText(r.high);
  if (low && high) return `${low} – ${high}`;
  if (low) return `≥ ${low}`;
  if (high) return `≤ ${high}`;
  return "";
};

/** The read-only "Details" tab of a specimen definition's quick view. */
export function SpecimenDefinitionDetails({ definition }: { definition: SpecimenDefinition }) {
  const t = useTranslations("administration.specimenDefinitions.form");

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.typeCollected")} wide>
            <ViewConcept value={definition.typeCollected} />
          </ViewField>
          <ViewField label={t("basic.timeAspect")}>{definition.timeAspect}</ViewField>
          <ViewField label={t("basic.collection")} wide>
            <ViewConcepts values={definition.collection} />
          </ViewField>
          <ViewField label={t("basic.patientPreparation")} wide>
            <ViewConcepts values={definition.patientPreparation} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("tabs.tested")}>
        <ViewList
          items={definition.typeTested.map((row, index) => {
            const minVol = row.container.minimumVolumeString || qtyText(row.container.minimumVolumeQuantity);
            const cap = qtyText(row.container.capacity);
            const retention = qtyText(row.retentionTime);
            const additives = row.container.additive.map((a) => a.additiveCodeableConcept);
            return (
              <div key={index} className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t(`tested.preferences.${row.preference}`)}</Badge>
                  <ViewConcept value={row.type} />
                  {row.isDerived ? <Badge variant="secondary">{t("tested.isDerived")}</Badge> : null}
                </div>
                <ViewGrid>
                  <ViewField label={t("tested.container.type")}>
                    <ViewConcept value={row.container.type} />
                  </ViewField>
                  <ViewField label={t("tested.container.cap")}>
                    <ViewConcept value={row.container.cap} />
                  </ViewField>
                  <ViewField label={t("tested.container.material")}>
                    <ViewConcept value={row.container.material} />
                  </ViewField>
                  <ViewField label={t("tested.container.capacity")}>{cap}</ViewField>
                  <ViewField label={t("tested.container.minimumVolume")}>{minVol}</ViewField>
                  <ViewField label={t("tested.retentionTime")}>{retention}</ViewField>
                  {row.container.description ? (
                    <ViewField label={t("tested.container.description")} wide>
                      {row.container.description}
                    </ViewField>
                  ) : null}
                  {row.container.preparation ? (
                    <ViewField label={t("tested.container.preparation")} wide>
                      {row.container.preparation}
                    </ViewField>
                  ) : null}
                  {additives.length > 0 ? (
                    <ViewField label={t("tested.container.additive")} wide>
                      <ViewConcepts values={additives} />
                    </ViewField>
                  ) : null}
                  {row.requirement ? (
                    <ViewField label={t("tested.requirement")} wide>
                      {row.requirement}
                    </ViewField>
                  ) : null}
                  {row.rejectionCriterion.length > 0 ? (
                    <ViewField label={t("tested.rejectionCriterion")} wide>
                      <ViewConcepts values={row.rejectionCriterion} />
                    </ViewField>
                  ) : null}
                </ViewGrid>
                {row.handling.length > 0 ? (
                  <div className="space-y-1 pt-1">
                    <p className="text-xs font-medium text-muted-foreground">{t("tested.handling.title")}</p>
                    <ViewList
                      items={row.handling.map((h, hIndex) => {
                        const temp = rangeText(h.temperatureRange);
                        const dur = qtyText(h.maxDuration);
                        return (
                          <div key={hIndex} className="space-y-1 text-xs">
                            <ViewConcept value={h.temperatureQualifier} />
                            {temp ? (
                              <p className="text-muted-foreground">
                                {t("tested.handling.temperatureRange")}: {temp}
                              </p>
                            ) : null}
                            {dur ? (
                              <p className="text-muted-foreground">
                                {t("tested.handling.maxDuration")}: {dur}
                              </p>
                            ) : null}
                            {h.instruction ? <p className="text-muted-foreground">{h.instruction}</p> : null}
                          </div>
                        );
                      })}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        />
      </ViewSection>

      <ViewSection title={t("tabs.identifier")}>
        <ViewIdentifiers values={definition.identifier.value ? [definition.identifier] : []} />
      </ViewSection>
    </div>
  );
}
