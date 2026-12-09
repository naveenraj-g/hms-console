"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { CONDITION_CATALOG } from "../../entities/catalog";
import { certaintyOf } from "../../entities/chart";
import type { Condition } from "../../entities/fhir";
import { CatalogPicker } from "../catalog-picker";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

/** Diagnoses (FHIR Conditions): pick one, or type it, and say how sure you are. */
export function DiagnosisSection({
  conditions,
  readOnly,
  onAdd,
  onMistake,
}: {
  conditions: Condition[];
  readOnly: boolean;
  onAdd: (item: { name: string; code?: string }, certainty: "provisional" | "confirmed") => void;
  onMistake: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [certainty, setCertainty] = useState<"provisional" | "confirmed">("provisional");

  return (
    <div className="flex flex-col gap-4">
      {!readOnly ? (
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            {t("diagnosis.certainty")}
            <NativeSelect value={certainty} onChange={(event) => setCertainty(event.target.value as typeof certainty)} className="font-normal">
              <NativeSelectOption value="provisional">{t("diagnosis.provisional")}</NativeSelectOption>
              <NativeSelectOption value="confirmed">{t("diagnosis.confirmed")}</NativeSelectOption>
            </NativeSelect>
          </label>
          <CatalogPicker
            label={t("diagnosis.search")}
            allowOther
            options={CONDITION_CATALOG.map((item) => ({ name: item.name, hint: item.code }))}
            onPick={(name) => onAdd({ name, code: CONDITION_CATALOG.find((item) => item.name === name)?.code }, certainty)}
          />
        </div>
      ) : null}
      <EntryList
        empty={t("diagnosis.empty")}
        action={readOnly ? undefined : { label: t("mistake"), run: onMistake }}
        entries={conditions.map((item) => {
          const state = certaintyOf(item);
          return {
            id: item.id,
            title: item.code.text ?? "",
            detail: [item.code.coding?.[0]?.code, format.dateTime(item.recordedDate)].filter(Boolean).join(" · "),
            badge: <Badge variant={state === "confirmed" ? "default" : "secondary"}>{t(`diagnosis.${state}`)}</Badge>,
            off: state === "entered-in-error",
          };
        })}
      />
    </div>
  );
}
