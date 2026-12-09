"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VITALS, type VitalKey, type VitalValues } from "../../entities/chart";
import type { Observation } from "../../entities/fhir";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

/** Vital signs (FHIR Observations). The browser checks the ranges, so a slipped digit is not recorded. */
export function VitalsSection({
  observations,
  readOnly,
  onRecord,
  onMistake,
}: {
  observations: Observation[];
  readOnly: boolean;
  onRecord: (values: VitalValues) => void;
  onMistake: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [values, setValues] = useState<Partial<Record<VitalKey, string>>>({});
  const filled = Object.values(values).some((value) => value);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onRecord(Object.fromEntries(Object.entries(values).filter(([, value]) => value).map(([key, value]) => [key, Number(value)])));
    setValues({});
  };

  return (
    <div className="flex flex-col gap-4">
      {!readOnly ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
            {VITALS.map((vital) => (
              <label key={vital.key} className="flex flex-col gap-1 text-sm font-medium">
                {t(`vitals.${vital.key}`)}
                <span className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    min={vital.min}
                    max={vital.max}
                    // Blood pressure is only meaningful as a pair.
                    required={(vital.key === "systolic" && Boolean(values.diastolic)) || (vital.key === "diastolic" && Boolean(values.systolic))}
                    value={values[vital.key] ?? ""}
                    onChange={(event) => setValues({ ...values, [vital.key]: event.target.value })}
                    className="min-w-0 font-normal"
                  />
                  <span className="shrink-0 text-xs font-normal text-muted-foreground">{vital.unit}</span>
                </span>
              </label>
            ))}
          </div>
          <Button type="submit" disabled={!filled} className="self-end">
            {t("vitals.record")}
          </Button>
        </form>
      ) : null}
      <EntryList
        empty={t("vitals.empty")}
        action={readOnly ? undefined : { label: t("mistake"), run: onMistake }}
        entries={[...observations].reverse().map((item) => ({
          id: item.id,
          title: format.observation(item),
          detail: format.dateTime(item.effectiveDateTime),
          off: item.status === "entered-in-error",
        }))}
      />
    </div>
  );
}
