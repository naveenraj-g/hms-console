"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  ViewConcept,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewReference,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import {
  isMedicationStatus,
  medicationIngredientLabel,
  medicationIngredientStrength,
  type Medication,
} from "../../../entities/medication";

/** The read-only "Details" tab of a medication's quick view. */
export function MedicationDetails({ medication }: { medication: Medication }) {
  const t = useTranslations("administration.medications");

  return (
    <div>
      <ViewSection title={t("details.product")}>
        <ViewGrid>
          <ViewField label={t("details.code")} wide>
            <ViewConcept value={medication.code} />
          </ViewField>
          <ViewField label={t("columns.status")}>
            {medication.status ? (
              <Badge variant={statusTone(medication.status === "active" ? "active" : "inactive")}>
                {isMedicationStatus(medication.status) ? t(`statuses.${medication.status}`) : medication.status}
              </Badge>
            ) : null}
          </ViewField>
          <ViewField label={t("columns.form")}>
            <ViewConcept value={medication.form} />
          </ViewField>
          <ViewField label={t("columns.manufacturer")} wide>
            <ViewReference value={medication.manufacturer} />
          </ViewField>
          <ViewField label={t("details.identifiers")} wide>
            <ViewIdentifiers values={medication.identifier} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("details.ingredients")}>
        <ViewList
          items={medication.ingredients.map((ingredient, index) => {
            const label = medicationIngredientLabel(ingredient);
            const strength = medicationIngredientStrength(ingredient);
            return (
              <span key={`${label}-${index}`}>
                {label}
                {strength ? <span className="ms-1.5 text-muted-foreground">{strength}</span> : null}
                {ingredient.isActive ? null : (
                  <span className="ms-1.5 text-muted-foreground">({t("details.inactiveIngredient")})</span>
                )}
              </span>
            );
          })}
        />
      </ViewSection>

      <ViewSection title={t("details.batch")}>
        <ViewGrid>
          <ViewField label={t("details.lotNumber")}>{medication.batch.lotNumber}</ViewField>
          <ViewField label={t("details.expirationDate")}>{medication.batch.expirationDate}</ViewField>
        </ViewGrid>
      </ViewSection>
    </div>
  );
}
