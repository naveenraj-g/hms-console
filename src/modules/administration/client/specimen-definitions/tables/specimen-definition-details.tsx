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
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { SpecimenDefinition, SpecimenQuantityForm } from "../../../entities/specimen-definition";

const qtyText = (q: SpecimenQuantityForm) =>
  q.value ? `${q.value}${q.unit ? ` ${q.unit}` : ""}` : "";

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
            return (
              <div key={index} className="space-y-1.5">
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
                  <ViewField label={t("tested.isDerived")}>
                    <ViewYesNo value={row.isDerived} />
                  </ViewField>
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

