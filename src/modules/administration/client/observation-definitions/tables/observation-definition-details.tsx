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
  ViewReference,
  ViewSection,
  ViewYesNo,
} from "@/modules/shared/client/quick-view";
import type { ObservationDefinition, QuantityRangeForm } from "../../../entities/observation-definition";

const formatRange = (range: QuantityRangeForm) => {
  const low = range.low.value ? `${range.low.value}${range.low.unit ? ` ${range.low.unit}` : ""}` : "";
  const high = range.high.value ? `${range.high.value}${range.high.unit ? ` ${range.high.unit}` : ""}` : "";
  if (low && high) return `${low} – ${high}`;
  if (low) return `≥ ${low}`;
  if (high) return `≤ ${high}`;
  return "";
};

/** The read-only "Details" tab of an observation definition's quick view. */
export function ObservationDefinitionDetails({ definition }: { definition: ObservationDefinition }) {
  const t = useTranslations("administration.observationDefinitions.form");

  return (
    <div>
      <ViewSection title={t("tabs.basic")}>
        <ViewGrid>
          <ViewField label={t("basic.code")} wide>
            <ViewConcept value={definition.code} />
          </ViewField>
          <ViewField label={t("basic.preferredReportName")}>{definition.preferredReportName}</ViewField>
          <ViewField label={t("basic.multipleResultsAllowed")}>
            <ViewYesNo value={definition.multipleResultsAllowed} />
          </ViewField>
          <ViewField label={t("basic.permittedDataType")} wide>
            {definition.permittedDataType.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {definition.permittedDataType.map((dt) => (
                  <Badge key={dt} variant="secondary">
                    {dt}
                  </Badge>
                ))}
              </div>
            ) : null}
          </ViewField>
          <ViewField label={t("basic.categories")} wide>
            <ViewConcepts values={definition.categories} />
          </ViewField>
          <ViewField label={t("basic.method")} wide>
            <ViewConcept value={definition.method} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("tabs.quantitative")}>
        <ViewGrid>
          <ViewField label={t("quantitative.unit")}>
            <ViewConcept value={definition.quantitativeDetails.unit} />
          </ViewField>
          <ViewField label={t("quantitative.customaryUnit")}>
            <ViewConcept value={definition.quantitativeDetails.customaryUnit} />
          </ViewField>
          <ViewField label={t("quantitative.conversionFactor")}>
            {definition.quantitativeDetails.conversionFactor}
          </ViewField>
          <ViewField label={t("quantitative.decimalPrecision")}>
            {definition.quantitativeDetails.decimalPrecision}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("tabs.intervals")}>
        <ViewList
          items={definition.qualifiedInterval.map((row, index) => {
            const rangeText = formatRange(row.range);
            const ageText = formatRange(row.age);
            const gestText = formatRange(row.gestationalAge);
            return (
              <div key={index} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {row.category ? <Badge variant="outline">{t(`intervals.categories.${row.category}`)}</Badge> : null}
                  {rangeText ? <span className="font-medium">{rangeText}</span> : null}
                  {row.gender ? (
                    <Badge variant="secondary">{t(`intervals.genders.${row.gender}`)}</Badge>
                  ) : null}
                </div>
                {ageText ? (
                  <p className="text-xs text-muted-foreground">
                    {t("intervals.age")}: {ageText}
                  </p>
                ) : null}
                {gestText ? (
                  <p className="text-xs text-muted-foreground">
                    {t("intervals.gestationalAge")}: {gestText}
                  </p>
                ) : null}
                {row.context.text || row.context.coding.length > 0 ? (
                  <div className="text-xs text-muted-foreground">
                    {t("intervals.context")}: <ViewConcept value={row.context} />
                  </div>
                ) : null}
                {row.condition ? <p className="text-xs text-muted-foreground">{row.condition}</p> : null}
              </div>
            );
          })}
        />
      </ViewSection>

      <ViewSection title={t("tabs.valueSets")}>
        <ViewGrid>
          <ViewField label={t("valueSets.valid")}>
            <ViewReference value={definition.validCodedValueSet} />
          </ViewField>
          <ViewField label={t("valueSets.normal")}>
            <ViewReference value={definition.normalCodedValueSet} />
          </ViewField>
          <ViewField label={t("valueSets.abnormal")}>
            <ViewReference value={definition.abnormalCodedValueSet} />
          </ViewField>
          <ViewField label={t("valueSets.critical")}>
            <ViewReference value={definition.criticalCodedValueSet} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("tabs.identifiers")}>
        <ViewIdentifiers values={definition.identifiers} />
      </ViewSection>
    </div>
  );
}
